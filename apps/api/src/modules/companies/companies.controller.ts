import { Body, Controller, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedRequest } from "../../shared/current-user";
import { RequirePermissions } from "../../shared/permissions.decorator";
import { CompaniesService } from "./companies.service";
import { CompanyDto } from "./companies.dto";

@ApiBearerAuth()
@ApiTags("companies")
@Controller("companies")
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @RequirePermissions("company.view")
  @Get()
  list(@Req() request: AuthenticatedRequest, @Query() query: { search?: string; page?: number; pageSize?: number }) {
    return this.companies.list(request.user!, query);
  }

  @RequirePermissions("company.view")
  @Get(":id")
  get(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.companies.get(request.user!, id);
  }

  @RequirePermissions("company.create")
  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: CompanyDto) {
    return this.companies.create(request.user!, dto);
  }

  @RequirePermissions("company.update")
  @Patch(":id")
  update(@Req() request: AuthenticatedRequest, @Param("id") id: string, @Body() dto: CompanyDto) {
    return this.companies.update(request.user!, id, dto);
  }

  @RequirePermissions("company.disable")
  @Patch(":id/disable")
  disable(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.companies.disable(request.user!, id);
  }
}
