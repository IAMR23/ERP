export enum EntityStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE"
}

export enum CatalogType {
  PRODUCT = "PRODUCT",
  SERVICE = "SERVICE"
}

export const permissionCodes = [
  "company.view",
  "company.create",
  "company.update",
  "company.disable",
  "branch.view",
  "branch.create",
  "branch.update",
  "branch.disable",
  "catalog.view",
  "catalog.create",
  "catalog.update",
  "catalog.disable",
  "role.view",
  "role.create",
  "role.update",
  "role.assign",
  "user.view",
  "user.manage",
  "supplier.read",
  "supplier.create",
  "supplier.update",
  "supplier.disable",
  "warehouse.read",
  "warehouse.create",
  "warehouse.update",
  "warehouse.disable",
  "inventory.read",
  "inventory.kardex.read",
  "stock_entry.read",
  "stock_entry.create",
  "stock_entry.confirm",
  "stock_transfer.read",
  "stock_transfer.create",
  "stock_transfer.request",
  "stock_transfer.approve",
  "stock_transfer.dispatch",
  "stock_transfer.receive",
  "stock_adjustment.read",
  "stock_adjustment.create",
  "stock_adjustment.approve",
  "stock_count.read",
  "stock_count.create",
  "stock_count.approve"
] as const;

export const phaseOnePermissions = permissionCodes.slice(0, 18);
export const phaseTwoPermissions = permissionCodes.slice(18);

export type PermissionCode = (typeof permissionCodes)[number];

export function isPhaseOnePermission(value: string): value is PermissionCode {
  return permissionCodes.includes(value as PermissionCode);
}

export function assertPositiveMoney(value: string | number): string {
  const normalized = typeof value === "number" ? value.toFixed(2) : value;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    throw new Error("El valor monetario debe tener maximo dos decimales.");
  }
  if (Number(normalized) < 0) {
    throw new Error("El valor monetario no puede ser negativo.");
  }
  return Number(normalized).toFixed(2);
}

export const allowedImageMimeTypes = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedImageMimeType = (typeof allowedImageMimeTypes)[number];

export function isAllowedImageMimeType(value: string): value is AllowedImageMimeType {
  return allowedImageMimeTypes.includes(value as AllowedImageMimeType);
}
