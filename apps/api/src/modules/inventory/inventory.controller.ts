import { Body, Controller, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedRequest } from "../../shared/current-user";
import { RequirePermissions } from "../../shared/permissions.decorator";
import {
  CreateStockAdjustmentDto,
  CreateStockCountDto,
  CreateStockEntryDto,
  CreateStockTransferDto
} from "./inventory.dto";
import { InventoryService } from "./inventory.service";

@ApiBearerAuth()
@ApiTags("inventory")
@Controller("inventory")
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @RequirePermissions("inventory.read")
  @Get("balances")
  balances(@Req() request: AuthenticatedRequest, @Query() query: { companyId?: string; branchId?: string; warehouseId?: string; productId?: string; page?: number; pageSize?: number }) {
    return this.inventory.balances(request.user!, query);
  }

  @RequirePermissions("inventory.read")
  @Get("sale-products")
  saleProducts(@Req() request: AuthenticatedRequest, @Query() query: { warehouseId?: string; search?: string; page?: number; pageSize?: number }) {
    return this.inventory.saleProducts(request.user!, query);
  }

  @RequirePermissions("inventory.kardex.read")
  @Get("kardex")
  kardex(@Req() request: AuthenticatedRequest, @Query() query: { warehouseId?: string; productId?: string; type?: string; from?: string; to?: string; page?: number; pageSize?: number }) {
    return this.inventory.kardex(request.user!, query);
  }

  @RequirePermissions("stock_entry.read")
  @Get("entries")
  entries(@Req() request: AuthenticatedRequest, @Query() query: { warehouseId?: string; status?: string; page?: number; pageSize?: number }) {
    return this.inventory.entries(request.user!, query);
  }

  @RequirePermissions("stock_entry.create")
  @Post("entries")
  createEntry(@Req() request: AuthenticatedRequest, @Body() dto: CreateStockEntryDto) {
    return this.inventory.createEntry(request.user!, dto);
  }

  @RequirePermissions("stock_entry.confirm")
  @Patch("entries/:id/confirm")
  confirmEntry(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.inventory.confirmEntry(request.user!, id);
  }

  @RequirePermissions("stock_transfer.read")
  @Get("transfers")
  transfers(@Req() request: AuthenticatedRequest, @Query() query: { status?: string; warehouseId?: string; page?: number; pageSize?: number }) {
    return this.inventory.transfers(request.user!, query);
  }

  @RequirePermissions("stock_transfer.create")
  @Post("transfers")
  createTransfer(@Req() request: AuthenticatedRequest, @Body() dto: CreateStockTransferDto) {
    return this.inventory.createTransfer(request.user!, dto);
  }

  @RequirePermissions("stock_transfer.request")
  @Patch("transfers/:id/request")
  requestTransfer(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.inventory.requestTransfer(request.user!, id);
  }

  @RequirePermissions("stock_transfer.approve")
  @Patch("transfers/:id/approve")
  approveTransfer(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.inventory.approveTransfer(request.user!, id);
  }

  @RequirePermissions("stock_transfer.dispatch")
  @Patch("transfers/:id/dispatch")
  dispatchTransfer(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.inventory.dispatchTransfer(request.user!, id);
  }

  @RequirePermissions("stock_transfer.receive")
  @Patch("transfers/:id/receive")
  receiveTransfer(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.inventory.receiveTransfer(request.user!, id);
  }

  @RequirePermissions("stock_transfer.approve")
  @Patch("transfers/:id/cancel")
  cancelTransfer(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.inventory.cancelTransfer(request.user!, id);
  }

  @RequirePermissions("stock_adjustment.read")
  @Get("adjustments")
  adjustments(@Req() request: AuthenticatedRequest, @Query() query: { warehouseId?: string; status?: string; page?: number; pageSize?: number }) {
    return this.inventory.adjustments(request.user!, query);
  }

  @RequirePermissions("stock_adjustment.create")
  @Post("adjustments")
  createAdjustment(@Req() request: AuthenticatedRequest, @Body() dto: CreateStockAdjustmentDto) {
    return this.inventory.createAdjustment(request.user!, dto);
  }

  @RequirePermissions("stock_adjustment.approve")
  @Patch("adjustments/:id/confirm")
  confirmAdjustment(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.inventory.confirmAdjustment(request.user!, id);
  }

  @RequirePermissions("stock_count.read")
  @Get("counts")
  counts(@Req() request: AuthenticatedRequest, @Query() query: { warehouseId?: string; status?: string; page?: number; pageSize?: number }) {
    return this.inventory.counts(request.user!, query);
  }

  @RequirePermissions("stock_count.create")
  @Post("counts")
  createCount(@Req() request: AuthenticatedRequest, @Body() dto: CreateStockCountDto) {
    return this.inventory.createCount(request.user!, dto);
  }

  @RequirePermissions("stock_count.approve")
  @Patch("counts/:id/approve")
  approveCount(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.inventory.approveCount(request.user!, id);
  }
}
