import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import type { AuthenticatedUser } from "../../shared/current-user";
import { AuditService } from "../../shared/audit.service";
import { getPagination, pageResponse } from "../../shared/pagination";
import { PrismaService } from "../../shared/prisma.service";
import type { SupplierDto } from "./suppliers.dto";

@Injectable()
export class SuppliersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async list(user: AuthenticatedUser, query: { companyId?: string; search?: string; page?: number; pageSize?: number }) {
    const { skip, take, page, pageSize } = getPagination(query);
    const where = {
      tenantId: user.tenantId,
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.search
        ? {
            OR: [
              { legalName: { contains: query.search, mode: "insensitive" as const } },
              { tradeName: { contains: query.search, mode: "insensitive" as const } },
              { fiscalId: { contains: query.search, mode: "insensitive" as const } }
            ]
          }
        : {})
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.supplier.findMany({ where, include: { company: true }, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.supplier.count({ where })
    ]);
    return pageResponse(data, total, page, pageSize);
  }

  async get(user: AuthenticatedUser, id: string) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id, tenantId: user.tenantId },
      include: { company: true }
    });
    if (!supplier) {
      throw new NotFoundException("Proveedor no encontrado.");
    }
    return supplier;
  }

  async create(user: AuthenticatedUser, dto: SupplierDto) {
    await this.ensureCompany(user.tenantId, dto.companyId);
    await this.ensureFiscalIdAvailable(dto.companyId, dto.fiscalId);
    const supplier = await this.prisma.supplier.create({
      data: { ...dto, tenantId: user.tenantId, createdBy: user.id }
    });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "SUPPLIER_CREATED", entityType: "Supplier", entityId: supplier.id, after: supplier });
    return supplier;
  }

  async update(user: AuthenticatedUser, id: string, dto: SupplierDto) {
    const before = await this.get(user, id);
    await this.ensureCompany(user.tenantId, dto.companyId);
    if (before.companyId !== dto.companyId || before.fiscalId !== dto.fiscalId) {
      await this.ensureFiscalIdAvailable(dto.companyId, dto.fiscalId);
    }
    const supplier = await this.prisma.supplier.update({ where: { id }, data: dto });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "SUPPLIER_UPDATED", entityType: "Supplier", entityId: id, before, after: supplier });
    return supplier;
  }

  async disable(user: AuthenticatedUser, id: string) {
    const before = await this.get(user, id);
    const supplier = await this.prisma.supplier.update({ where: { id }, data: { status: "INACTIVE" } });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "SUPPLIER_DISABLED", entityType: "Supplier", entityId: id, before, after: supplier });
    return supplier;
  }

  private async ensureCompany(tenantId: string, companyId: string): Promise<void> {
    const company = await this.prisma.company.findFirst({ where: { id: companyId, tenantId, status: "ACTIVE" } });
    if (!company) {
      throw new NotFoundException("Empresa activa no encontrada para este tenant.");
    }
  }

  private async ensureFiscalIdAvailable(companyId: string, fiscalId: string): Promise<void> {
    const exists = await this.prisma.supplier.findUnique({ where: { companyId_fiscalId: { companyId, fiscalId } } });
    if (exists) {
      throw new ConflictException("Ya existe un proveedor con esa identificacion en la empresa.");
    }
  }
}
