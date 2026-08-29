import { Body, Controller, Get, Param, Patch, Post, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedRequest } from "../../shared/current-user";
import { RequirePermissions } from "../../shared/permissions.decorator";
import { RolesService } from "./roles.service";
import { AssignPermissionsDto, AssignUserRolesDto, RoleDto } from "./roles.dto";

@ApiBearerAuth()
@ApiTags("roles")
@Controller()
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @RequirePermissions("role.view")
  @Get("permissions")
  permissions(@Req() request: AuthenticatedRequest) {
    return this.roles.permissions(request.user!);
  }

  @RequirePermissions("role.view")
  @Get("roles")
  list(@Req() request: AuthenticatedRequest) {
    return this.roles.roles(request.user!);
  }

  @RequirePermissions("role.create")
  @Post("roles")
  create(@Req() request: AuthenticatedRequest, @Body() dto: RoleDto) {
    return this.roles.create(request.user!, dto);
  }

  @RequirePermissions("role.update")
  @Patch("roles/:id")
  update(@Req() request: AuthenticatedRequest, @Param("id") id: string, @Body() dto: RoleDto) {
    return this.roles.update(request.user!, id, dto);
  }

  @RequirePermissions("role.update")
  @Patch("roles/:id/disable")
  disable(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.roles.disable(request.user!, id);
  }

  @RequirePermissions("role.assign")
  @Post("roles/:id/permissions")
  assignPermissions(@Req() request: AuthenticatedRequest, @Param("id") id: string, @Body() dto: AssignPermissionsDto) {
    return this.roles.assignPermissions(request.user!, id, dto);
  }

  @RequirePermissions("role.assign")
  @Post("users/roles")
  assignUserRoles(@Req() request: AuthenticatedRequest, @Body() dto: AssignUserRolesDto) {
    return this.roles.assignUserRoles(request.user!, dto);
  }
}
