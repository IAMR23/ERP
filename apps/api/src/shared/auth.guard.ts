import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { IS_PUBLIC_KEY } from "./public.decorator";
import { PrismaService } from "./prisma.service";
import type { AuthenticatedRequest } from "./current-user";

interface AccessPayload {
  sub: string;
  tenantId: string;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
    if (!token) {
      throw new UnauthorizedException("Token requerido.");
    }

    try {
      const payload = await this.jwt.verifyAsync<AccessPayload>(token, {
        secret: process.env.JWT_ACCESS_SECRET
      });
      const user = await this.prisma.user.findFirst({
        where: { id: payload.sub, tenantId: payload.tenantId, status: "ACTIVE" },
        include: {
          roles: {
            include: {
              role: {
                include: {
                  permissions: { include: { permission: true } }
                }
              }
            }
          }
        }
      });
      if (!user) {
        throw new UnauthorizedException("Usuario no autorizado.");
      }
      request.user = {
        id: user.id,
        tenantId: user.tenantId,
        email: user.email,
        name: user.name,
        permissions: user.roles.flatMap((row) =>
          row.role.status === "ACTIVE"
            ? row.role.permissions.map((permissionRow) => permissionRow.permission.code)
            : []
        )
      };
      return true;
    } catch {
      throw new UnauthorizedException("Token invalido o expirado.");
    }
  }
}
