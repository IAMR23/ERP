import { Body, Controller, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { PersonCategory } from "@prisma/client";
import type { AuthenticatedRequest } from "../../shared/current-user";
import { RequirePermissions } from "../../shared/permissions.decorator";
import { PersonDto } from "./people.dto";
import { PeopleService } from "./people.service";

@ApiBearerAuth()
@ApiTags("people")
@Controller("people")
export class PeopleController {
  constructor(private readonly people: PeopleService) {}

  @RequirePermissions("person.read")
  @Get()
  list(@Req() request: AuthenticatedRequest, @Query() query: { companyId?: string; category?: PersonCategory; status?: "ACTIVE" | "INACTIVE"; search?: string; page?: number; pageSize?: number }) {
    return this.people.list(request.user!, query);
  }

  @RequirePermissions("person.read")
  @Get(":id")
  get(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.people.get(request.user!, id);
  }

  @RequirePermissions("person.create")
  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: PersonDto) {
    return this.people.create(request.user!, dto);
  }

  @RequirePermissions("person.update")
  @Patch(":id")
  update(@Req() request: AuthenticatedRequest, @Param("id") id: string, @Body() dto: PersonDto) {
    return this.people.update(request.user!, id, dto);
  }

  @RequirePermissions("person.disable")
  @Patch(":id/disable")
  disable(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.people.disable(request.user!, id);
  }
}
