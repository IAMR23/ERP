import { BadRequestException, NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { CatalogService } from "./catalog.service";

const user = { id: "u1", tenantId: "tenant-a", email: "a@test.com", name: "A", permissions: [] };

describe("CatalogService", () => {
  it("filtra items por tenant autenticado", async () => {
    const prisma = {
      catalogItem: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0) },
      $transaction: vi.fn((promises: Promise<unknown>[]) => Promise.all(promises))
    } as any;
    const service = new CatalogService(prisma, { record: vi.fn() } as any, {} as any);
    await service.items(user, {});
    expect(prisma.catalogItem.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { tenantId: "tenant-a" } }));
  });

  it("no consulta items de otro tenant por id manual", async () => {
    const prisma = { catalogItem: { findFirst: vi.fn().mockResolvedValue(null) } } as any;
    const service = new CatalogService(prisma, { record: vi.fn() } as any, {} as any);
    await expect(service.item(user, "item-b")).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.catalogItem.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "item-b", tenantId: "tenant-a" } }));
  });

  it("rechaza imagenes para servicios", async () => {
    const prisma = {
      catalogItem: {
        findFirst: vi.fn().mockResolvedValue({
          id: "svc",
          tenantId: "tenant-a",
          subcategory: { category: { type: "SERVICE" } },
          images: []
        })
      }
    } as any;
    const service = new CatalogService(prisma, { record: vi.fn() } as any, {} as any);
    await expect(
      service.uploadImage(user, "svc", { buffer: Buffer.from("x"), originalname: "x.png" }, { position: 0 })
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
