import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { AuthenticatedUser } from "../../shared/current-user";
import { AuditService } from "../../shared/audit.service";
import { PrismaService } from "../../shared/prisma.service";
import type { AssignPermissionsDto, AssignUserRolesDto, RoleDto } from "./roles.dto";

const phaseOnePermissions = [
  "company.view",
  "company.create",
  "company.update",
  "company.disable",
  "branch.view",
  "branch.create",
  "branch.update",
  "branch.disable",
  "catalog.view",
  "catalog.create",
  "catalog.update",
  "catalog.disable",
  "role.view",
  "role.create",
  "role.update",
  "role.assign",
  "user.view",
  "user.manage"
] as const;

@Injectable()
export class RolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  permissions(user: AuthenticatedUser) {
    return this.prisma.permission.findMany({
      where: { tenantId: user.tenantId },
      orderBy: { code: "asc" }
    });
  }

  roles(user: AuthenticatedUser) {
    return this.prisma.role.findMany({
      where: { tenantId: user.tenantId },
      include: { permissions: { include: { permission: true } } },
      orderBy: { createdAt: "desc" }
    });
  }

  async create(user: AuthenticatedUser, dto: RoleDto) {
    const role = await this.prisma.role.create({
      data: { tenantId: user.tenantId, name: dto.name, description: dto.description }
    });
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "ROLE_CREATED",
      entityType: "Role",
      entityId: role.id,
      after: role
    });
    return role;
  }

  async update(user: AuthenticatedUser, id: string, dto: RoleDto) {
    const before = await this.getRole(user.tenantId, id);
    const role = await this.prisma.role.update({
      where: { id },
      data: { name: dto.name, description: dto.description }
    });
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "ROLE_UPDATED",
      entityType: "Role",
      entityId: id,
      before,
      after: role
    });
    return role;
  }

  async disable(user: AuthenticatedUser, id: string) {
    const before = await this.getRole(user.tenantId, id);
    const role = await this.prisma.role.update({ where: { id }, data: { status: "INACTIVE" } });
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "ROLE_DISABLED",
      entityType: "Role",
      entityId: id,
      before,
      after: role
    });
    return role;
  }

  async assignPermissions(user: AuthenticatedUser, id: string, dto: AssignPermissionsDto) {
    await this.getRole(user.tenantId, id);
    const unsupported = dto.permissionCodes.filter((code) => !phaseOnePermissions.includes(code as any));
    if (unsupported.length) {
      throw new BadRequestException(`Permisos fuera de fase 1: ${unsupported.join(", ")}`);
    }
    const permissions = await this.prisma.permission.findMany({
      where: { tenantId: user.tenantId, code: { in: dto.permissionCodes } }
    });
    await this.prisma.$transaction([
      this.prisma.rolePermission.deleteMany({ where: { roleId: id } }),
      this.prisma.rolePermission.createMany({
        data: permissions.map((permission) => ({ roleId: id, permissionId: permission.id })),
        skipDuplicates: true
      })
    ]);
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "ROLE_PERMISSIONS_ASSIGNED",
      entityType: "Role",
      entityId: id,
      after: { permissionCodes: dto.permissionCodes }
    });
    return this.getRole(user.tenantId, id);
  }

  async assignUserRoles(user: AuthenticatedUser, dto: AssignUserRolesDto) {
    const target = await this.prisma.user.findFirst({ where: { id: dto.userId, tenantId: user.tenantId } });
    if (!target) {
      throw new NotFoundException("Usuario no encontrado.");
    }
    const roles = await this.prisma.role.findMany({
      where: { id: { in: dto.roleIds }, tenantId: user.tenantId, status: "ACTIVE" }
    });
    if (roles.length !== dto.roleIds.length) {
      throw new BadRequestException("Uno o mas roles no pertenecen al tenant.");
    }
    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({ where: { userId: dto.userId } }),
      this.prisma.userRole.createMany({
        data: dto.roleIds.map((roleId) => ({ userId: dto.userId, roleId })),
        skipDuplicates: true
      })
    ]);
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "USER_ROLES_ASSIGNED",
      entityType: "User",
      entityId: dto.userId,
      after: { roleIds: dto.roleIds }
    });
    return { ok: true };
  }

  private async getRole(tenantId: string, id: string) {
    const role = await this.prisma.role.findFirst({
      where: { id, tenantId },
      include: { permissions: { include: { permission: true } } }
    });
    if (!role) {
      throw new NotFoundException("Rol no encontrado.");
    }
    return role;
  }
}
