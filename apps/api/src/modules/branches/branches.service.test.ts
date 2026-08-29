import { NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { BranchesService } from "./branches.service";

const user = { id: "u1", tenantId: "tenant-a", email: "a@test.com", name: "A", permissions: [] };

describe("BranchesService tenancy", () => {
  it("no modifica sucursales fuera del tenant", async () => {
    const prisma = { branch: { findFirst: vi.fn().mockResolvedValue(null) } } as any;
    const service = new BranchesService(prisma, { record: vi.fn() } as any);
    await expect(
      service.update(user, "branch-b", {
        companyId: "company-b",
        code: "001",
        name: "Sucursal B",
        address: "Dir",
        phone: "1",
        email: "b@test.com",
        managerName: "B"
      })
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.branch.findFirst).toHaveBeenCalledWith({
      where: { id: "branch-b", tenantId: "tenant-a" },
      include: { company: true }
    });
  });
});
