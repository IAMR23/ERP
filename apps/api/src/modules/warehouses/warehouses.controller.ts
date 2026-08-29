import { Body, Controller, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedRequest } from "../../shared/current-user";
import { RequirePermissions } from "../../shared/permissions.decorator";
import { WarehouseDto } from "./warehouses.dto";
import { WarehousesService } from "./warehouses.service";

@ApiBearerAuth()
@ApiTags("warehouses")
@Controller("warehouses")
export class WarehousesController {
  constructor(private readonly warehouses: WarehousesService) {}

  @RequirePermissions("warehouse.read")
  @Get()
  list(@Req() request: AuthenticatedRequest, @Query() query: { companyId?: string; branchId?: string; search?: string; page?: number; pageSize?: number }) {
    return this.warehouses.list(request.user!, query);
  }

  @RequirePermissions("warehouse.read")
  @Get(":id")
  get(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.warehouses.get(request.user!, id);
  }

  @RequirePermissions("warehouse.create")
  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: WarehouseDto) {
    return this.warehouses.create(request.user!, dto);
  }

  @RequirePermissions("warehouse.update")
  @Patch(":id")
  update(@Req() request: AuthenticatedRequest, @Param("id") id: string, @Body() dto: WarehouseDto) {
    return this.warehouses.update(request.user!, id, dto);
  }

  @RequirePermissions("warehouse.disable")
  @Patch(":id/disable")
  disable(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.warehouses.disable(request.user!, id);
  }
}
