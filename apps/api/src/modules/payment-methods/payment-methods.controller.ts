import { Controller, Get, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedRequest } from "../../shared/current-user";
import { RequirePermissions } from "../../shared/permissions.decorator";
import { PaymentMethodsService } from "./payment-methods.service";

@ApiBearerAuth()
@ApiTags("payment-methods")
@Controller("payment-methods")
export class PaymentMethodsController {
  constructor(private readonly paymentMethods: PaymentMethodsService) {}

  @RequirePermissions("sale.read")
  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.paymentMethods.list(request.user!);
  }
}
