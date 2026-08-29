import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import type { AuthenticatedUser } from "../../shared/current-user";
import { AuditService } from "../../shared/audit.service";
import { getPagination, pageResponse } from "../../shared/pagination";
import { PrismaService } from "../../shared/prisma.service";
import type { WarehouseDto } from "./warehouses.dto";

@Injectable()
export class WarehousesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async list(user: AuthenticatedUser, query: { companyId?: string; branchId?: string; search?: string; page?: number; pageSize?: number }) {
    const { skip, take, page, pageSize } = getPagination(query);
    const where = {
      tenantId: user.tenantId,
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.branchId ? { branchId: query.branchId } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: "insensitive" as const } },
              { code: { contains: query.search, mode: "insensitive" as const } }
            ]
          }
        : {})
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.warehouse.findMany({ where, include: { company: true, branch: true }, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.warehouse.count({ where })
    ]);
    return pageResponse(data, total, page, pageSize);
  }

  async get(user: AuthenticatedUser, id: string) {
    const warehouse = await this.prisma.warehouse.findFirst({
      where: { id, tenantId: user.tenantId },
      include: { company: true, branch: true }
    });
    if (!warehouse) {
      throw new NotFoundException("Bodega no encontrada.");
    }
    return warehouse;
  }

  async create(user: AuthenticatedUser, dto: WarehouseDto) {
    await this.ensureBranch(user.tenantId, dto.companyId, dto.branchId);
    await this.ensureCodeAvailable(dto.companyId, dto.code);
    const warehouse = await this.prisma.warehouse.create({
      data: { ...dto, tenantId: user.tenantId, isMain: Boolean(dto.isMain), createdBy: user.id }
    });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "WAREHOUSE_CREATED", entityType: "Warehouse", entityId: warehouse.id, after: warehouse });
    return warehouse;
  }

  async update(user: AuthenticatedUser, id: string, dto: WarehouseDto) {
    const before = await this.get(user, id);
    await this.ensureBranch(user.tenantId, dto.companyId, dto.branchId);
    if (before.companyId !== dto.companyId || before.code !== dto.code) {
      await this.ensureCodeAvailable(dto.companyId, dto.code);
    }
    const warehouse = await this.prisma.warehouse.update({ where: { id }, data: { ...dto, isMain: Boolean(dto.isMain) } });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "WAREHOUSE_UPDATED", entityType: "Warehouse", entityId: id, before, after: warehouse });
    return warehouse;
  }

  async disable(user: AuthenticatedUser, id: string) {
    const before = await this.get(user, id);
    const warehouse = await this.prisma.warehouse.update({ where: { id }, data: { status: "INACTIVE" } });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "WAREHOUSE_DISABLED", entityType: "Warehouse", entityId: id, before, after: warehouse });
    return warehouse;
  }

  private async ensureBranch(tenantId: string, companyId: string, branchId: string): Promise<void> {
    const branch = await this.prisma.branch.findFirst({
      where: { id: branchId, tenantId, companyId, status: "ACTIVE", company: { status: "ACTIVE" } }
    });
    if (!branch) {
      throw new NotFoundException("Sucursal activa no encontrada para la empresa indicada.");
    }
  }

  private async ensureCodeAvailable(companyId: string, code: string): Promise<void> {
    const exists = await this.prisma.warehouse.findUnique({ where: { companyId_code: { companyId, code } } });
    if (exists) {
      throw new ConflictException("Ya existe una bodega con ese codigo en la empresa.");
    }
  }
}
