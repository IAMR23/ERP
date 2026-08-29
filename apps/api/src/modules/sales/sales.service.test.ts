import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { SalesService } from "./sales.service";

const user = { id: "00000000-0000-0000-0000-000000000011", tenantId: "00000000-0000-0000-0000-000000000001", email: "a@test.com", name: "A", permissions: [] };
const warehouse = {
  id: "00000000-0000-0000-0000-000000000021",
  tenantId: user.tenantId,
  companyId: "00000000-0000-0000-0000-000000000031",
  branchId: "00000000-0000-0000-0000-000000000041",
  branch: { sriEstablishmentCode: "001" }
};
const product = {
  id: "00000000-0000-0000-0000-000000000051",
  tenantId: user.tenantId,
  branchId: warehouse.branchId,
  internalCode: "P-001",
  name: "Producto",
  status: "ACTIVE",
  taxRateId: "00000000-0000-0000-0000-000000000061",
  taxRate: { id: "00000000-0000-0000-0000-000000000061", ratePercent: new Prisma.Decimal(15) },
  subcategory: { category: { type: "PRODUCT" } }
};

function createPrisma(overrides: Record<string, unknown> = {}) {
  const tx = {
    warehouse: { findFirst: vi.fn().mockResolvedValue(warehouse) },
    person: { findFirst: vi.fn().mockResolvedValue(null) },
    paymentMethod: { findFirst: vi.fn().mockResolvedValue({ id: "00000000-0000-0000-0000-000000000071", code: "CASH", status: "ACTIVE" }) },
    saleDocumentSequence: {
      upsert: vi.fn().mockResolvedValue({ id: "00000000-0000-0000-0000-000000000081" }),
      update: vi.fn().mockResolvedValue({ currentNumber: 1 })
    },
    sale: {
      create: vi.fn().mockResolvedValue({ id: "00000000-0000-0000-0000-000000000091" }),
      update: vi.fn().mockResolvedValue({}),
      findFirst: vi.fn()
    },
    catalogItem: { findFirst: vi.fn().mockResolvedValue(product) },
    taxRate: { findFirst: vi.fn().mockResolvedValue({ id: product.taxRateId, ratePercent: new Prisma.Decimal(15) }) },
    stockBalance: {
      upsert: vi.fn().mockResolvedValue({ id: "00000000-0000-0000-0000-000000000101" }),
      findUniqueOrThrow: vi.fn().mockResolvedValue({
        id: "00000000-0000-0000-0000-000000000101",
        onHand: new Prisma.Decimal(10),
        reserved: new Prisma.Decimal(0),
        averageCost: new Prisma.Decimal(4)
      }),
      update: vi.fn()
    },
    saleLine: { create: vi.fn().mockResolvedValue({ id: "00000000-0000-0000-0000-000000000111" }), update: vi.fn() },
    salePayment: { create: vi.fn() },
    inventoryMovement: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn() },
    $queryRawUnsafe: vi.fn(),
    ...overrides
  };
  const prisma = {
    $transaction: vi.fn((callback: (client: typeof tx) => unknown) => Array.isArray(callback) ? Promise.all(callback) : callback(tx)),
    sale: { findFirst: vi.fn().mockResolvedValue({ id: "sale-1", lines: [], payments: [] }) }
  };
  return { prisma, tx };
}

describe("SalesService", () => {
  it("aplica 15% de descuento mayorista y descuenta stock", async () => {
    const { prisma, tx } = createPrisma();
    const service = new SalesService(prisma as never, { record: vi.fn() } as never);

    await service.create(user, {
      warehouseId: warehouse.id,
      customerType: "WHOLESALE",
      lines: [{ catalogItemId: product.id, quantity: "2", unitPrice: "10.00" }]
    });

    const saleLineData = tx.saleLine.create.mock.calls[0]![0].data;
    const saleTotals = tx.sale.update.mock.calls[0]![0].data;
    expect(saleLineData.discountRate.toString()).toBe("15");
    expect(saleLineData.discountAmount.toString()).toBe("3");
    expect(saleLineData.taxAmount.toString()).toBe("2.55");
    expect(saleTotals.total.toString()).toBe("19.55");
    expect(tx.stockBalance.update).toHaveBeenCalledWith({
      where: { id: "00000000-0000-0000-0000-000000000101" },
      data: { onHand: new Prisma.Decimal(8), version: { increment: 1 } }
    });
    expect(tx.salePayment.create.mock.calls[0]![0].data.amount.toString()).toBe("19.55");
  });

  it("aplica 10% a minorista y 0% por defecto a consumidor final", async () => {
    const retail = createPrisma();
    await new SalesService(retail.prisma as never, { record: vi.fn() } as never).create(user, {
      warehouseId: warehouse.id,
      customerType: "RETAIL",
      lines: [{ catalogItemId: product.id, quantity: "1", unitPrice: "10" }]
    });
    expect(retail.tx.saleLine.create.mock.calls[0]![0].data.discountAmount.toString()).toBe("1");

    const finalConsumer = createPrisma();
    await new SalesService(finalConsumer.prisma as never, { record: vi.fn() } as never).create(user, {
      warehouseId: warehouse.id,
      lines: [{ catalogItemId: product.id, quantity: "1", unitPrice: "10" }]
    });
    expect(finalConsumer.tx.sale.create.mock.calls[0]![0].data.customerType).toBe("FINAL_CONSUMER");
    expect(finalConsumer.tx.saleLine.create.mock.calls[0]![0].data.discountAmount.toString()).toBe("0");
  });

  it("usa efectivo por defecto y rechaza forma de pago inexistente o inactiva", async () => {
    const ok = createPrisma();
    await new SalesService(ok.prisma as never, { record: vi.fn() } as never).create(user, {
      warehouseId: warehouse.id,
      lines: [{ catalogItemId: product.id, quantity: "1", unitPrice: "10" }]
    });
    expect(ok.tx.paymentMethod.findFirst).toHaveBeenCalledWith({ where: { tenantId: user.tenantId, code: "CASH", status: "ACTIVE" } });

    const missing = createPrisma({ paymentMethod: { findFirst: vi.fn().mockResolvedValue(null) } });
    await expect(new SalesService(missing.prisma as never, { record: vi.fn() } as never).create(user, {
      warehouseId: warehouse.id,
      paymentMethodId: "00000000-0000-0000-0000-000000000072",
      lines: [{ catalogItemId: product.id, quantity: "1", unitPrice: "10" }]
    })).rejects.toBeInstanceOf(NotFoundException);
  });

  it("rechaza precio con coma, negativo, cero y mas de tres decimales", async () => {
    for (const unitPrice of ["10,50", "-10", "0", "1.2345", "1e3", "+10"]) {
      const { prisma } = createPrisma();
      await expect(new SalesService(prisma as never, { record: vi.fn() } as never).create(user, {
        warehouseId: warehouse.id,
        lines: [{ catalogItemId: product.id, quantity: "1", unitPrice }]
      })).rejects.toBeInstanceOf(BadRequestException);
    }
  });

  it("genera numero de documento con secuencia bloqueada", async () => {
    const { prisma, tx } = createPrisma();
    await new SalesService(prisma as never, { record: vi.fn() } as never).create(user, {
      warehouseId: warehouse.id,
      documentType: "INVOICE",
      lines: [{ catalogItemId: product.id, quantity: "1", unitPrice: "10" }]
    });
    expect(tx.$queryRawUnsafe).toHaveBeenCalledWith('SELECT id FROM "SaleDocumentSequence" WHERE id = $1::uuid FOR UPDATE', "00000000-0000-0000-0000-000000000081");
    expect(tx.sale.create.mock.calls[0]![0].data.documentNumber).toBe("001-001-000000001");
  });

  it("la venta pendiente reserva stock y no crea SALE_OUT", async () => {
    const { prisma, tx } = createPrisma();
    await new SalesService(prisma as never, { record: vi.fn() } as never).create(user, {
      warehouseId: warehouse.id,
      delivered: false,
      lines: [{ catalogItemId: product.id, quantity: "2", unitPrice: "10" }]
    });
    expect(tx.sale.create.mock.calls[0]![0].data.status).toBe("PENDING_DELIVERY");
    expect(tx.stockBalance.update).toHaveBeenCalledWith({
      where: { id: "00000000-0000-0000-0000-000000000101" },
      data: { reserved: { increment: new Prisma.Decimal(2) }, version: { increment: 1 } }
    });
    expect(tx.inventoryMovement.create).not.toHaveBeenCalled();
  });

  it("rechaza cantidades mayores al stock disponible", async () => {
    const { prisma } = createPrisma({
      stockBalance: {
        upsert: vi.fn().mockResolvedValue({ id: "00000000-0000-0000-0000-000000000101" }),
        findUniqueOrThrow: vi.fn().mockResolvedValue({
          id: "00000000-0000-0000-0000-000000000101",
          onHand: new Prisma.Decimal(1),
          reserved: new Prisma.Decimal(0),
          averageCost: new Prisma.Decimal(4)
        })
      }
    });
    const service = new SalesService(prisma as never, { record: vi.fn() } as never);

    await expect(
      service.create(user, {
        warehouseId: warehouse.id,
        lines: [{ catalogItemId: product.id, quantity: "2", unitPrice: "10.00" }]
      })
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
