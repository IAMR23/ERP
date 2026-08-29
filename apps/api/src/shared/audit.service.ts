import { Injectable } from "@nestjs/common";
import type { AuditAction, Prisma } from "@prisma/client";
import { PrismaService } from "./prisma.service";

interface AuditInput {
  tenantId?: string;
  userId?: string;
  action: AuditAction;
  entityType: string;
  entityId?: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: AuditInput): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        tenantId: input.tenantId,
        userId: input.userId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        before: input.before,
        after: input.after,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent
      }
    });
  }
}
