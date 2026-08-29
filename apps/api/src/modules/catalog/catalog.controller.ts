import { Body, Controller, Get, Param, Patch, Post, Query, Req, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiTags } from "@nestjs/swagger";
import type { CatalogType } from "@prisma/client";
import type { AuthenticatedRequest } from "../../shared/current-user";
import { RequirePermissions } from "../../shared/permissions.decorator";
import { CatalogService } from "./catalog.service";
import { CatalogItemDto, CategoryDto, ImageMetaDto, SubcategoryDto, TaxRateDto } from "./catalog.dto";

@ApiBearerAuth()
@ApiTags("catalog")
@Controller("catalog")
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @RequirePermissions("catalog.view")
  @Get("tax-rates")
  taxRates(@Req() request: AuthenticatedRequest) {
    return this.catalog.taxRates(request.user!);
  }

  @RequirePermissions("catalog.create")
  @Post("tax-rates")
  createTaxRate(@Req() request: AuthenticatedRequest, @Body() dto: TaxRateDto) {
    return this.catalog.createTaxRate(request.user!, dto);
  }

  @RequirePermissions("catalog.view")
  @Get("categories")
  categories(@Req() request: AuthenticatedRequest, @Query() query: { type?: CatalogType; search?: string }) {
    return this.catalog.categories(request.user!, query);
  }

  @RequirePermissions("catalog.create")
  @Post("categories")
  createCategory(@Req() request: AuthenticatedRequest, @Body() dto: CategoryDto) {
    return this.catalog.createCategory(request.user!, dto);
  }

  @RequirePermissions("catalog.update")
  @Patch("categories/:id")
  updateCategory(@Req() request: AuthenticatedRequest, @Param("id") id: string, @Body() dto: CategoryDto) {
    return this.catalog.updateCategory(request.user!, id, dto);
  }

  @RequirePermissions("catalog.disable")
  @Patch("categories/:id/disable")
  disableCategory(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.catalog.disableCategory(request.user!, id);
  }

  @RequirePermissions("catalog.view")
  @Get("subcategories")
  subcategories(@Req() request: AuthenticatedRequest, @Query() query: { categoryId?: string; search?: string }) {
    return this.catalog.subcategories(request.user!, query);
  }

  @RequirePermissions("catalog.create")
  @Post("subcategories")
  createSubcategory(@Req() request: AuthenticatedRequest, @Body() dto: SubcategoryDto) {
    return this.catalog.createSubcategory(request.user!, dto);
  }

  @RequirePermissions("catalog.update")
  @Patch("subcategories/:id")
  updateSubcategory(@Req() request: AuthenticatedRequest, @Param("id") id: string, @Body() dto: SubcategoryDto) {
    return this.catalog.updateSubcategory(request.user!, id, dto);
  }

  @RequirePermissions("catalog.disable")
  @Patch("subcategories/:id/disable")
  disableSubcategory(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.catalog.disableSubcategory(request.user!, id);
  }

  @RequirePermissions("catalog.view")
  @Get("items")
  items(
    @Req() request: AuthenticatedRequest,
    @Query()
    query: {
      type?: CatalogType;
      branchId?: string;
      categoryId?: string;
      subcategoryId?: string;
      status?: "ACTIVE" | "INACTIVE";
      search?: string;
      page?: number;
      pageSize?: number;
    }
  ) {
    return this.catalog.items(request.user!, query);
  }

  @RequirePermissions("catalog.view")
  @Get("items/:id")
  item(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.catalog.item(request.user!, id);
  }

  @RequirePermissions("catalog.create")
  @Post("items")
  createItem(@Req() request: AuthenticatedRequest, @Body() dto: CatalogItemDto) {
    return this.catalog.createItem(request.user!, dto);
  }

  @RequirePermissions("catalog.update")
  @Patch("items/:id")
  updateItem(@Req() request: AuthenticatedRequest, @Param("id") id: string, @Body() dto: CatalogItemDto) {
    return this.catalog.updateItem(request.user!, id, dto);
  }

  @RequirePermissions("catalog.disable")
  @Patch("items/:id/disable")
  disableItem(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return this.catalog.disableItem(request.user!, id);
  }

  @RequirePermissions("catalog.update")
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("file"))
  @Post("items/:id/images")
  uploadImage(
    @Req() request: AuthenticatedRequest,
    @Param("id") id: string,
    @UploadedFile() file: { buffer: Buffer; originalname: string },
    @Body() meta: ImageMetaDto
  ) {
    return this.catalog.uploadImage(request.user!, id, file, meta);
  }

  @RequirePermissions("catalog.update")
  @Patch("items/:itemId/images/:imageId/primary")
  setPrimary(@Req() request: AuthenticatedRequest, @Param("itemId") itemId: string, @Param("imageId") imageId: string) {
    return this.catalog.setPrimaryImage(request.user!, itemId, imageId);
  }

  @RequirePermissions("catalog.update")
  @Patch("items/:itemId/images/:imageId/disable")
  disableImage(@Req() request: AuthenticatedRequest, @Param("itemId") itemId: string, @Param("imageId") imageId: string) {
    return this.catalog.disableImage(request.user!, itemId, imageId);
  }

  @RequirePermissions("catalog.view")
  @Get("items/:itemId/images/:imageId/url")
  imageUrl(@Req() request: AuthenticatedRequest, @Param("itemId") itemId: string, @Param("imageId") imageId: string) {
    return this.catalog.imageUrl(request.user!, itemId, imageId);
  }
}
