import { NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { SuppliersService } from "./suppliers.service";

const user = { id: "u1", tenantId: "tenant-a", email: "a@test.com", name: "A", permissions: [] };

describe("SuppliersService tenancy", () => {
  it("bloquea actualizacion de proveedor de otro tenant", async () => {
    const prisma = { supplier: { findFirst: vi.fn().mockResolvedValue(null) } } as any;
    const service = new SuppliersService(prisma, { record: vi.fn() } as any);
    await expect(
      service.update(user, "supplier-b", {
        companyId: "company-b",
        fiscalId: "1790000000001",
        identificationType: "RUC",
        legalName: "Proveedor B"
      })
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.supplier.findFirst).toHaveBeenCalledWith({
      where: { id: "supplier-b", tenantId: "tenant-a" },
      include: { company: true }
    });
  });
});
