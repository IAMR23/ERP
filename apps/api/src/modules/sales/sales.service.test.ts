import { BadRequestException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { SalesService } from "./sales.service";

const user = { id: "u1", tenantId: "tenant-a", email: "a@test.com", name: "A", permissions: [] };
const warehouse = { id: "wh-1", tenantId: "tenant-a", companyId: "company-a", branchId: "branch-a" };
const product = {
  id: "item-1",
  tenantId: "tenant-a",
  branchId: "branch-a",
  internalCode: "P-001",
  name: "Producto",
  status: "ACTIVE",
  taxRateId: "tax-15",
  taxRate: { id: "tax-15", ratePercent: new Prisma.Decimal(15) },
  subcategory: { category: { type: "PRODUCT" } }
};

describe("SalesService", () => {
  it("aplica 5% de descuento mayorista y descuenta stock", async () => {
    const tx = {
      warehouse: { findFirst: vi.fn().mockResolvedValue(warehouse) },
      sale: {
        create: vi.fn().mockResolvedValue({ id: "00000000-0000-0000-0000-000000000101" }),
        update: vi.fn().mockResolvedValue({})
      },
      catalogItem: { findFirst: vi.fn().mockResolvedValue(product) },
      taxRate: { findFirst: vi.fn().mockResolvedValue({ id: "tax-15", ratePercent: new Prisma.Decimal(15) }) },
      stockBalance: {
        upsert: vi.fn().mockResolvedValue({ id: "bal-1" }),
        findUniqueOrThrow: vi.fn().mockResolvedValue({
          id: "bal-1",
          onHand: new Prisma.Decimal(10),
          reserved: new Prisma.Decimal(0),
          averageCost: new Prisma.Decimal(4)
        }),
        update: vi.fn()
      },
      saleLine: { create: vi.fn().mockResolvedValue({ id: "line-1" }) },
      inventoryMovement: { create: vi.fn() },
      $queryRawUnsafe: vi.fn()
    };
    const prisma = {
      $transaction: vi.fn((callback: (client: any) => unknown) => callback(tx)),
      sale: { findFirst: vi.fn().mockResolvedValue({ id: "sale-1", lines: [] }) }
    } as any;
    const service = new SalesService(prisma, { record: vi.fn() } as any);

    await service.create(user, {
      warehouseId: "wh-1",
      customerType: "WHOLESALE",
      lines: [{ catalogItemId: "item-1", quantity: "2", unitPrice: "10.00" }]
    });

    const saleLineData = tx.saleLine.create.mock.calls[0]![0].data;
    const saleTotals = tx.sale.update.mock.calls[0]![0].data;
    expect(saleLineData.discountAmount.toString()).toBe("1");
    expect(saleLineData.taxAmount.toString()).toBe("2.85");
    expect(saleTotals.total.toString()).toBe("21.85");
    expect(tx.stockBalance.update).toHaveBeenCalledWith({
      where: { id: "bal-1" },
      data: { onHand: new Prisma.Decimal(8), version: { increment: 1 } }
    });
  });

  it("rechaza cantidades mayores al stock disponible", async () => {
    const tx = {
      warehouse: { findFirst: vi.fn().mockResolvedValue(warehouse) },
      sale: { create: vi.fn().mockResolvedValue({ id: "00000000-0000-0000-0000-000000000102" }) },
      catalogItem: { findFirst: vi.fn().mockResolvedValue(product) },
      stockBalance: {
        upsert: vi.fn().mockResolvedValue({ id: "bal-1" }),
        findUniqueOrThrow: vi.fn().mockResolvedValue({
          id: "bal-1",
          onHand: new Prisma.Decimal(1),
          reserved: new Prisma.Decimal(0),
          averageCost: new Prisma.Decimal(4)
        })
      },
      $queryRawUnsafe: vi.fn()
    };
    const prisma = { $transaction: vi.fn((callback: (client: any) => unknown) => callback(tx)) } as any;
    const service = new SalesService(prisma, { record: vi.fn() } as any);

    await expect(
      service.create(user, {
        warehouseId: "wh-1",
        lines: [{ catalogItemId: "item-1", quantity: "2", unitPrice: "10.00" }]
      })
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
