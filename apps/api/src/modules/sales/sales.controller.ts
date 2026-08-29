import { Body, Controller, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedRequest } from "../../shared/current-user";
import { RequirePermissions } from "../../shared/permissions.decorator";
import { CreateSaleDto } from "./sales.dto";
import { SalesService } from "./sales.service";

@ApiBearerAuth()
@ApiTags("sales")
@Controller("sales")
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  @RequirePermissions("sale.read")
  @Get()
  list(@Req() request: AuthenticatedRequest, @Query() query: { warehouseId?: string; customerId?: string; page?: number; pageSize?: number }) {
    return this.sales.list(request.user!, query);
  }

  @RequirePermissions("sale.read")
  @Get(":id")
  get(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.sales.get(request.user!, id);
  }

  @RequirePermissions("sale.create")
  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateSaleDto) {
    return this.sales.create(request.user!, dto);
  }

  @RequirePermissions("sale.create")
  @Patch(":id/confirm-delivery")
  confirmDelivery(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.sales.confirmDelivery(request.user!, id);
  }

  @RequirePermissions("sale.create")
  @Patch(":id/void")
  void(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.sales.void(request.user!, id);
  }
}
