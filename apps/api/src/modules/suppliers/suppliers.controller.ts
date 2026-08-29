import { Body, Controller, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedRequest } from "../../shared/current-user";
import { RequirePermissions } from "../../shared/permissions.decorator";
import { SupplierDto } from "./suppliers.dto";
import { SuppliersService } from "./suppliers.service";

@ApiBearerAuth()
@ApiTags("suppliers")
@Controller("suppliers")
export class SuppliersController {
  constructor(private readonly suppliers: SuppliersService) {}

  @RequirePermissions("supplier.read")
  @Get()
  list(@Req() request: AuthenticatedRequest, @Query() query: { companyId?: string; search?: string; page?: number; pageSize?: number }) {
    return this.suppliers.list(request.user!, query);
  }

  @RequirePermissions("supplier.read")
  @Get(":id")
  get(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.suppliers.get(request.user!, id);
  }

  @RequirePermissions("supplier.create")
  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: SupplierDto) {
    return this.suppliers.create(request.user!, dto);
  }

  @RequirePermissions("supplier.update")
  @Patch(":id")
  update(@Req() request: AuthenticatedRequest, @Param("id") id: string, @Body() dto: SupplierDto) {
    return this.suppliers.update(request.user!, id, dto);
  }

  @RequirePermissions("supplier.disable")
  @Patch(":id/disable")
  disable(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.suppliers.disable(request.user!, id);
  }
}
