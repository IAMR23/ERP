const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/v1";

export interface SessionUser {
  id: string;
  tenantId: string;
  email: string;
  name: string;
  permissions: string[];
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
}

export function getSession(): Session | null {
  const raw = localStorage.getItem("pos.session");
  return raw ? (JSON.parse(raw) as Session) : null;
}

export function setSession(session: Session | null): void {
  if (session) {
    localStorage.setItem("pos.session", JSON.stringify(session));
  } else {
    localStorage.removeItem("pos.session");
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const session = getSession();
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (session?.accessToken) {
    headers.set("Authorization", `Bearer ${session.accessToken}`);
  }
  const response = await fetch(`${apiUrl}${path}`, { ...init, headers });
  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(error?.message ?? "Error de comunicacion");
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export function toQuery(params: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });
  const text = query.toString();
  return text ? `?${text}` : "";
}

export type EntityStatus = "ACTIVE" | "INACTIVE";
export type CatalogType = "PRODUCT" | "SERVICE";
export type PersonCategory = "CLIENT" | "SUPPLIER" | "EMPLOYEE";
export type PersonIdentificationType = "CEDULA" | "RUC" | "PASSPORT" | "OTHER";
export type CustomerType = "WHOLESALE" | "RETAIL" | "FINAL_CONSUMER";
export type SaleDocumentType = "INVOICE" | "SALES_NOTE";
export type SaleStatus = "PENDING_DELIVERY" | "CONFIRMED" | "VOIDED";

export interface Company {
  id: string;
  legalName: string;
  tradeName: string;
  ruc: string;
  mainAddress: string;
  email: string;
  phone: string;
  status: EntityStatus;
  sriEnvironment: string;
  currency: string;
  timezone: string;
}

export interface Branch {
  id: string;
  companyId: string;
  code: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  managerName: string;
  sriEstablishmentCode: string;
  status: EntityStatus;
  company?: Company;
}

export interface Person {
  id: string;
  companyId: string;
  category: PersonCategory;
  customerType: CustomerType;
  identificationType: PersonIdentificationType;
  identificationNumber: string;
  name: string;
  email?: string;
  phone?: string;
  status: EntityStatus;
  company?: Company;
}

export interface Supplier {
  id: string;
  companyId: string;
  fiscalId: string;
  identificationType: "RUC" | "CEDULA" | "PASSPORT" | "OTHER";
  legalName: string;
  tradeName?: string;
  email?: string;
  phone?: string;
  address?: string;
  status: EntityStatus;
  company?: Company;
}

export interface Warehouse {
  id: string;
  companyId: string;
  branchId: string;
  code: string;
  name: string;
  description?: string;
  isMain: boolean;
  status: EntityStatus;
  company?: Company;
  branch?: Branch;
}

export interface Category {
  id: string;
  type: CatalogType;
  name: string;
  description?: string;
  status: EntityStatus;
}

export interface Subcategory {
  id: string;
  categoryId: string;
  name: string;
  description?: string;
  status: EntityStatus;
  category?: Category;
}

export interface TaxRate {
  id: string;
  code: string;
  name: string;
  ratePercent: string;
  status: EntityStatus;
}

export interface PaymentMethod {
  id: string;
  code: string;
  name: string;
  status: EntityStatus;
}

export interface CatalogItemImage {
  id: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  position: number;
  isPrimary: boolean;
  status: EntityStatus;
}

export interface CatalogItem {
  id: string;
  branchId: string;
  subcategoryId: string;
  name: string;
  description?: string;
  internalCode: string;
  barcode?: string;
  model?: string;
  unitPrice: string;
  pvp: string;
  finalPrice: string;
  salePrice: string;
  cost: string;
  taxRateId?: string;
  status: EntityStatus;
  createdAt: string;
  updatedAt: string;
  branch?: Branch;
  taxRate?: TaxRate;
  subcategory: Subcategory & { category: Category };
  images: CatalogItemImage[];
}

export interface StockBalance {
  id: string;
  companyId: string;
  branchId: string;
  warehouseId: string;
  catalogItemId: string;
  onHand: string;
  reserved: string;
  averageCost: string;
  available: string;
  warehouse: Warehouse;
  catalogItem: CatalogItem;
}

export interface InventoryMovement {
  id: string;
  warehouseId: string;
  catalogItemId: string;
  type: string;
  quantityIn: string;
  quantityOut: string;
  previousOnHand: string;
  nextOnHand: string;
  unitCost: string;
  totalCost: string;
  reference?: string;
  createdAt: string;
  warehouse: Warehouse;
  catalogItem: CatalogItem;
}

export interface StockEntry {
  id: string;
  warehouseId: string;
  supplierId?: string;
  type: "PURCHASE_INVOICE" | "MANUAL" | "OPENING_BALANCE";
  status: "DRAFT" | "CONFIRMED" | "CANCELLED";
  documentNumber?: string;
  reference?: string;
  reason?: string;
  warehouse: Warehouse;
  supplier?: Supplier;
  lines: Array<{ id: string; quantity: string; unitCost: string; totalCost: string; catalogItem: CatalogItem }>;
}

export interface StockTransfer {
  id: string;
  sourceWarehouseId: string;
  destinationWarehouseId: string;
  status: "DRAFT" | "REQUESTED" | "APPROVED" | "DISPATCHED" | "RECEIVED" | "REJECTED" | "CANCELLED";
  reference?: string;
  reason?: string;
  sourceWarehouse: Warehouse;
  destinationWarehouse: Warehouse;
  lines: Array<{ id: string; quantity: string; unitCost: string; catalogItem: CatalogItem }>;
}

export interface StockAdjustment {
  id: string;
  warehouseId: string;
  status: "DRAFT" | "CONFIRMED";
  reason: string;
  reference: string;
  warehouse: Warehouse;
  lines: Array<{ id: string; difference: string; unitCost: string; catalogItem: CatalogItem }>;
}

export interface StockCount {
  id: string;
  warehouseId: string;
  status: "DRAFT" | "REVIEW" | "APPROVED";
  reference?: string;
  adjustmentId?: string;
  warehouse: Warehouse;
  lines: Array<{ id: string; expectedQty: string; physicalQty: string; difference: string; unitCost: string; catalogItem: CatalogItem }>;
}

export interface Sale {
  id: string;
  companyId: string;
  branchId: string;
  warehouseId: string;
  customerId?: string;
  customerType: CustomerType;
  documentType: SaleDocumentType;
  status: SaleStatus;
  issueDate: string;
  dueDays: number;
  dueDate: string;
  delivered: boolean;
  deliveredAt?: string;
  establishmentCode: string;
  emissionPoint: string;
  sequential?: number;
  documentNumber?: string;
  purchaseOrder?: string;
  reference?: string;
  description?: string;
  subtotal: string;
  discountRate: string;
  discountTotal: string;
  taxableSubtotal: string;
  taxTotal: string;
  total: string;
  createdAt: string;
  warehouse: Warehouse;
  branch?: Branch;
  customer?: Person;
  creator?: Pick<SessionUser, "id" | "name" | "email">;
  payments?: Array<{
    id: string;
    paymentMethodId: string;
    amount: string;
    reference?: string;
    paymentMethod: PaymentMethod;
  }>;
  lines: Array<{
    id: string;
    catalogItemId: string;
    taxRateId?: string;
    quantity: string;
    unitPrice: string;
    discountRate: string;
    discountAmount: string;
    netSubtotal: string;
    taxRatePercent: string;
    taxAmount: string;
    lineTotal: string;
    catalogItem: CatalogItem;
    taxRate?: TaxRate;
  }>;
}

export interface Page<T> {
  data: T[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    pageCount: number;
  };
}
