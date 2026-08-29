import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { CatalogType, Prisma, StockEntryType, type AuditAction, type StockTransferStatus } from "@prisma/client";
import type { AuthenticatedUser } from "../../shared/current-user";
import { AuditService } from "../../shared/audit.service";
import { getPagination, pageResponse } from "../../shared/pagination";
import { PrismaService } from "../../shared/prisma.service";
import type {
  CreateStockAdjustmentDto,
  CreateStockCountDto,
  CreateStockEntryDto,
  CreateStockTransferDto
} from "./inventory.dto";

type Tx = Prisma.TransactionClient;
type WarehouseContext = {
  id: string;
  tenantId: string;
  companyId: string;
  branchId: string;
};

function decimal(value: string | number | Prisma.Decimal, field: string, allowNegative = false): Prisma.Decimal {
  const text = value instanceof Prisma.Decimal ? value.toString() : String(value);
  const pattern = allowNegative ? /^-?\d+(\.\d{1,4})?$/ : /^\d+(\.\d{1,4})?$/;
  if (!pattern.test(text)) {
    throw new BadRequestException(`${field} debe ser decimal con maximo cuatro decimales.`);
  }
  const amount = new Prisma.Decimal(text);
  if (!allowNegative && amount.lte(0)) {
    throw new BadRequestException(`${field} debe ser mayor que cero.`);
  }
  if (allowNegative && amount.eq(0)) {
    throw new BadRequestException(`${field} no puede ser cero.`);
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

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async balances(user: AuthenticatedUser, query: { companyId?: string; branchId?: string; warehouseId?: string; productId?: string; page?: number; pageSize?: number }) {
    const { skip, take, page, pageSize } = getPagination(query);
    const where = {
      tenantId: user.tenantId,
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.branchId ? { branchId: query.branchId } : {}),
      ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
      ...(query.productId ? { catalogItemId: query.productId } : {})
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.stockBalance.findMany({
        where,
        include: { company: true, branch: true, warehouse: true, catalogItem: { include: { taxRate: true, subcategory: { include: { category: true } } } } },
        orderBy: { updatedAt: "desc" },
        skip,
        take
      }),
      this.prisma.stockBalance.count({ where })
    ]);
    return pageResponse(
      data.map((row) => ({ ...row, available: row.onHand.minus(row.reserved) })),
      total,
      page,
      pageSize
    );
  }

  async saleProducts(user: AuthenticatedUser, query: { warehouseId?: string; search?: string; page?: number; pageSize?: number }) {
    if (!query.warehouseId) {
      throw new BadRequestException("Bodega requerida para buscar productos de venta.");
    }
    const warehouse = await this.ensureWarehouse(this.prisma, user.tenantId, query.warehouseId);
    const { skip, take, page, pageSize } = getPagination({ ...query, pageSize: query.pageSize ?? 10 });
    const search = `%${(query.search ?? "").trim()}%`;
    const ids = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT balance."id"
      FROM "StockBalance" AS balance
      INNER JOIN "CatalogItem" AS item ON item."id" = balance."catalogItemId"
      INNER JOIN "Subcategory" AS subcategory ON subcategory."id" = item."subcategoryId"
      INNER JOIN "Category" AS category ON category."id" = subcategory."categoryId"
      WHERE balance."tenantId" = ${user.tenantId}::uuid
        AND balance."warehouseId" = ${warehouse.id}::uuid
        AND balance."branchId" = ${warehouse.branchId}::uuid
        AND item."tenantId" = ${user.tenantId}::uuid
        AND item."branchId" = ${warehouse.branchId}::uuid
        AND item."status" = 'ACTIVE'::"EntityStatus"
        AND category."type" = 'PRODUCT'::"CatalogType"
        AND (balance."onHand" - balance."reserved") > 0
        AND (
          ${query.search ?? ""} = ''
          OR item."name" ILIKE ${search}
          OR item."internalCode" ILIKE ${search}
          OR item."barcode" ILIKE ${search}
        )
      ORDER BY item."name" ASC
      LIMIT ${take} OFFSET ${skip}
    `;
    const countRows = await this.prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*) AS count
      FROM "StockBalance" AS balance
      INNER JOIN "CatalogItem" AS item ON item."id" = balance."catalogItemId"
      INNER JOIN "Subcategory" AS subcategory ON subcategory."id" = item."subcategoryId"
      INNER JOIN "Category" AS category ON category."id" = subcategory."categoryId"
      WHERE balance."tenantId" = ${user.tenantId}::uuid
        AND balance."warehouseId" = ${warehouse.id}::uuid
        AND balance."branchId" = ${warehouse.branchId}::uuid
        AND item."tenantId" = ${user.tenantId}::uuid
        AND item."branchId" = ${warehouse.branchId}::uuid
        AND item."status" = 'ACTIVE'::"EntityStatus"
        AND category."type" = 'PRODUCT'::"CatalogType"
        AND (balance."onHand" - balance."reserved") > 0
        AND (
          ${query.search ?? ""} = ''
          OR item."name" ILIKE ${search}
          OR item."internalCode" ILIKE ${search}
          OR item."barcode" ILIKE ${search}
        )
    `;
    const rows = ids.length
      ? await this.prisma.stockBalance.findMany({
          where: { id: { in: ids.map((row) => row.id) }, tenantId: user.tenantId },
          include: {
            warehouse: true,
            catalogItem: { include: { taxRate: true, subcategory: { include: { category: true } } } }
          }
        })
      : [];
    const order = new Map(ids.map((row, index) => [row.id, index]));
    const data = rows
      .sort((left, right) => (order.get(left.id) ?? 0) - (order.get(right.id) ?? 0))
      .map((row) => ({ ...row, available: row.onHand.minus(row.reserved) }));
    return pageResponse(data, Number(countRows[0]?.count ?? 0), page, pageSize);
  }

  async kardex(user: AuthenticatedUser, query: { warehouseId?: string; productId?: string; type?: string; from?: string; to?: string; page?: number; pageSize?: number }) {
    const { skip, take, page, pageSize } = getPagination(query);
    const where = {
      tenantId: user.tenantId,
      ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
      ...(query.productId ? { catalogItemId: query.productId } : {}),
      ...(query.type ? { type: query.type as never } : {}),
      ...(query.from || query.to
        ? { createdAt: { ...(query.from ? { gte: new Date(query.from) } : {}), ...(query.to ? { lte: new Date(query.to) } : {}) } }
        : {})
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.inventoryMovement.findMany({
        where,
        include: { warehouse: true, catalogItem: true, responsibleUser: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "desc" },
        skip,
        take
      }),
      this.prisma.inventoryMovement.count({ where })
    ]);
    return pageResponse(data, total, page, pageSize);
  }

  async entries(user: AuthenticatedUser, query: { warehouseId?: string; status?: string; page?: number; pageSize?: number }) {
    const { skip, take, page, pageSize } = getPagination(query);
    const where = { tenantId: user.tenantId, ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}), ...(query.status ? { status: query.status as never } : {}) };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.stockEntry.findMany({ where, include: { supplier: true, warehouse: true, lines: { include: { catalogItem: true } } }, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.stockEntry.count({ where })
    ]);
    return pageResponse(data, total, page, pageSize);
  }

  async createEntry(user: AuthenticatedUser, dto: CreateStockEntryDto) {
    this.validateEntryHeader(dto);
    const warehouse = await this.ensureWarehouse(this.prisma, user.tenantId, dto.warehouseId, dto.companyId);
    if (dto.supplierId) {
      await this.ensureSupplier(user.tenantId, dto.companyId, dto.supplierId);
    }
    const lines = await Promise.all(dto.lines.map(async (line) => {
      await this.ensureProduct(this.prisma, user.tenantId, line.catalogItemId);
      const quantity = decimal(line.quantity, "Cantidad");
      const unitCost = money(line.unitCost, "Costo unitario");
      return { catalogItemId: line.catalogItemId, quantity, unitCost, totalCost: quantity.mul(unitCost) };
    }));
    const entry = await this.prisma.stockEntry.create({
      data: {
        tenantId: user.tenantId,
        companyId: dto.companyId,
        branchId: warehouse.branchId,
        warehouseId: warehouse.id,
        supplierId: dto.supplierId,
        type: dto.type,
        documentNumber: dto.documentNumber,
        documentDate: dto.documentDate ? new Date(dto.documentDate) : undefined,
        fiscalAuth: dto.fiscalAuth,
        reference: dto.reference,
        reason: dto.reason,
        createdBy: user.id,
        lines: { createMany: { data: lines.map((line) => ({ ...line })) } }
      },
      include: { lines: true }
    });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "STOCK_ENTRY_CREATED", entityType: "StockEntry", entityId: entry.id, after: entry });
    return this.getEntry(user, entry.id);
  }

  async getEntry(user: AuthenticatedUser, id: string) {
    const entry = await this.prisma.stockEntry.findFirst({
      where: { id, tenantId: user.tenantId },
      include: { supplier: true, warehouse: true, lines: { include: { catalogItem: true } } }
    });
    if (!entry) {
      throw new NotFoundException("Ingreso no encontrado.");
    }
    return entry;
  }

  async confirmEntry(user: AuthenticatedUser, id: string) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        const entry = await tx.stockEntry.findFirst({ where: { id, tenantId: user.tenantId }, include: { lines: true } });
        if (!entry) {
          throw new NotFoundException("Ingreso no encontrado.");
        }
        if (entry.status === "CONFIRMED") {
          return entry;
        }
        if (entry.status !== "DRAFT") {
          throw new ConflictException("Solo se puede confirmar un ingreso en borrador.");
        }
        for (const line of entry.lines) {
          await this.ensureProduct(tx, user.tenantId, line.catalogItemId);
          await this.applyMovement(tx, user, {
            warehouse: this.warehouseContext(entry),
            catalogItemId: line.catalogItemId,
            quantityIn: line.quantity,
            quantityOut: new Prisma.Decimal(0),
            unitCost: line.unitCost,
            type: "STOCK_ENTRY",
            sourceType: "STOCK_ENTRY",
            sourceId: entry.id,
            reference: entry.documentNumber ?? entry.reference ?? entry.reason,
            correlationId: entry.correlationId,
            idempotencyKey: `stock-entry:${entry.id}:${line.id}`
          });
        }
        return tx.stockEntry.update({
          where: { id },
          data: { status: "CONFIRMED", confirmedAt: new Date(), confirmedBy: user.id }
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "STOCK_ENTRY_CONFIRMED", entityType: "StockEntry", entityId: id, after: result });
    return this.getEntry(user, id);
  }

  async transfers(user: AuthenticatedUser, query: { status?: string; warehouseId?: string; page?: number; pageSize?: number }) {
    const { skip, take, page, pageSize } = getPagination(query);
    const where = {
      tenantId: user.tenantId,
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.warehouseId ? { OR: [{ sourceWarehouseId: query.warehouseId }, { destinationWarehouseId: query.warehouseId }] } : {})
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.stockTransfer.findMany({
        where,
        include: { sourceWarehouse: true, destinationWarehouse: true, lines: { include: { catalogItem: true } } },
        orderBy: { createdAt: "desc" },
        skip,
        take
      }),
      this.prisma.stockTransfer.count({ where })
    ]);
    return pageResponse(data, total, page, pageSize);
  }

  async createTransfer(user: AuthenticatedUser, dto: CreateStockTransferDto) {
    if (dto.sourceWarehouseId === dto.destinationWarehouseId) {
      throw new BadRequestException("La bodega origen y destino deben ser diferentes.");
    }
    const source = await this.ensureWarehouse(this.prisma, user.tenantId, dto.sourceWarehouseId, dto.companyId);
    const destination = await this.ensureWarehouse(this.prisma, user.tenantId, dto.destinationWarehouseId, dto.companyId);
    const lines = await Promise.all(dto.lines.map(async (line) => {
      await this.ensureProduct(this.prisma, user.tenantId, line.catalogItemId);
      return { catalogItemId: line.catalogItemId, quantity: decimal(line.quantity, "Cantidad") };
    }));
    const transfer = await this.prisma.stockTransfer.create({
      data: {
        tenantId: user.tenantId,
        companyId: dto.companyId,
        sourceBranchId: source.branchId,
        sourceWarehouseId: source.id,
        destinationBranchId: destination.branchId,
        destinationWarehouseId: destination.id,
        reference: dto.reference,
        reason: dto.reason,
        lines: { createMany: { data: lines } }
      },
      include: { lines: true }
    });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "STOCK_TRANSFER_CREATED", entityType: "StockTransfer", entityId: transfer.id, after: transfer });
    return this.getTransfer(user, transfer.id);
  }

  async getTransfer(user: AuthenticatedUser, id: string) {
    const transfer = await this.prisma.stockTransfer.findFirst({
      where: { id, tenantId: user.tenantId },
      include: { sourceWarehouse: true, destinationWarehouse: true, lines: { include: { catalogItem: true } } }
    });
    if (!transfer) {
      throw new NotFoundException("Transferencia no encontrada.");
    }
    return transfer;
  }

  async requestTransfer(user: AuthenticatedUser, id: string) {
    return this.transitionTransfer(user, id, "REQUESTED", ["DRAFT"], { requestedBy: user.id, requestedAt: new Date() }, "STOCK_TRANSFER_REQUESTED");
  }

  async approveTransfer(user: AuthenticatedUser, id: string) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        const transfer = await this.getTransferForUpdate(tx, user, id);
        if (transfer.status === "APPROVED") {
          return transfer;
        }
        if (transfer.status !== "REQUESTED") {
          throw new ConflictException("Solo una transferencia solicitada puede aprobarse.");
        }
        for (const line of transfer.lines) {
          const balance = await this.getOrCreateLockedBalance(tx, user.tenantId, this.sourceWarehouseContext(transfer), line.catalogItemId);
          if (balance.onHand.minus(balance.reserved).lt(line.quantity)) {
            throw new BadRequestException("Existencia disponible insuficiente para reservar.");
          }
          await tx.stockBalance.update({
            where: { id: balance.id },
            data: { reserved: { increment: line.quantity }, version: { increment: 1 } }
          });
        }
        return tx.stockTransfer.update({ where: { id }, data: { status: "APPROVED", approvedBy: user.id, approvedAt: new Date() }, include: { lines: true } });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "STOCK_TRANSFER_APPROVED", entityType: "StockTransfer", entityId: id, after: result });
    return this.getTransfer(user, id);
  }

  async dispatchTransfer(user: AuthenticatedUser, id: string) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        const transfer = await this.getTransferForUpdate(tx, user, id);
        if (transfer.status === "DISPATCHED") {
          return transfer;
        }
        if (transfer.status !== "APPROVED") {
          throw new ConflictException("Solo una transferencia aprobada puede despacharse.");
        }
        for (const line of transfer.lines) {
          const balance = await this.getOrCreateLockedBalance(tx, user.tenantId, this.sourceWarehouseContext(transfer), line.catalogItemId);
          if (balance.reserved.lt(line.quantity) || balance.onHand.lt(line.quantity)) {
            throw new BadRequestException("Reserva o existencia insuficiente para despachar.");
          }
          const unitCost = balance.averageCost;
          await this.applyReservedOut(tx, user, {
            warehouse: this.sourceWarehouseContext(transfer),
            catalogItemId: line.catalogItemId,
            quantity: line.quantity,
            unitCost,
            sourceId: transfer.id,
            reference: transfer.reference ?? transfer.reason,
            correlationId: transfer.correlationId,
            idempotencyKey: `transfer-dispatch:${transfer.id}:${line.id}`
          });
          await tx.stockTransferLine.update({ where: { id: line.id }, data: { unitCost } });
        }
        return tx.stockTransfer.update({ where: { id }, data: { status: "DISPATCHED", dispatchedBy: user.id, dispatchedAt: new Date() }, include: { lines: true } });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "STOCK_TRANSFER_DISPATCHED", entityType: "StockTransfer", entityId: id, after: result });
    return this.getTransfer(user, id);
  }

  async receiveTransfer(user: AuthenticatedUser, id: string) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        const transfer = await tx.stockTransfer.findFirst({ where: { id, tenantId: user.tenantId }, include: { lines: true } });
        if (!transfer) {
          throw new NotFoundException("Transferencia no encontrada.");
        }
        if (transfer.status === "RECEIVED") {
          return transfer;
        }
        if (transfer.status !== "DISPATCHED") {
          throw new ConflictException("Solo una transferencia despachada puede recibirse.");
        }
        for (const line of transfer.lines) {
          await this.applyMovement(tx, user, {
            warehouse: this.destinationWarehouseContext(transfer),
            catalogItemId: line.catalogItemId,
            quantityIn: line.quantity,
            quantityOut: new Prisma.Decimal(0),
            unitCost: line.unitCost,
            type: "TRANSFER_IN",
            sourceType: "STOCK_TRANSFER",
            sourceId: transfer.id,
            reference: transfer.reference ?? transfer.reason,
            correlationId: transfer.correlationId,
            idempotencyKey: `transfer-receive:${transfer.id}:${line.id}`
          });
        }
        return tx.stockTransfer.update({ where: { id }, data: { status: "RECEIVED", receivedBy: user.id, receivedAt: new Date() }, include: { lines: true } });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "STOCK_TRANSFER_RECEIVED", entityType: "StockTransfer", entityId: id, after: result });
    return this.getTransfer(user, id);
  }

  async cancelTransfer(user: AuthenticatedUser, id: string) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        const transfer = await this.getTransferForUpdate(tx, user, id);
        if (transfer.status === "CANCELLED") {
          return transfer;
        }
        if (!["DRAFT", "REQUESTED", "APPROVED"].includes(transfer.status)) {
          throw new ConflictException("Una transferencia despachada o recibida no puede cancelarse silenciosamente.");
        }
        if (transfer.status === "APPROVED") {
          for (const line of transfer.lines) {
            const balance = await this.getOrCreateLockedBalance(tx, user.tenantId, this.sourceWarehouseContext(transfer), line.catalogItemId);
            await tx.stockBalance.update({ where: { id: balance.id }, data: { reserved: { decrement: line.quantity }, version: { increment: 1 } } });
          }
        }
        return tx.stockTransfer.update({ where: { id }, data: { status: "CANCELLED" }, include: { lines: true } });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "STOCK_TRANSFER_CANCELLED", entityType: "StockTransfer", entityId: id, after: result });
    return this.getTransfer(user, id);
  }

  async adjustments(user: AuthenticatedUser, query: { warehouseId?: string; status?: string; page?: number; pageSize?: number }) {
    const { skip, take, page, pageSize } = getPagination(query);
    const where = { tenantId: user.tenantId, ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}), ...(query.status ? { status: query.status as never } : {}) };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.stockAdjustment.findMany({ where, include: { warehouse: true, lines: { include: { catalogItem: true } } }, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.stockAdjustment.count({ where })
    ]);
    return pageResponse(data, total, page, pageSize);
  }

  async createAdjustment(user: AuthenticatedUser, dto: CreateStockAdjustmentDto) {
    const warehouse = await this.ensureWarehouse(this.prisma, user.tenantId, dto.warehouseId);
    const lines = await Promise.all(dto.lines.map(async (line) => {
      await this.ensureProduct(this.prisma, user.tenantId, line.catalogItemId);
      return {
        catalogItemId: line.catalogItemId,
        difference: decimal(line.difference, "Diferencia", true),
        unitCost: line.unitCost ? money(line.unitCost, "Costo unitario") : new Prisma.Decimal(0)
      };
    }));
    const adjustment = await this.prisma.stockAdjustment.create({
      data: {
        tenantId: user.tenantId,
        companyId: warehouse.companyId,
        branchId: warehouse.branchId,
        warehouseId: warehouse.id,
        reason: dto.reason,
        reference: dto.reference,
        createdBy: user.id,
        lines: { createMany: { data: lines } }
      },
      include: { lines: true }
    });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "STOCK_ADJUSTMENT_CREATED", entityType: "StockAdjustment", entityId: adjustment.id, after: adjustment });
    return adjustment;
  }

  async confirmAdjustment(user: AuthenticatedUser, id: string) {
    const result = await this.confirmAdjustmentTx(user, id);
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "STOCK_ADJUSTMENT_CONFIRMED", entityType: "StockAdjustment", entityId: id, after: result });
    return result;
  }

  async counts(user: AuthenticatedUser, query: { warehouseId?: string; status?: string; page?: number; pageSize?: number }) {
    const { skip, take, page, pageSize } = getPagination(query);
    const where = { tenantId: user.tenantId, ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}), ...(query.status ? { status: query.status as never } : {}) };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.stockCount.findMany({ where, include: { warehouse: true, adjustment: true, lines: { include: { catalogItem: true } } }, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.stockCount.count({ where })
    ]);
    return pageResponse(data, total, page, pageSize);
  }

  async createCount(user: AuthenticatedUser, dto: CreateStockCountDto) {
    const warehouse = await this.ensureWarehouse(this.prisma, user.tenantId, dto.warehouseId);
    const lines = await Promise.all(dto.lines.map(async (line) => {
      await this.ensureProduct(this.prisma, user.tenantId, line.catalogItemId);
      const balance = await this.prisma.stockBalance.findUnique({
        where: { tenantId_warehouseId_catalogItemId: { tenantId: user.tenantId, warehouseId: warehouse.id, catalogItemId: line.catalogItemId } }
      });
      const expectedQty = balance?.onHand ?? new Prisma.Decimal(0);
      const physicalQty = decimal(line.physicalQty, "Cantidad fisica");
      return {
        catalogItemId: line.catalogItemId,
        expectedQty,
        physicalQty,
        difference: physicalQty.minus(expectedQty),
        unitCost: balance?.averageCost ?? new Prisma.Decimal(0)
      };
    }));
    const count = await this.prisma.stockCount.create({
      data: {
        tenantId: user.tenantId,
        companyId: warehouse.companyId,
        branchId: warehouse.branchId,
        warehouseId: warehouse.id,
        reference: dto.reference,
        createdBy: user.id,
        lines: { createMany: { data: lines } }
      },
      include: { lines: true }
    });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "STOCK_COUNT_CREATED", entityType: "StockCount", entityId: count.id, after: count });
    return count;
  }

  async approveCount(user: AuthenticatedUser, id: string) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        const count = await tx.stockCount.findFirst({ where: { id, tenantId: user.tenantId }, include: { lines: true } });
        if (!count) {
          throw new NotFoundException("Conteo no encontrado.");
        }
        if (count.status === "APPROVED") {
          return count;
        }
        if (count.adjustmentId) {
          return count;
        }
        const lines = count.lines.filter((line) => !line.difference.eq(0));
        const adjustment = await tx.stockAdjustment.create({
          data: {
            tenantId: count.tenantId,
            companyId: count.companyId,
            branchId: count.branchId,
            warehouseId: count.warehouseId,
            status: "DRAFT",
            reason: "Conteo fisico",
            reference: count.reference ?? `Conteo ${count.id}`,
            createdBy: user.id,
            lines: { createMany: { data: lines.map((line) => ({ catalogItemId: line.catalogItemId, difference: line.difference, unitCost: line.unitCost })) } }
          }
        });
        await this.applyAdjustmentLines(tx, user, adjustment.id, "STOCK_COUNT");
        await tx.stockAdjustment.update({ where: { id: adjustment.id }, data: { status: "CONFIRMED", confirmedAt: new Date(), confirmedBy: user.id } });
        return tx.stockCount.update({
          where: { id },
          data: { status: "APPROVED", adjustmentId: adjustment.id, approvedAt: new Date(), approvedBy: user.id },
          include: { lines: true }
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "STOCK_COUNT_APPROVED", entityType: "StockCount", entityId: id, after: result });
    return result;
  }

  private validateEntryHeader(dto: CreateStockEntryDto): void {
    if (dto.type === StockEntryType.MANUAL && (!dto.reason || !dto.reference)) {
      throw new BadRequestException("El ingreso manual requiere motivo y referencia.");
    }
    if (dto.type === StockEntryType.PURCHASE_INVOICE && (!dto.supplierId || !dto.documentNumber || !dto.documentDate)) {
      throw new BadRequestException("El ingreso por factura requiere proveedor, numero de documento y fecha.");
    }
  }

  private async transitionTransfer(
    user: AuthenticatedUser,
    id: string,
    next: StockTransferStatus,
    previous: string[],
    data: Prisma.StockTransferUncheckedUpdateInput,
    action: AuditAction
  ) {
    const transfer = await this.getTransfer(user, id);
    if (transfer.status === next) {
      return transfer;
    }
    if (!previous.includes(transfer.status)) {
      throw new ConflictException("Transicion de transferencia no valida.");
    }
    const updated = await this.prisma.stockTransfer.update({ where: { id }, data: { status: next, ...data } });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action, entityType: "StockTransfer", entityId: id, after: updated });
    return this.getTransfer(user, id);
  }

  private async confirmAdjustmentTx(user: AuthenticatedUser, id: string) {
    return this.prisma.$transaction(
      async (tx) => {
        const adjustment = await tx.stockAdjustment.findFirst({ where: { id, tenantId: user.tenantId }, include: { lines: true } });
        if (!adjustment) {
          throw new NotFoundException("Ajuste no encontrado.");
        }
        if (adjustment.status === "CONFIRMED") {
          return adjustment;
        }
        await this.applyAdjustmentLines(tx, user, adjustment.id, "STOCK_ADJUSTMENT");
        return tx.stockAdjustment.update({ where: { id }, data: { status: "CONFIRMED", confirmedAt: new Date(), confirmedBy: user.id }, include: { lines: true } });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  }

  private async applyAdjustmentLines(tx: Tx, user: AuthenticatedUser, adjustmentId: string, sourceType: "STOCK_ADJUSTMENT" | "STOCK_COUNT"): Promise<void> {
    const adjustment = await tx.stockAdjustment.findUniqueOrThrow({ where: { id: adjustmentId }, include: { lines: true } });
    for (const line of adjustment.lines) {
      if (line.difference.gt(0)) {
        await this.applyMovement(tx, user, {
          warehouse: this.warehouseContext(adjustment),
          catalogItemId: line.catalogItemId,
          quantityIn: line.difference,
          quantityOut: new Prisma.Decimal(0),
          unitCost: line.unitCost,
          type: sourceType === "STOCK_COUNT" ? "STOCK_COUNT_IN" : "ADJUSTMENT_IN",
          sourceType,
          sourceId: adjustment.id,
          reference: adjustment.reference,
          correlationId: adjustment.correlationId,
          idempotencyKey: `${sourceType.toLowerCase()}-in:${adjustment.id}:${line.id}`
        });
      } else if (line.difference.lt(0)) {
        await this.applyMovement(tx, user, {
          warehouse: this.warehouseContext(adjustment),
          catalogItemId: line.catalogItemId,
          quantityIn: new Prisma.Decimal(0),
          quantityOut: line.difference.abs(),
          unitCost: line.unitCost,
          type: sourceType === "STOCK_COUNT" ? "STOCK_COUNT_OUT" : "ADJUSTMENT_OUT",
          sourceType,
          sourceId: adjustment.id,
          reference: adjustment.reference,
          correlationId: adjustment.correlationId,
          idempotencyKey: `${sourceType.toLowerCase()}-out:${adjustment.id}:${line.id}`
        });
      }
    }
  }

  private async ensureWarehouse(client: Tx | PrismaService, tenantId: string, warehouseId: string, companyId?: string): Promise<WarehouseContext> {
    const warehouse = await client.warehouse.findFirst({
      where: { id: warehouseId, tenantId, status: "ACTIVE", ...(companyId ? { companyId } : {}), company: { status: "ACTIVE" }, branch: { status: "ACTIVE" } }
    });
    if (!warehouse) {
      throw new NotFoundException("Bodega activa no encontrada para este tenant.");
    }
    return warehouse;
  }

  private async ensureSupplier(tenantId: string, companyId: string, supplierId: string): Promise<void> {
    const supplier = await this.prisma.supplier.findFirst({ where: { id: supplierId, tenantId, companyId, status: "ACTIVE" } });
    if (!supplier) {
      throw new NotFoundException("Proveedor activo no encontrado para esta empresa.");
    }
  }

  private async ensureProduct(client: Tx | PrismaService, tenantId: string, catalogItemId: string): Promise<void> {
    const item = await client.catalogItem.findFirst({
      where: { id: catalogItemId, tenantId, status: "ACTIVE" },
      include: { subcategory: { include: { category: true } } }
    });
    if (!item) {
      throw new NotFoundException("Producto no encontrado.");
    }
    if (item.subcategory.category.type !== CatalogType.PRODUCT) {
      throw new BadRequestException("Los servicios no pueden participar en movimientos de inventario.");
    }
  }

  private async getTransferForUpdate(tx: Tx, user: AuthenticatedUser, id: string) {
    const transfer = await tx.stockTransfer.findFirst({ where: { id, tenantId: user.tenantId }, include: { lines: true } });
    if (!transfer) {
      throw new NotFoundException("Transferencia no encontrada.");
    }
    await tx.$queryRawUnsafe('SELECT id FROM "StockTransfer" WHERE id = $1::uuid FOR UPDATE', id);
    return transfer;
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
    return { id: input.warehouseId, tenantId: input.tenantId, companyId: input.companyId, branchId: input.branchId };
  }

  private sourceWarehouseContext(input: { tenantId: string; companyId: string; sourceBranchId: string; sourceWarehouseId: string }): WarehouseContext {
    return { id: input.sourceWarehouseId, tenantId: input.tenantId, companyId: input.companyId, branchId: input.sourceBranchId };
  }

  private destinationWarehouseContext(input: { tenantId: string; companyId: string; destinationBranchId: string; destinationWarehouseId: string }): WarehouseContext {
    return { id: input.destinationWarehouseId, tenantId: input.tenantId, companyId: input.companyId, branchId: input.destinationBranchId };
  }

  private async applyMovement(
    tx: Tx,
    user: AuthenticatedUser,
    input: {
      warehouse: WarehouseContext;
      catalogItemId: string;
      quantityIn: Prisma.Decimal;
      quantityOut: Prisma.Decimal;
      unitCost: Prisma.Decimal;
      type: Prisma.InventoryMovementCreateInput["type"];
      sourceType: Prisma.InventoryMovementCreateInput["sourceType"];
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
    const previousOnHand = balance.onHand;
    const nextOnHand = previousOnHand.plus(input.quantityIn).minus(input.quantityOut);
    if (nextOnHand.lt(0)) {
      throw new BadRequestException("La operacion dejaria existencia negativa.");
    }
    const nextAverageCost = input.quantityIn.gt(0) && nextOnHand.gt(0)
      ? previousOnHand.mul(balance.averageCost).plus(input.quantityIn.mul(input.unitCost)).div(nextOnHand)
      : balance.averageCost;
    await tx.stockBalance.update({
      where: { id: balance.id },
      data: { onHand: nextOnHand, averageCost: nextAverageCost, version: { increment: 1 } }
    });
    return tx.inventoryMovement.create({
      data: {
        tenantId: user.tenantId,
        companyId: input.warehouse.companyId,
        branchId: input.warehouse.branchId,
        warehouseId: input.warehouse.id,
        catalogItemId: input.catalogItemId,
        type: input.type,
        quantityIn: input.quantityIn,
        quantityOut: input.quantityOut,
        previousOnHand,
        nextOnHand,
        unitCost: input.unitCost,
        totalCost: input.quantityIn.plus(input.quantityOut).mul(input.unitCost),
        sourceType: input.sourceType,
        sourceId: input.sourceId,
        reference: input.reference,
        correlationId: input.correlationId,
        idempotencyKey: input.idempotencyKey,
        responsibleUserId: user.id
      }
    });
  }

  private async applyReservedOut(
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
        type: "TRANSFER_OUT",
        quantityIn: 0,
        quantityOut: input.quantity,
        previousOnHand: balance.onHand,
        nextOnHand,
        unitCost: input.unitCost,
        totalCost: input.quantity.mul(input.unitCost),
        sourceType: "STOCK_TRANSFER",
        sourceId: input.sourceId,
        reference: input.reference,
        correlationId: input.correlationId,
        idempotencyKey: input.idempotencyKey,
        responsibleUserId: user.id
      }
    });
  }
}
