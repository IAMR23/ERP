import { Body, Controller, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedRequest } from "../../shared/current-user";
import { RequirePermissions } from "../../shared/permissions.decorator";
import { BranchesService } from "./branches.service";
import { BranchDto } from "./branches.dto";

@ApiBearerAuth()
@ApiTags("branches")
@Controller("branches")
export class BranchesController {
  constructor(private readonly branches: BranchesService) {}

  @RequirePermissions("branch.view")
  @Get()
  list(
    @Req() request: AuthenticatedRequest,
    @Query() query: { companyId?: string; search?: string; page?: number; pageSize?: number }
  ) {
    return this.branches.list(request.user!, query);
  }

  @RequirePermissions("branch.view")
  @Get(":id")
  get(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.branches.get(request.user!, id);
  }

  @RequirePermissions("branch.create")
  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: BranchDto) {
    return this.branches.create(request.user!, dto);
  }

  @RequirePermissions("branch.update")
  @Patch(":id")
  update(@Req() request: AuthenticatedRequest, @Param("id") id: string, @Body() dto: BranchDto) {
    return this.branches.update(request.user!, id, dto);
  }

  @RequirePermissions("branch.disable")
  @Patch(":id/disable")
  disable(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.branches.disable(request.user!, id);
  }
}
