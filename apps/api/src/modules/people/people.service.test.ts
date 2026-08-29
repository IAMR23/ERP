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
});
