import { BadRequestException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { InventoryService } from "./inventory.service";

const user = { id: "u1", tenantId: "tenant-a", email: "a@test.com", name: "A", permissions: [] };
const warehouse = { id: "wh-1", tenantId: "tenant-a", companyId: "company-a", branchId: "branch-a" };

describe("InventoryService", () => {
  it("rechaza ingreso manual sin motivo y referencia", async () => {
    const service = new InventoryService({} as any, { record: vi.fn() } as any);
    await expect(
      service.createEntry(user, {
        companyId: "company-a",
        warehouseId: "wh-1",
        type: "MANUAL",
        lines: [{ catalogItemId: "item-1", quantity: "1", unitCost: "1" }]
      })
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("rechaza factura de compra sin proveedor/documento/fecha", async () => {
    const service = new InventoryService({} as any, { record: vi.fn() } as any);
    await expect(
      service.createEntry(user, {
        companyId: "company-a",
        warehouseId: "wh-1",
        type: "PURCHASE_INVOICE",
        lines: [{ catalogItemId: "item-1", quantity: "1", unitCost: "1" }]
      })
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("rechaza servicios en movimientos de inventario", async () => {
    const prisma = {
      warehouse: { findFirst: vi.fn().mockResolvedValue(warehouse) },
      catalogItem: {
        findFirst: vi.fn().mockResolvedValue({
          id: "svc-1",
          tenantId: "tenant-a",
          status: "ACTIVE",
          subcategory: { category: { type: "SERVICE" } }
        })
      }
    } as any;
    const service = new InventoryService(prisma, { record: vi.fn() } as any);
    await expect(
      service.createEntry(user, {
        companyId: "company-a",
        warehouseId: "wh-1",
        type: "OPENING_BALANCE",
        lines: [{ catalogItemId: "svc-1", quantity: "1", unitCost: "1" }]
      })
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("confirmar un ingreso confirmado no duplica movimientos", async () => {
    const tx = {
      stockEntry: {
        findFirst: vi.fn().mockResolvedValue({ id: "entry-1", status: "CONFIRMED", lines: [] })
      },
      inventoryMovement: { create: vi.fn() }
    };
    const prisma = {
      $transaction: vi.fn((callback: (client: any) => unknown) => callback(tx)),
      stockEntry: { findFirst: vi.fn().mockResolvedValue({ id: "entry-1", status: "CONFIRMED", lines: [] }) }
    } as any;
    const service = new InventoryService(prisma, { record: vi.fn() } as any);
    await service.confirmEntry(user, "entry-1");
    expect(tx.inventoryMovement.create).not.toHaveBeenCalled();
  });

  it("aprobar transferencia reserva stock disponible", async () => {
    const quantity = new Prisma.Decimal(3);
    const tx = {
      stockTransfer: {
        findFirst: vi.fn().mockResolvedValue({
          id: "tr-1",
          tenantId: "tenant-a",
          companyId: "company-a",
          sourceWarehouseId: "wh-1",
          sourceBranchId: "branch-a",
          status: "REQUESTED",
          lines: [{ id: "line-1", catalogItemId: "item-1", quantity }]
        }),
        update: vi.fn().mockResolvedValue({ id: "tr-1", status: "APPROVED", lines: [] })
      },
      stockBalance: {
        upsert: vi.fn().mockResolvedValue({ id: "bal-1" }),
        findUniqueOrThrow: vi.fn().mockResolvedValue({
          id: "bal-1",
          onHand: new Prisma.Decimal(10),
          reserved: new Prisma.Decimal(2),
          averageCost: new Prisma.Decimal(5)
        }),
        update: vi.fn()
      },
      $queryRawUnsafe: vi.fn()
    };
    const prisma = {
      $transaction: vi.fn((callback: (client: any) => unknown) => callback(tx)),
      stockTransfer: { findFirst: vi.fn().mockResolvedValue({ id: "tr-1", status: "APPROVED", lines: [], sourceWarehouse: {}, destinationWarehouse: {} }) }
    } as any;
    const service = new InventoryService(prisma, { record: vi.fn() } as any);
    await service.approveTransfer(user, "tr-1");
    expect(tx.stockBalance.update).toHaveBeenCalledWith({
      where: { id: "bal-1" },
      data: { reserved: { increment: quantity }, version: { increment: 1 } }
    });
  });

  it("aprobar conteo dos veces no crea otro ajuste", async () => {
    const tx = {
      stockCount: { findFirst: vi.fn().mockResolvedValue({ id: "cnt-1", status: "APPROVED", adjustmentId: "adj-1", lines: [] }) },
      stockAdjustment: { create: vi.fn() }
    };
    const prisma = { $transaction: vi.fn((callback: (client: any) => unknown) => callback(tx)) } as any;
    const service = new InventoryService(prisma, { record: vi.fn() } as any);
    await service.approveCount(user, "cnt-1");
    expect(tx.stockAdjustment.create).not.toHaveBeenCalled();
  });
});
