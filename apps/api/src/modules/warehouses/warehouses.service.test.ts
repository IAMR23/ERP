import { NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { WarehousesService } from "./warehouses.service";

const user = { id: "u1", tenantId: "tenant-a", email: "a@test.com", name: "A", permissions: [] };

describe("WarehousesService", () => {
  it("rechaza una bodega en sucursal ajena a la empresa/tenant", async () => {
    const prisma = {
      branch: { findFirst: vi.fn().mockResolvedValue(null) }
    } as any;
    const service = new WarehousesService(prisma, { record: vi.fn() } as any);
    await expect(
      service.create(user, {
        companyId: "company-a",
        branchId: "branch-b",
        code: "B1",
        name: "Bodega"
      })
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.branch.findFirst).toHaveBeenCalledWith({
      where: { id: "branch-b", tenantId: "tenant-a", companyId: "company-a", status: "ACTIVE", company: { status: "ACTIVE" } }
    });
  });
});
