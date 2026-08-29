import { Injectable } from "@nestjs/common";
import type { AuthenticatedUser } from "../../shared/current-user";
import { PrismaService } from "../../shared/prisma.service";

@Injectable()
export class PaymentMethodsService {
  constructor(private readonly prisma: PrismaService) {}

  list(user: AuthenticatedUser) {
    return this.prisma.paymentMethod.findMany({
      where: { tenantId: user.tenantId, status: "ACTIVE" },
      orderBy: [{ code: "asc" }, { name: "asc" }]
    });
  }
}
