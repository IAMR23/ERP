import bcrypt from "bcryptjs";
import { describe, expect, it, vi } from "vitest";
import { UnauthorizedException } from "@nestjs/common";
import { AuthService } from "./auth.service";

function makeService(user: any) {
  const prisma = {
    user: {
      findFirst: vi.fn().mockResolvedValue(user),
      update: vi.fn().mockResolvedValue(user)
    }
  } as any;
  const audit = { record: vi.fn().mockResolvedValue(undefined) } as any;
  const jwt = {
    signAsync: vi.fn().mockResolvedValueOnce("access-token").mockResolvedValueOnce("refresh-token"),
    verifyAsync: vi.fn().mockResolvedValue({ sub: user?.id ?? "u1", tenantId: user?.tenantId ?? "t1" })
  } as any;
  return { service: new AuthService(prisma, audit, jwt), prisma, audit, jwt };
}

describe("AuthService", () => {
  it("permite login correcto y rota refresh token", async () => {
    const passwordHash = await bcrypt.hash("ChangeMe123!", 4);
    const { service, prisma, audit } = makeService({
      id: "u1",
      tenantId: "t1",
      email: "admin@example.com",
      name: "Admin",
      passwordHash,
      roles: [{ role: { status: "ACTIVE", permissions: [{ permission: { code: "company.view" } }] } }]
    });
    const result = await service.login(
      { email: "admin@example.com", password: "ChangeMe123!" },
      { ip: "127.0.0.1", headers: {} } as any
    );
    expect(result.accessToken).toBe("access-token");
    expect(result.user.tenantId).toBe("t1");
    expect(prisma.user.update).toHaveBeenCalled();
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: "LOGIN_SUCCESS" }));
  });

  it("rechaza login incorrecto y audita sin password", async () => {
    const { service, audit } = makeService(null);
    await expect(
      service.login({ email: "bad@example.com", password: "Wrong123!" }, { ip: "127.0.0.1", headers: {} } as any)
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(audit.record).toHaveBeenCalledWith(expect.not.objectContaining({ password: expect.anything() }));
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: "LOGIN_FAILED" }));
  });

  it("refresca token solo si coincide el hash almacenado", async () => {
    const refreshTokenHash = await bcrypt.hash("refresh-token", 4);
    const { service } = makeService({
      id: "u1",
      tenantId: "t1",
      refreshTokenHash
    });
    const result = await service.refresh("refresh-token");
    expect(result.accessToken).toBe("access-token");
  });
});
