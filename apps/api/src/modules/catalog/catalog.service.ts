import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { CatalogType } from "@prisma/client";
import type { AuthenticatedUser } from "../../shared/current-user";
import { AuditService } from "../../shared/audit.service";
import { getPagination, pageResponse } from "../../shared/pagination";
import { PrismaService } from "../../shared/prisma.service";
import { StorageService } from "./storage.service";
import type { CatalogItemDto, CategoryDto, ImageMetaDto, SubcategoryDto, TaxRateDto } from "./catalog.dto";

interface UploadedImageFile {
  buffer: Buffer;
  originalname: string;
}

function assertPositiveMoney(value: string | number): string {
  const normalized = typeof value === "number" ? value.toFixed(2) : value;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized) || Number(normalized) < 0) {
    throw new BadRequestException("El valor monetario debe ser positivo y tener maximo dos decimales.");
  }
  return Number(normalized).toFixed(2);
}

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly storage: StorageService
  ) {}

  async taxRates(user: AuthenticatedUser) {
    return this.prisma.taxRate.findMany({
      where: { tenantId: user.tenantId, status: "ACTIVE" },
      orderBy: [{ ratePercent: "desc" }, { name: "asc" }]
    });
  }

  async createTaxRate(user: AuthenticatedUser, dto: TaxRateDto) {
    const ratePercent = assertPositiveMoney(dto.ratePercent);
    return this.prisma.taxRate.create({ data: { tenantId: user.tenantId, code: dto.code, name: dto.name, ratePercent } });
  }

  async categories(user: AuthenticatedUser, query: { type?: CatalogType; search?: string }) {
    return this.prisma.category.findMany({
      where: {
        tenantId: user.tenantId,
        ...(query.type ? { type: query.type } : {}),
        ...(query.search ? { name: { contains: query.search, mode: "insensitive" } } : {})
      },
      orderBy: { name: "asc" }
    });
  }

  async createCategory(user: AuthenticatedUser, dto: CategoryDto) {
    const category = await this.prisma.category.create({ data: { ...dto, tenantId: user.tenantId } });
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "CATEGORY_CREATED",
      entityType: "Category",
      entityId: category.id,
      after: category
    });
    return category;
  }

  async updateCategory(user: AuthenticatedUser, id: string, dto: CategoryDto) {
    const before = await this.getCategory(user.tenantId, id);
    const category = await this.prisma.category.update({ where: { id }, data: dto });
    await this.audit.record({
      tenantId: user.tenantId,
      userId: user.id,
      action: "CATEGORY_UPDATED",
      entityType: "Category",
      entityId: id,
      before,
      after: category
    });
    return category;
  }

  async disableCategory(user: AuthenticatedUser, id: string) {
    const before = await this.getCategory(user.tenantId, id);
    const category = await this.prisma.category.update({ where: { id }, data: { status: "INACTIVE" } });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "CATEGORY_DISABLED", entityType: "Category", entityId: id, before, after: category });
    return category;
  }

  async subcategories(user: AuthenticatedUser, query: { categoryId?: string; search?: string }) {
    return this.prisma.subcategory.findMany({
      where: {
        tenantId: user.tenantId,
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
        ...(query.search ? { name: { contains: query.search, mode: "insensitive" } } : {})
      },
      include: { category: true },
      orderBy: { name: "asc" }
    });
  }

  async createSubcategory(user: AuthenticatedUser, dto: SubcategoryDto) {
    await this.getCategory(user.tenantId, dto.categoryId);
    const subcategory = await this.prisma.subcategory.create({ data: { ...dto, tenantId: user.tenantId } });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "SUBCATEGORY_CREATED", entityType: "Subcategory", entityId: subcategory.id, after: subcategory });
    return subcategory;
  }

  async updateSubcategory(user: AuthenticatedUser, id: string, dto: SubcategoryDto) {
    const before = await this.getSubcategory(user.tenantId, id);
    await this.getCategory(user.tenantId, dto.categoryId);
    const subcategory = await this.prisma.subcategory.update({ where: { id }, data: dto });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "SUBCATEGORY_UPDATED", entityType: "Subcategory", entityId: id, before, after: subcategory });
    return subcategory;
  }

  async disableSubcategory(user: AuthenticatedUser, id: string) {
    const before = await this.getSubcategory(user.tenantId, id);
    const subcategory = await this.prisma.subcategory.update({ where: { id }, data: { status: "INACTIVE" } });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "SUBCATEGORY_DISABLED", entityType: "Subcategory", entityId: id, before, after: subcategory });
    return subcategory;
  }

  async items(
    user: AuthenticatedUser,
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
    const { skip, take, page, pageSize } = getPagination(query);
    const where = {
      tenantId: user.tenantId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.branchId ? { branchId: query.branchId } : {}),
      ...(query.subcategoryId ? { subcategoryId: query.subcategoryId } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: "insensitive" as const } },
              { internalCode: { contains: query.search, mode: "insensitive" as const } },
              { barcode: { contains: query.search, mode: "insensitive" as const } }
            ]
          }
        : {}),
      ...(query.type || query.categoryId
        ? {
            subcategory: {
              category: {
                ...(query.type ? { type: query.type } : {}),
                ...(query.categoryId ? { id: query.categoryId } : {})
              }
            }
          }
        : {})
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.catalogItem.findMany({
        where,
        include: { branch: { include: { company: true } }, subcategory: { include: { category: true } }, taxRate: true, images: { where: { status: "ACTIVE" }, orderBy: { position: "asc" } } },
        orderBy: { createdAt: "desc" },
        skip,
        take
      }),
      this.prisma.catalogItem.count({ where })
    ]);
    return pageResponse(data, total, page, pageSize);
  }

  async item(user: AuthenticatedUser, id: string) {
    const item = await this.prisma.catalogItem.findFirst({
      where: { id, tenantId: user.tenantId },
      include: { branch: { include: { company: true } }, subcategory: { include: { category: true } }, taxRate: true, images: { where: { status: "ACTIVE" }, orderBy: { position: "asc" } } }
    });
    if (!item) {
      throw new NotFoundException("Item no encontrado.");
    }
    return item;
  }

  async createItem(user: AuthenticatedUser, dto: CatalogItemDto) {
    await this.getSubcategory(user.tenantId, dto.subcategoryId);
    await this.getBranch(user.tenantId, dto.branchId);
    if (dto.taxRateId) {
      await this.getTaxRate(user.tenantId, dto.taxRateId);
    }
    await this.ensureInternalCode(user.tenantId, dto.internalCode);
    const unitPrice = assertPositiveMoney(dto.unitPrice);
    const pvp = assertPositiveMoney(dto.pvp);
    const finalPrice = assertPositiveMoney(dto.finalPrice);
    const item = await this.prisma.catalogItem.create({
      data: {
        tenantId: user.tenantId,
        branchId: dto.branchId,
        subcategoryId: dto.subcategoryId,
        name: dto.name,
        description: dto.description,
        internalCode: dto.internalCode,
        barcode: dto.barcode,
        model: dto.model,
        unitPrice,
        pvp,
        finalPrice,
        salePrice: assertPositiveMoney(dto.salePrice ?? finalPrice),
        cost: assertPositiveMoney(dto.cost ?? unitPrice),
        taxRateId: dto.taxRateId,
        status: dto.status
      }
    });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "ITEM_CREATED", entityType: "CatalogItem", entityId: item.id, after: item });
    return this.item(user, item.id);
  }

  async updateItem(user: AuthenticatedUser, id: string, dto: CatalogItemDto) {
    const before = await this.item(user, id);
    await this.getSubcategory(user.tenantId, dto.subcategoryId);
    await this.getBranch(user.tenantId, dto.branchId);
    if (dto.taxRateId) {
      await this.getTaxRate(user.tenantId, dto.taxRateId);
    }
    if (before.internalCode !== dto.internalCode) {
      await this.ensureInternalCode(user.tenantId, dto.internalCode);
    }
    const unitPrice = assertPositiveMoney(dto.unitPrice);
    const pvp = assertPositiveMoney(dto.pvp);
    const finalPrice = assertPositiveMoney(dto.finalPrice);
    const item = await this.prisma.catalogItem.update({
      where: { id },
      data: {
        branchId: dto.branchId,
        subcategoryId: dto.subcategoryId,
        name: dto.name,
        description: dto.description,
        internalCode: dto.internalCode,
        barcode: dto.barcode,
        model: dto.model,
        unitPrice,
        pvp,
        finalPrice,
        salePrice: assertPositiveMoney(dto.salePrice ?? finalPrice),
        cost: assertPositiveMoney(dto.cost ?? unitPrice),
        taxRateId: dto.taxRateId,
        status: dto.status
      }
    });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "ITEM_UPDATED", entityType: "CatalogItem", entityId: id, before, after: item });
    return this.item(user, id);
  }

  async disableItem(user: AuthenticatedUser, id: string) {
    const before = await this.item(user, id);
    const item = await this.prisma.catalogItem.update({ where: { id }, data: { status: "INACTIVE" } });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "ITEM_DISABLED", entityType: "CatalogItem", entityId: id, before, after: item });
    return item;
  }

  async uploadImage(user: AuthenticatedUser, id: string, file: UploadedImageFile, meta: ImageMetaDto) {
    const item = await this.item(user, id);
    if (item.subcategory.category.type !== CatalogType.PRODUCT) {
      throw new BadRequestException("Solo los productos pueden tener imagenes.");
    }
    if (!file?.buffer?.length) {
      throw new BadRequestException("Archivo requerido.");
    }
    const usedBytes = await this.prisma.catalogItemImage.aggregate({
      where: { tenantId: user.tenantId, status: "ACTIVE" },
      _sum: { sizeBytes: true }
    });
    const storageQuota = await this.prisma.tenant.findUnique({ where: { id: user.tenantId } });
    const nextSize = Number(usedBytes._sum.sizeBytes ?? 0) + file.buffer.byteLength;
    if (storageQuota && nextSize > Number(storageQuota.storageQuotaBytes)) {
      throw new BadRequestException("Cuota de almacenamiento del tenant excedida.");
    }
    const stored = await this.storage.validateAndPutImage({
      tenantId: user.tenantId,
      catalogItemId: id,
      originalName: file.originalname,
      buffer: file.buffer
    });
    const image = await this.prisma.$transaction(async (tx) => {
      if (meta.isPrimary) {
        await tx.catalogItemImage.updateMany({
          where: { tenantId: user.tenantId, catalogItemId: id },
          data: { isPrimary: false }
        });
      }
      return tx.catalogItemImage.create({
        data: {
          tenantId: user.tenantId,
          catalogItemId: id,
          objectKey: stored.objectKey,
          originalFileName: stored.originalFileName,
          mimeType: stored.mimeType,
          sizeBytes: stored.sizeBytes,
          width: stored.width,
          height: stored.height,
          position: meta.position,
          isPrimary: Boolean(meta.isPrimary),
          createdBy: user.id
        }
      });
    });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "IMAGE_CREATED", entityType: "CatalogItemImage", entityId: image.id, after: image });
    return image;
  }

  async setPrimaryImage(user: AuthenticatedUser, itemId: string, imageId: string) {
    await this.item(user, itemId);
    const image = await this.getImage(user.tenantId, itemId, imageId);
    await this.prisma.$transaction([
      this.prisma.catalogItemImage.updateMany({ where: { tenantId: user.tenantId, catalogItemId: itemId }, data: { isPrimary: false } }),
      this.prisma.catalogItemImage.update({ where: { id: image.id }, data: { isPrimary: true } })
    ]);
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "IMAGE_UPDATED", entityType: "CatalogItemImage", entityId: imageId, after: { isPrimary: true } });
    return this.item(user, itemId);
  }

  async disableImage(user: AuthenticatedUser, itemId: string, imageId: string) {
    await this.item(user, itemId);
    const before = await this.getImage(user.tenantId, itemId, imageId);
    const image = await this.prisma.catalogItemImage.update({ where: { id: imageId }, data: { status: "INACTIVE", isPrimary: false } });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "IMAGE_DISABLED", entityType: "CatalogItemImage", entityId: imageId, before, after: image });
    return image;
  }

  async imageUrl(user: AuthenticatedUser, itemId: string, imageId: string) {
    const image = await this.getImage(user.tenantId, itemId, imageId);
    return { url: await this.storage.presignedGet(image.objectKey) };
  }

  private async getCategory(tenantId: string, id: string) {
    const category = await this.prisma.category.findFirst({ where: { id, tenantId } });
    if (!category) {
      throw new NotFoundException("Categoria no encontrada.");
    }
    return category;
  }

  private async getSubcategory(tenantId: string, id: string) {
    const subcategory = await this.prisma.subcategory.findFirst({ where: { id, tenantId }, include: { category: true } });
    if (!subcategory) {
      throw new NotFoundException("Subcategoria no encontrada.");
    }
    return subcategory;
  }

  private async getBranch(tenantId: string, id: string) {
    const branch = await this.prisma.branch.findFirst({ where: { id, tenantId, status: "ACTIVE" } });
    if (!branch) {
      throw new NotFoundException("Sucursal no encontrada.");
    }
    return branch;
  }

  private async getTaxRate(tenantId: string, id: string) {
    const taxRate = await this.prisma.taxRate.findFirst({ where: { id, tenantId, status: "ACTIVE" } });
    if (!taxRate) {
      throw new NotFoundException("Tarifa de IVA no encontrada.");
    }
    return taxRate;
  }

  private async getImage(tenantId: string, itemId: string, imageId: string) {
    const image = await this.prisma.catalogItemImage.findFirst({
      where: { id: imageId, tenantId, catalogItemId: itemId, status: "ACTIVE" }
    });
    if (!image) {
      throw new NotFoundException("Imagen no encontrada.");
    }
    return image;
  }

  private async ensureInternalCode(tenantId: string, internalCode: string): Promise<void> {
    const exists = await this.prisma.catalogItem.findUnique({
      where: { tenantId_internalCode: { tenantId, internalCode } }
    });
    if (exists) {
      throw new ConflictException("Ya existe un item con ese codigo interno.");
    }
  }
}
