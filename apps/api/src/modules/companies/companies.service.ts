import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import type { AuthenticatedUser } from "../../shared/current-user";
import { getPagination, pageResponse } from "../../shared/pagination";
import { PrismaService } from "../../shared/prisma.service";
import { AuditService } from "../../shared/audit.service";
import type { CompanyDto } from "./companies.dto";

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async list(user: AuthenticatedUser, query: { search?: string; page?: number; pageSize?: number }) {
    const { skip, take, page, pageSize } = getPagination(query);
    const where = {
      tenantId: user.tenantId,
      ...(query.search
        ? {
            OR: [
              { legalName: { contains: query.search, mode: "insensitive" as const } },
              { tradeName: { contains: query.search, mode: "insensitive" as const } },
              { ruc: { contains: query.search } }
            ]
          }
        : {})
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.company.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.company.count({ where })
    ]);
    return pageResponse(data, total, page, pageSize);
  }

  async get(user: AuthenticatedUser, id: string) {
    const company = await this.prisma.company.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!company) {
      throw new NotFoundException("Empresa no encontrada.");
    }
    return company;
  }

  async create(user: AuthenticatedUser, dto: CompanyDto) {
    await this.ensureRucAvailable(user.tenantId, dto.ruc);
    const company = await this.prisma.company.create({
      data: {
        tenantId: user.tenantId,
        legalName: dto.legalName,
        tradeName: dto.tradeName,
        ruc: dto.ruc,
        mainAddress: dto.mainAddress,
        email: dto.email,
        phone: dto.phone,
        logoObjectKey: dto.logoObjectKey,
        sriEnvironment: dto.sriEnvironment ?? "TEST",
        currency: dto.currency ?? "USD",
        timezone: dto.timezone ?? "America/Guayaquil",
        createdBy: user.id
      }
    });
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "COMPANY_CREATED",
      entityType: "Company",
      entityId: company.id,
      after: company
    });
    return company;
  }

  async update(user: AuthenticatedUser, id: string, dto: CompanyDto) {
    const before = await this.get(user, id);
    if (before.ruc !== dto.ruc) {
      await this.ensureRucAvailable(user.tenantId, dto.ruc);
    }
    const company = await this.prisma.company.update({
      where: { id },
      data: {
        legalName: dto.legalName,
        tradeName: dto.tradeName,
        ruc: dto.ruc,
        mainAddress: dto.mainAddress,
        email: dto.email,
        phone: dto.phone,
        logoObjectKey: dto.logoObjectKey,
        sriEnvironment: dto.sriEnvironment ?? before.sriEnvironment,
        currency: dto.currency ?? before.currency,
        timezone: dto.timezone ?? before.timezone
      }
    });
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "COMPANY_UPDATED",
      entityType: "Company",
      entityId: id,
      before,
      after: company
    });
    return company;
  }

  async disable(user: AuthenticatedUser, id: string) {
    const before = await this.get(user, id);
    const company = await this.prisma.company.update({ where: { id }, data: { status: "INACTIVE" } });
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "COMPANY_DISABLED",
      entityType: "Company",
      entityId: id,
      before,
      after: company
    });
    return company;
  }

  private async ensureRucAvailable(tenantId: string, ruc: string): Promise<void> {
    const exists = await this.prisma.company.findUnique({ where: { tenantId_ruc: { tenantId, ruc } } });
    if (exists) {
      throw new ConflictException("Ya existe una empresa con ese RUC en el tenant.");
    }
  }
}
