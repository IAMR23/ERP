import { NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { PeopleService } from "./people.service";

const user = { id: "u1", tenantId: "tenant-a", email: "a@test.com", name: "A", permissions: [] };

describe("PeopleService tenancy", () => {
  it("bloquea actualizacion de persona de otro tenant", async () => {
    const prisma = { person: { findFirst: vi.fn().mockResolvedValue(null) } } as any;
    const service = new PeopleService(prisma, { record: vi.fn() } as any);
    await expect(
      service.update(user, "person-b", {
        companyId: "company-b",
        category: "CLIENT",
        identificationType: "CEDULA",
        identificationNumber: "1700000001",
        name: "Cliente B"
      })
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.person.findFirst).toHaveBeenCalledWith({
      where: { id: "person-b", tenantId: "tenant-a" },
      include: { company: true }
    });
  });

  it("busca clientes activos por similitud de nombre dentro de la empresa", async () => {
    const rows = [
      {
        id: "person-1",
        tenantId: "tenant-a",
        companyId: "company-a",
        category: "CLIENT",
        customerType: "RETAIL",
        identificationType: "CEDULA",
        identificationNumber: "1717171717",
        name: "Maria Gomez",
        email: "maria@test.com",
        phone: "0991111111",
        status: "ACTIVE",
        createdAt: new Date("2026-01-02T00:00:00.000Z")
      },
      {
        id: "person-2",
        tenantId: "tenant-a",
        companyId: "company-a",
        category: "CLIENT",
        customerType: "FINAL_CONSUMER",
        identificationType: "CEDULA",
        identificationNumber: "0900000001",
        name: "Carlos Vera",
        email: null,
        phone: null,
        status: "ACTIVE",
        createdAt: new Date("2026-01-03T00:00:00.000Z")
      }
    ];
    const prisma = { person: { findMany: vi.fn().mockResolvedValue(rows) } } as any;
    const service = new PeopleService(prisma, { record: vi.fn() } as any);

    const page = await service.list(user, { companyId: "company-a", category: "CLIENT" as any, status: "ACTIVE", search: "mara gomz", pageSize: 8 });

    expect(prisma.person.findMany).toHaveBeenCalledTimes(2);
    expect(prisma.person.findMany).toHaveBeenNthCalledWith(1, {
      where: { tenantId: "tenant-a", companyId: "company-a", category: "CLIENT", status: "ACTIVE" },
      include: { company: true },
      orderBy: { createdAt: "desc" },
      take: 500
    });
    expect(page.data.map((person) => person.id)).toEqual(["person-1"]);
    expect(page.meta.total).toBe(1);
  });

  it("busca clientes activos por fragmento de cedula", async () => {
    const rows = [
      {
        id: "person-1",
        tenantId: "tenant-a",
        companyId: "company-a",
        category: "CLIENT",
        customerType: "RETAIL",
        identificationType: "CEDULA",
        identificationNumber: "1717171717",
        name: "Maria Gomez",
        email: null,
        phone: null,
        status: "ACTIVE",
        createdAt: new Date("2026-01-02T00:00:00.000Z")
      }
    ];
    const prisma = { person: { findMany: vi.fn().mockResolvedValue(rows) } } as any;
    const service = new PeopleService(prisma, { record: vi.fn() } as any);

    const page = await service.list(user, { companyId: "company-a", category: "CLIENT" as any, status: "ACTIVE", search: "1717", pageSize: 8 });

    expect(page.data[0]?.id).toBe("person-1");
    expect(page.meta.total).toBe(1);
  });
});
