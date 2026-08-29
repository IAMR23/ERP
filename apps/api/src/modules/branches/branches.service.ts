import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import type { AuthenticatedUser } from "../../shared/current-user";
import { AuditService } from "../../shared/audit.service";
import { getPagination, pageResponse } from "../../shared/pagination";
import { PrismaService } from "../../shared/prisma.service";
import type { BranchDto } from "./branches.dto";

@Injectable()
export class BranchesService {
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
              { name: { contains: query.search, mode: "insensitive" as const } },
              { code: { contains: query.search } }
            ]
          }
        : {})
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.branch.findMany({ where, include: { company: true }, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.branch.count({ where })
    ]);
    return pageResponse(data, total, page, pageSize);
  }

  async get(user: AuthenticatedUser, id: string) {
    const branch = await this.prisma.branch.findFirst({
      where: { id, tenantId: user.tenantId },
      include: { company: true }
    });
    if (!branch) {
      throw new NotFoundException("Sucursal no encontrada.");
    }
    return branch;
  }

  async create(user: AuthenticatedUser, dto: BranchDto) {
    await this.ensureCompany(user.tenantId, dto.companyId);
    await this.ensureCodeAvailable(dto.companyId, dto.code);
    const branch = await this.prisma.branch.create({
      data: {
        tenantId: user.tenantId,
        companyId: dto.companyId,
        code: dto.code,
        name: dto.name,
        address: dto.address,
        phone: dto.phone,
        email: dto.email,
        managerName: dto.managerName,
        sriEstablishmentCode: dto.sriEstablishmentCode ?? "001"
      }
    });
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "BRANCH_CREATED",
      entityType: "Branch",
      entityId: branch.id,
      after: branch
    });
    return branch;
  }

  async update(user: AuthenticatedUser, id: string, dto: BranchDto) {
    const before = await this.get(user, id);
    await this.ensureCompany(user.tenantId, dto.companyId);
    if (before.companyId !== dto.companyId || before.code !== dto.code) {
      await this.ensureCodeAvailable(dto.companyId, dto.code);
    }
    const branch = await this.prisma.branch.update({
      where: { id },
      data: {
        companyId: dto.companyId,
        code: dto.code,
        name: dto.name,
        address: dto.address,
        phone: dto.phone,
        email: dto.email,
        managerName: dto.managerName,
        sriEstablishmentCode: dto.sriEstablishmentCode ?? before.sriEstablishmentCode
      }
    });
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "BRANCH_UPDATED",
      entityType: "Branch",
      entityId: id,
      before,
      after: branch
    });
    return branch;
  }

  async disable(user: AuthenticatedUser, id: string) {
    const before = await this.get(user, id);
    const branch = await this.prisma.branch.update({ where: { id }, data: { status: "INACTIVE" } });
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "BRANCH_DISABLED",
      entityType: "Branch",
      entityId: id,
      before,
      after: branch
    });
    return branch;
  }

  private async ensureCompany(tenantId: string, companyId: string): Promise<void> {
    const company = await this.prisma.company.findFirst({ where: { id: companyId, tenantId } });
    if (!company) {
      throw new NotFoundException("Empresa no encontrada para este tenant.");
    }
  }

  private async ensureCodeAvailable(companyId: string, code: string): Promise<void> {
    const exists = await this.prisma.branch.findUnique({ where: { companyId_code: { companyId, code } } });
    if (exists) {
      throw new ConflictException("Ya existe una sucursal con ese codigo en la empresa.");
    }
  }
}
