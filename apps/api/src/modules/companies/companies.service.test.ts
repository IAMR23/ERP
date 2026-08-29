import { NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { CompaniesService } from "./companies.service";

const user = { id: "u1", tenantId: "tenant-a", email: "a@test.com", name: "A", permissions: [] };

describe("CompaniesService tenancy", () => {
  it("lista empresas filtrando siempre por tenant autenticado", async () => {
    const prisma = {
      company: {
        findMany: vi.fn().mockResolvedValue([]),
        count: vi.fn().mockResolvedValue(0)
      },
      $transaction: vi.fn((promises: Promise<unknown>[]) => Promise.all(promises))
    } as any;
    const service = new CompaniesService(prisma, { record: vi.fn() } as any);
    await service.list(user, {});
    expect(prisma.company.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { tenantId: "tenant-a" } }));
  });

  it("no permite consultar una empresa de otro tenant aunque se conozca el id", async () => {
    const prisma = { company: { findFirst: vi.fn().mockResolvedValue(null) } } as any;
    const service = new CompaniesService(prisma, { record: vi.fn() } as any);
    await expect(service.get(user, "company-from-b")).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.company.findFirst).toHaveBeenCalledWith({ where: { id: "company-from-b", tenantId: "tenant-a" } });
  });
});
