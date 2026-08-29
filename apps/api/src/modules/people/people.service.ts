import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PersonCategory } from "@prisma/client";
import type { AuthenticatedUser } from "../../shared/current-user";
import { AuditService } from "../../shared/audit.service";
import { getPagination, pageResponse } from "../../shared/pagination";
import { PrismaService } from "../../shared/prisma.service";
import type { PersonDto } from "./people.dto";

type PeopleQuery = {
  companyId?: string;
  category?: PersonCategory;
  status?: "ACTIVE" | "INACTIVE";
  search?: string;
  page?: number;
  pageSize?: number;
};

@Injectable()
export class PeopleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async list(user: AuthenticatedUser, query: PeopleQuery) {
    const { skip, take, page, pageSize } = getPagination(query);
    const where = {
      tenantId: user.tenantId,
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: "insensitive" as const } },
              { email: { contains: query.search, mode: "insensitive" as const } },
              { phone: { contains: query.search, mode: "insensitive" as const } },
              { identificationNumber: { contains: query.search, mode: "insensitive" as const } }
            ]
          }
        : {})
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.person.findMany({ where, include: { company: true }, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.person.count({ where })
    ]);
    return pageResponse(data, total, page, pageSize);
  }

  async get(user: AuthenticatedUser, id: string) {
    const person = await this.prisma.person.findFirst({
      where: { id, tenantId: user.tenantId },
      include: { company: true }
    });
    if (!person) {
      throw new NotFoundException("Persona no encontrada.");
    }
    return person;
  }

  async create(user: AuthenticatedUser, dto: PersonDto) {
    await this.ensureCompany(user.tenantId, dto.companyId);
    await this.ensureIdentificationAvailable(dto.companyId, dto.identificationNumber);
    const person = await this.prisma.person.create({
      data: { ...dto, tenantId: user.tenantId, createdBy: user.id }
    });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "PERSON_CREATED", entityType: "Person", entityId: person.id, after: person });
    return person;
  }

  async update(user: AuthenticatedUser, id: string, dto: PersonDto) {
    const before = await this.get(user, id);
    await this.ensureCompany(user.tenantId, dto.companyId);
    if (before.companyId !== dto.companyId || before.identificationNumber !== dto.identificationNumber) {
      await this.ensureIdentificationAvailable(dto.companyId, dto.identificationNumber);
    }
    const person = await this.prisma.person.update({ where: { id }, data: dto });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "PERSON_UPDATED", entityType: "Person", entityId: id, before, after: person });
    return person;
  }

  async disable(user: AuthenticatedUser, id: string) {
    const before = await this.get(user, id);
    const person = await this.prisma.person.update({ where: { id }, data: { status: "INACTIVE" } });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "PERSON_DISABLED", entityType: "Person", entityId: id, before, after: person });
    return person;
  }

  private async ensureCompany(tenantId: string, companyId: string): Promise<void> {
    const company = await this.prisma.company.findFirst({ where: { id: companyId, tenantId, status: "ACTIVE" } });
    if (!company) {
      throw new NotFoundException("Empresa activa no encontrada para este tenant.");
    }
  }

  private async ensureIdentificationAvailable(companyId: string, identificationNumber: string): Promise<void> {
    const exists = await this.prisma.person.findUnique({ where: { companyId_identificationNumber: { companyId, identificationNumber } } });
    if (exists) {
      throw new ConflictException("Ya existe una persona con esa identificacion en la empresa.");
    }
  }
}
