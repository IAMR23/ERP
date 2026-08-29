import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import bcrypt from "bcryptjs";
import type { Request } from "express";
import { PrismaService } from "../../shared/prisma.service";
import { AuditService } from "../../shared/audit.service";
import type { AuthenticatedUser } from "../../shared/current-user";
import type { LoginDto } from "./auth.dto";

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly jwt: JwtService
  ) {}

  async login(dto: LoginDto, request: Request): Promise<TokenPair & { user: AuthenticatedUser }> {
    const user = await this.prisma.user.findFirst({
      where: { email: dto.email, status: "ACTIVE" },
      include: {
        roles: {
          include: { role: { include: { permissions: { include: { permission: true } } } } }
        }
      }
    });

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      await this.audit.record({
        action: "LOGIN_FAILED",
        entityType: "User",
        entityId: dto.email,
        ipAddress: request.ip,
        userAgent: request.headers["user-agent"]
      });
      throw new UnauthorizedException("Credenciales invalidas.");
    }

    const permissions = user.roles.flatMap((row) =>
      row.role.status === "ACTIVE" ? row.role.permissions.map((permission) => permission.permission.code) : []
    );
    const tokens = await this.issueTokens(user.id, user.tenantId);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: await bcrypt.hash(tokens.refreshToken, 12) }
    });
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "LOGIN_SUCCESS",
      entityType: "User",
      entityId: user.id,
      ipAddress: request.ip,
      userAgent: request.headers["user-agent"]
    });

    return {
      ...tokens,
      user: { id: user.id, tenantId: user.tenantId, email: user.email, name: user.name, permissions }
    };
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const payload = await this.jwt.verifyAsync<{ sub: string; tenantId: string }>(refreshToken, {
      secret: process.env.JWT_REFRESH_SECRET
    });
    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, tenantId: payload.tenantId, status: "ACTIVE" }
    });
    if (!user?.refreshTokenHash || !(await bcrypt.compare(refreshToken, user.refreshTokenHash))) {
      throw new UnauthorizedException("Refresh token invalido.");
    }
    const tokens = await this.issueTokens(user.id, user.tenantId);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: await bcrypt.hash(tokens.refreshToken, 12) }
    });
    return tokens;
  }

  async logout(userId: string): Promise<{ ok: true }> {
    await this.prisma.user.update({ where: { id: userId }, data: { refreshTokenHash: null } });
    return { ok: true };
  }

  private async issueTokens(userId: string, tenantId: string): Promise<TokenPair> {
    const accessToken = await this.jwt.signAsync(
      { sub: userId, tenantId },
      { secret: process.env.JWT_ACCESS_SECRET, expiresIn: (process.env.ACCESS_TOKEN_TTL ?? "15m") as any }
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: userId, tenantId },
      {
        secret: process.env.JWT_REFRESH_SECRET,
        expiresIn: `${process.env.REFRESH_TOKEN_TTL_DAYS ?? "7"}d` as any
      }
    );
    return { accessToken, refreshToken };
  }
}
