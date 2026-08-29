import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { CatalogType, CustomerType, Prisma, SaleDocumentType } from "@prisma/client";
import type { AuthenticatedUser } from "../../shared/current-user";
import { AuditService } from "../../shared/audit.service";
import { getPagination, pageResponse } from "../../shared/pagination";
import { PrismaService } from "../../shared/prisma.service";
import type { CreateSaleDto, SaleLineDto } from "./sales.dto";

type Tx = Prisma.TransactionClient;
type WarehouseContext = {
  id: string;
  tenantId: string;
  companyId: string;
  branchId: string;
  establishmentCode: string;
};

type SaleLineTotals = {
  subtotal: Prisma.Decimal;
  discountAmount: Prisma.Decimal;
  taxableSubtotal: Prisma.Decimal;
  taxAmount: Prisma.Decimal;
  lineTotal: Prisma.Decimal;
};

const EMISSION_POINT = "001";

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
  if (!/^\d+(\.\d{1,3})?$/.test(text)) {
    throw new BadRequestException(`${field} debe ser decimal positivo con maximo tres decimales.`);
  }
  const amount = new Prisma.Decimal(text);
  if (amount.lte(0)) {
    throw new BadRequestException(`${field} debe ser mayor que cero.`);
  }
  return amount;
}

function discountFor(type: CustomerType): Prisma.Decimal {
  if (type === CustomerType.WHOLESALE) {
    return new Prisma.Decimal(15);
  }
  if (type === CustomerType.RETAIL) {
    return new Prisma.Decimal(10);
  }
  return new Prisma.Decimal(0);
}

function parseIssueDate(value?: string): Date {
  const date = value ? new Date(`${value.slice(0, 10)}T00:00:00.000Z`) : new Date();
  if (Number.isNaN(date.getTime())) {
    throw new BadRequestException("Fecha de emision invalida.");
  }
  return date;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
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
        include: {
          customer: true,
          warehouse: { include: { branch: true, company: true } },
          branch: true,
          creator: { select: { id: true, name: true, email: true } },
          payments: { include: { paymentMethod: true } },
          lines: { include: { catalogItem: true, taxRate: true } }
        },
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
        warehouse: { include: { branch: true, company: true } },
        customer: true,
        creator: { select: { id: true, name: true, email: true } },
        payments: { include: { paymentMethod: true } },
        lines: { include: { catalogItem: { include: { taxRate: true } }, taxRate: true } }
      }
    });
    if (!sale) {
      throw new NotFoundException("Venta no encontrada.");
    }
    return sale;
  }

  async create(user: AuthenticatedUser, dto: CreateSaleDto) {
    const issueDate = parseIssueDate(dto.issueDate);
    const dueDays = dto.dueDays ?? 0;
    if (!Number.isInteger(dueDays) || dueDays < 0) {
      throw new BadRequestException("Vencimiento debe ser un entero mayor o igual a cero.");
    }
    const documentType = dto.documentType ?? SaleDocumentType.INVOICE;
    const delivered = dto.delivered ?? true;
    const saleId = await this.prisma.$transaction(
      async (tx) => {
        const warehouse = await this.ensureWarehouse(tx, user.tenantId, dto.warehouseId);
        const customer = dto.customerId ? await this.ensureCustomer(tx, user.tenantId, warehouse.companyId, dto.customerId) : null;
        const customerType = dto.customerType ?? customer?.customerType ?? CustomerType.FINAL_CONSUMER;
        const discountRate = discountFor(customerType);
        const paymentMethod = await this.ensurePaymentMethod(tx, user.tenantId, dto.paymentMethodId);
        const document = await this.nextDocument(tx, {
          tenantId: user.tenantId,
          companyId: warehouse.companyId,
          documentType,
          establishmentCode: warehouse.establishmentCode,
          emissionPoint: EMISSION_POINT
        });
        const sale = await tx.sale.create({
          data: {
            tenantId: user.tenantId,
            companyId: warehouse.companyId,
            branchId: warehouse.branchId,
            warehouseId: warehouse.id,
            customerId: customer?.id,
            customerType,
            documentType,
            status: delivered ? "CONFIRMED" : "PENDING_DELIVERY",
            issueDate,
            dueDays,
            dueDate: addDays(issueDate, dueDays),
            delivered,
            deliveredAt: delivered ? new Date() : undefined,
            deliveredBy: delivered ? user.id : undefined,
            establishmentCode: document.establishmentCode,
            emissionPoint: document.emissionPoint,
            sequential: document.sequential,
            documentNumber: document.documentNumber,
            purchaseOrder: dto.purchaseOrder,
            reference: dto.reference,
            description: dto.description,
            discountRate,
            createdBy: user.id
          }
        });
        let subtotal = new Prisma.Decimal(0);
        let discountTotal = new Prisma.Decimal(0);
        let taxableSubtotal = new Prisma.Decimal(0);
        let taxTotal = new Prisma.Decimal(0);
        let total = new Prisma.Decimal(0);

        for (const [index, line] of dto.lines.entries()) {
          const calculated = await this.applySaleLine(tx, user, warehouse, sale.id, line, discountRate, delivered, index);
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
        await tx.salePayment.create({
          data: {
            saleId: sale.id,
            paymentMethodId: paymentMethod.id,
            amount: total,
            reference: dto.reference
          }
        });
        return sale.id;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
    const sale = await this.get(user, saleId);
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "SALE_CREATED", entityType: "Sale", entityId: sale.id, after: sale });
    return sale;
  }

  async confirmDelivery(user: AuthenticatedUser, id: string) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        const sale = await tx.sale.findFirst({ where: { id, tenantId: user.tenantId }, include: { lines: true } });
        if (!sale) {
          throw new NotFoundException("Venta no encontrada.");
        }
        await tx.$queryRawUnsafe('SELECT id FROM "Sale" WHERE id = $1::uuid FOR UPDATE', id);
        if (sale.status === "VOIDED") {
          throw new ConflictException("Una venta anulada no puede entregarse.");
        }
        if (sale.delivered || sale.status === "CONFIRMED") {
          return sale;
        }
        for (const line of sale.lines) {
          const balance = await this.getOrCreateLockedBalance(tx, user.tenantId, this.warehouseContext(sale), line.catalogItemId);
          if (balance.reserved.lt(line.quantity) || balance.onHand.lt(line.quantity)) {
            throw new BadRequestException("Reserva o existencia insuficiente para confirmar entrega.");
          }
          await this.applyReservedSaleOut(tx, user, {
            warehouse: this.warehouseContext(sale),
            catalogItemId: line.catalogItemId,
            quantity: line.quantity,
            unitCost: balance.averageCost,
            sourceId: sale.id,
            reference: sale.documentNumber,
            correlationId: sale.correlationId,
            idempotencyKey: `sale-delivery:${sale.id}:${line.id}`
          });
          await tx.saleLine.update({ where: { id: line.id }, data: { stockUnitCost: balance.averageCost } });
        }
        return tx.sale.update({
          where: { id },
          data: { status: "CONFIRMED", delivered: true, deliveredAt: new Date(), deliveredBy: user.id }
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
    return this.get(user, result.id);
  }

  async void(user: AuthenticatedUser, id: string) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        const sale = await tx.sale.findFirst({ where: { id, tenantId: user.tenantId }, include: { lines: true } });
        if (!sale) {
          throw new NotFoundException("Venta no encontrada.");
        }
        await tx.$queryRawUnsafe('SELECT id FROM "Sale" WHERE id = $1::uuid FOR UPDATE', id);
        if (sale.status === "VOIDED") {
          return sale;
        }
        if (sale.delivered || sale.status === "CONFIRMED") {
          throw new ConflictException("Una venta entregada no puede anularse sin una nota de credito o reverso de inventario.");
        }
        for (const line of sale.lines) {
          const balance = await this.getOrCreateLockedBalance(tx, user.tenantId, this.warehouseContext(sale), line.catalogItemId);
          if (balance.reserved.lt(line.quantity)) {
            throw new BadRequestException("Reserva insuficiente para anular la venta.");
          }
          await tx.stockBalance.update({
            where: { id: balance.id },
            data: { reserved: { decrement: line.quantity }, version: { increment: 1 } }
          });
        }
        return tx.sale.update({ where: { id }, data: { status: "VOIDED", voidedAt: new Date(), voidedBy: user.id } });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
    const sale = await this.get(user, result.id);
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "SALE_VOIDED", entityType: "Sale", entityId: sale.id, after: sale });
    return sale;
  }

  private async applySaleLine(
    tx: Tx,
    user: AuthenticatedUser,
    warehouse: WarehouseContext,
    saleId: string,
    line: SaleLineDto,
    discountRate: Prisma.Decimal,
    delivered: boolean,
    index: number
  ): Promise<SaleLineTotals> {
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
    if (delivered) {
      const nextOnHand = balance.onHand.minus(quantity);
      await tx.stockBalance.update({
        where: { id: balance.id },
        data: { onHand: nextOnHand, version: { increment: 1 } }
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
    } else {
      await tx.stockBalance.update({
        where: { id: balance.id },
        data: { reserved: { increment: quantity }, version: { increment: 1 } }
      });
    }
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
      where: { id: warehouseId, tenantId, status: "ACTIVE", company: { status: "ACTIVE" }, branch: { status: "ACTIVE" } },
      include: { branch: true }
    });
    if (!warehouse) {
      throw new NotFoundException("Bodega activa no encontrada para este tenant.");
    }
    return {
      id: warehouse.id,
      tenantId: warehouse.tenantId,
      companyId: warehouse.companyId,
      branchId: warehouse.branchId,
      establishmentCode: warehouse.branch.sriEstablishmentCode
    };
  }

  private async ensureCustomer(tx: Tx, tenantId: string, companyId: string, customerId: string) {
    const customer = await tx.person.findFirst({ where: { id: customerId, tenantId, companyId, status: "ACTIVE", category: "CLIENT" } });
    if (!customer) {
      throw new NotFoundException("Cliente activo no encontrado para esta empresa.");
    }
    return customer;
  }

  private async ensurePaymentMethod(tx: Tx, tenantId: string, paymentMethodId?: string) {
    const paymentMethod = paymentMethodId
      ? await tx.paymentMethod.findFirst({ where: { id: paymentMethodId, tenantId, status: "ACTIVE" } })
      : await tx.paymentMethod.findFirst({ where: { tenantId, code: "CASH", status: "ACTIVE" } });
    if (!paymentMethod) {
      throw new NotFoundException("Forma de pago activa no encontrada para este tenant.");
    }
    return paymentMethod;
  }

  private async nextDocument(
    tx: Tx,
    input: {
      tenantId: string;
      companyId: string;
      documentType: SaleDocumentType;
      establishmentCode: string;
      emissionPoint: string;
    }
  ) {
    if (!/^\d{3}$/.test(input.establishmentCode) || !/^\d{3}$/.test(input.emissionPoint)) {
      throw new BadRequestException("Establecimiento y punto de emision deben tener tres digitos.");
    }
    const sequence = await tx.saleDocumentSequence.upsert({
      where: {
        tenantId_companyId_documentType_establishmentCode_emissionPoint: {
          tenantId: input.tenantId,
          companyId: input.companyId,
          documentType: input.documentType,
          establishmentCode: input.establishmentCode,
          emissionPoint: input.emissionPoint
        }
      },
      update: {},
      create: input
    });
    await tx.$queryRawUnsafe('SELECT id FROM "SaleDocumentSequence" WHERE id = $1::uuid FOR UPDATE', sequence.id);
    const updated = await tx.saleDocumentSequence.update({
      where: { id: sequence.id },
      data: { currentNumber: { increment: 1 } }
    });
    const sequential = updated.currentNumber;
    return {
      establishmentCode: input.establishmentCode,
      emissionPoint: input.emissionPoint,
      sequential,
      documentNumber: `${input.establishmentCode}-${input.emissionPoint}-${String(sequential).padStart(9, "0")}`
    };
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

  private warehouseContext(input: { tenantId: string; companyId: string; branchId: string; warehouseId: string }): WarehouseContext {
    return { id: input.warehouseId, tenantId: input.tenantId, companyId: input.companyId, branchId: input.branchId, establishmentCode: "" };
  }

  private async applyReservedSaleOut(
    tx: Tx,
    user: AuthenticatedUser,
    input: {
      warehouse: WarehouseContext;
      catalogItemId: string;
      quantity: Prisma.Decimal;
      unitCost: Prisma.Decimal;
      sourceId: string;
      reference?: string | null;
      correlationId: string;
      idempotencyKey: string;
    }
  ) {
    const existing = await tx.inventoryMovement.findUnique({
      where: { tenantId_idempotencyKey: { tenantId: user.tenantId, idempotencyKey: input.idempotencyKey } }
    });
    if (existing) {
      return existing;
    }
    const balance = await this.getOrCreateLockedBalance(tx, user.tenantId, input.warehouse, input.catalogItemId);
    const nextOnHand = balance.onHand.minus(input.quantity);
    const nextReserved = balance.reserved.minus(input.quantity);
    if (nextOnHand.lt(0) || nextReserved.lt(0)) {
      throw new BadRequestException("La operacion dejaria existencia o reserva negativa.");
    }
    await tx.stockBalance.update({
      where: { id: balance.id },
      data: { onHand: nextOnHand, reserved: nextReserved, version: { increment: 1 } }
    });
    return tx.inventoryMovement.create({
      data: {
        tenantId: user.tenantId,
        companyId: input.warehouse.companyId,
        branchId: input.warehouse.branchId,
        warehouseId: input.warehouse.id,
        catalogItemId: input.catalogItemId,
        type: "SALE_OUT",
        quantityIn: 0,
        quantityOut: input.quantity,
        previousOnHand: balance.onHand,
        nextOnHand,
        unitCost: input.unitCost,
        totalCost: input.quantity.mul(input.unitCost),
        sourceType: "SALE",
        sourceId: input.sourceId,
        reference: input.reference,
        correlationId: input.correlationId,
        idempotencyKey: input.idempotencyKey,
        responsibleUserId: user.id
      }
    });
  }
}
