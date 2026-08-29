import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { CatalogType, CustomerType, Prisma } from "@prisma/client";
import type { AuthenticatedUser } from "../../shared/current-user";
import { AuditService } from "../../shared/audit.service";
import { getPagination, pageResponse } from "../../shared/pagination";
import { PrismaService } from "../../shared/prisma.service";
import type { CreateSaleDto, SaleLineDto } from "./sales.dto";

type Tx = Prisma.TransactionClient;
type WarehouseContext = { id: string; tenantId: string; companyId: string; branchId: string };

function decimal(value: string | number | Prisma.Decimal, field: string): Prisma.Decimal {
  const text = value instanceof Prisma.Decimal ? value.toString() : String(value);
  if (!/^\d+(\.\d{1,4})?$/.test(text)) {
    throw new BadRequestException(`${field} debe ser decimal positivo con maximo cuatro decimales.`);
  }
  const amount = new Prisma.Decimal(text);
  if (amount.lte(0)) {
    throw new BadRequestException(`${field} debe ser mayor que cero.`);
  }
  return amount;
}

function money(value: string | number | Prisma.Decimal, field: string): Prisma.Decimal {
  const text = value instanceof Prisma.Decimal ? value.toString() : String(value);
  if (!/^\d+(\.\d{1,6})?$/.test(text)) {
    throw new BadRequestException(`${field} debe ser decimal positivo con maximo seis decimales.`);
  }
  return new Prisma.Decimal(text);
}

function discountFor(type: CustomerType): Prisma.Decimal {
  if (type === CustomerType.WHOLESALE) {
    return new Prisma.Decimal(5);
  }
  if (type === CustomerType.RETAIL) {
    return new Prisma.Decimal(3);
  }
  return new Prisma.Decimal(0);
}

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async list(user: AuthenticatedUser, query: { warehouseId?: string; customerId?: string; page?: number; pageSize?: number }) {
    const { skip, take, page, pageSize } = getPagination(query);
    const where = {
      tenantId: user.tenantId,
      ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
      ...(query.customerId ? { customerId: query.customerId } : {})
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.sale.findMany({
        where,
        include: { customer: true, warehouse: true, lines: { include: { catalogItem: true, taxRate: true } } },
        orderBy: { createdAt: "desc" },
        skip,
        take
      }),
      this.prisma.sale.count({ where })
    ]);
    return pageResponse(data, total, page, pageSize);
  }

  async get(user: AuthenticatedUser, id: string) {
    const sale = await this.prisma.sale.findFirst({
      where: { id, tenantId: user.tenantId },
      include: {
        company: true,
        branch: true,
        warehouse: true,
        customer: true,
        lines: { include: { catalogItem: { include: { taxRate: true } }, taxRate: true } }
      }
    });
    if (!sale) {
      throw new NotFoundException("Venta no encontrada.");
    }
    return sale;
  }

  async create(user: AuthenticatedUser, dto: CreateSaleDto) {
    const customerType = dto.customerType ?? CustomerType.FINAL_CONSUMER;
    const discountRate = discountFor(customerType);
    const saleId = await this.prisma.$transaction(
      async (tx) => {
        const warehouse = await this.ensureWarehouse(tx, user.tenantId, dto.warehouseId);
        if (dto.customerId) {
          await this.ensureCustomer(tx, user.tenantId, warehouse.companyId, dto.customerId);
        }
        const sale = await tx.sale.create({
          data: {
            tenantId: user.tenantId,
            companyId: warehouse.companyId,
            branchId: warehouse.branchId,
            warehouseId: warehouse.id,
            customerId: dto.customerId,
            customerType,
            discountRate,
            reference: dto.reference,
            description: dto.description,
            createdBy: user.id
          }
        });
        let subtotal = new Prisma.Decimal(0);
        let discountTotal = new Prisma.Decimal(0);
        let taxableSubtotal = new Prisma.Decimal(0);
        let taxTotal = new Prisma.Decimal(0);
        let total = new Prisma.Decimal(0);

        for (const [index, line] of dto.lines.entries()) {
          const calculated = await this.applySaleLine(tx, user, warehouse, sale.id, line, discountRate, index);
          subtotal = subtotal.plus(calculated.subtotal);
          discountTotal = discountTotal.plus(calculated.discountAmount);
          taxableSubtotal = taxableSubtotal.plus(calculated.taxableSubtotal);
          taxTotal = taxTotal.plus(calculated.taxAmount);
          total = total.plus(calculated.lineTotal);
        }

        await tx.sale.update({
          where: { id: sale.id },
          data: { subtotal, discountTotal, taxableSubtotal, taxTotal, total }
        });
        return sale.id;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
    const sale = await this.get(user, saleId);
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "SALE_CREATED", entityType: "Sale", entityId: sale.id, after: sale });
    return sale;
  }

  private async applySaleLine(
    tx: Tx,
    user: AuthenticatedUser,
    warehouse: WarehouseContext,
    saleId: string,
    line: SaleLineDto,
    discountRate: Prisma.Decimal,
    index: number
  ) {
    const quantity = decimal(line.quantity, "Cantidad");
    const unitPrice = money(line.unitPrice, "Precio unitario");
    const product = await tx.catalogItem.findFirst({
      where: { id: line.catalogItemId, tenantId: user.tenantId, status: "ACTIVE" },
      include: { subcategory: { include: { category: true } }, taxRate: true }
    });
    if (!product) {
      throw new NotFoundException("Producto no encontrado.");
    }
    if (product.subcategory.category.type !== CatalogType.PRODUCT) {
      throw new BadRequestException("Solo se pueden vender productos inventariables en esta pantalla.");
    }
    if (product.branchId !== warehouse.branchId) {
      throw new BadRequestException("El producto no pertenece a la sucursal de la bodega seleccionada.");
    }
    const balance = await this.getOrCreateLockedBalance(tx, user.tenantId, warehouse, product.id);
    const available = balance.onHand.minus(balance.reserved);
    if (available.lt(quantity)) {
      throw new BadRequestException(`Stock insuficiente para ${product.name}. Disponible: ${available.toString()}.`);
    }
    const taxRate = await this.resolveTaxRate(tx, user.tenantId, line.taxRateId ?? product.taxRateId, line.applyTax !== false);
    const subtotal = quantity.mul(unitPrice);
    const discountAmount = subtotal.mul(discountRate).div(100);
    const netSubtotal = subtotal.minus(discountAmount);
    const taxRatePercent = taxRate?.ratePercent ?? new Prisma.Decimal(0);
    const taxAmount = netSubtotal.mul(taxRatePercent).div(100);
    const lineTotal = netSubtotal.plus(taxAmount);
    const stockUnitCost = balance.averageCost;
    const nextOnHand = balance.onHand.minus(quantity);

    await tx.stockBalance.update({
      where: { id: balance.id },
      data: { onHand: nextOnHand, version: { increment: 1 } }
    });
    const saleLine = await tx.saleLine.create({
      data: {
        saleId,
        catalogItemId: product.id,
        taxRateId: taxRate?.id,
        quantity,
        unitPrice,
        discountRate,
        discountAmount,
        netSubtotal,
        taxRatePercent,
        taxAmount,
        lineTotal,
        stockUnitCost
      }
    });
    await tx.inventoryMovement.create({
      data: {
        tenantId: user.tenantId,
        companyId: warehouse.companyId,
        branchId: warehouse.branchId,
        warehouseId: warehouse.id,
        catalogItemId: product.id,
        type: "SALE_OUT",
        quantityIn: 0,
        quantityOut: quantity,
        previousOnHand: balance.onHand,
        nextOnHand,
        unitCost: stockUnitCost,
        totalCost: quantity.mul(stockUnitCost),
        sourceType: "SALE",
        sourceId: saleId,
        reference: product.internalCode,
        correlationId: saleId,
        idempotencyKey: `sale:${saleId}:${index}:${saleLine.id}`,
        responsibleUserId: user.id
      }
    });
    return {
      subtotal,
      discountAmount,
      taxableSubtotal: taxRatePercent.gt(0) ? netSubtotal : new Prisma.Decimal(0),
      taxAmount,
      lineTotal
    };
  }

  private async resolveTaxRate(tx: Tx, tenantId: string, taxRateId: string | null, applyTax: boolean) {
    if (!applyTax || !taxRateId) {
      return null;
    }
    const taxRate = await tx.taxRate.findFirst({ where: { id: taxRateId, tenantId, status: "ACTIVE" } });
    if (!taxRate) {
      throw new NotFoundException("Tarifa de IVA no encontrada.");
    }
    return taxRate;
  }

  private async ensureWarehouse(tx: Tx, tenantId: string, warehouseId: string): Promise<WarehouseContext> {
    const warehouse = await tx.warehouse.findFirst({
      where: { id: warehouseId, tenantId, status: "ACTIVE", company: { status: "ACTIVE" }, branch: { status: "ACTIVE" } }
    });
    if (!warehouse) {
      throw new NotFoundException("Bodega activa no encontrada para este tenant.");
    }
    return warehouse;
  }

  private async ensureCustomer(tx: Tx, tenantId: string, companyId: string, customerId: string): Promise<void> {
    const customer = await tx.person.findFirst({ where: { id: customerId, tenantId, companyId, status: "ACTIVE", category: "CLIENT" } });
    if (!customer) {
      throw new NotFoundException("Cliente activo no encontrado para esta empresa.");
    }
  }

  private async getOrCreateLockedBalance(tx: Tx, tenantId: string, warehouse: WarehouseContext, catalogItemId: string) {
    const balance = await tx.stockBalance.upsert({
      where: { tenantId_warehouseId_catalogItemId: { tenantId, warehouseId: warehouse.id, catalogItemId } },
      update: {},
      create: {
        tenantId,
        companyId: warehouse.companyId,
        branchId: warehouse.branchId,
        warehouseId: warehouse.id,
        catalogItemId
      }
    });
    await tx.$queryRawUnsafe('SELECT id FROM "StockBalance" WHERE id = $1::uuid FOR UPDATE', balance.id);
    return tx.stockBalance.findUniqueOrThrow({ where: { id: balance.id } });
  }
}
