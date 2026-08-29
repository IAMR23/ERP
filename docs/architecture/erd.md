# ERD

## Diagrama principal

```mermaid
erDiagram
  Tenant ||--o{ Company : owns
  Tenant ||--o{ User : has
  Company ||--o{ Branch : has
  Branch ||--o{ Warehouse : has
  Branch ||--o{ CashRegister : has
  Branch ||--o{ EmissionPoint : has
  Company ||--o{ Supplier : buys_from

  User ||--o{ UserRole : assigned
  Role ||--o{ UserRole : grants
  Role ||--o{ RolePermission : contains
  Permission ||--o{ RolePermission : permits
  User ||--o{ UserCompanyScope : scoped
  Company ||--o{ UserCompanyScope : limits
  User ||--o{ UserBranchScope : scoped
  Branch ||--o{ UserBranchScope : limits

  Tenant ||--o{ Category : owns
  Category ||--o{ Subcategory : has
  Subcategory ||--o{ CatalogItem : has
  CatalogItem ||--o{ CatalogItemImage : has
  CatalogItem ||--o{ StockBalance : product_only
  Warehouse ||--o{ StockBalance : stores
  CatalogItem ||--o{ InventoryMovement : product_only
  Warehouse ||--o{ InventoryMovement : records
  User ||--o{ InventoryMovement : creates

  Supplier ||--o{ StockEntry : supplies
  Warehouse ||--o{ StockEntry : receives
  StockEntry ||--o{ StockEntryLine : contains
  CatalogItem ||--o{ StockEntryLine : entered
  StockEntryLine ||--o{ InventoryMovement : creates

  Warehouse ||--o{ StockTransfer : origin
  Warehouse ||--o{ StockTransfer : destination
  StockTransfer ||--o{ StockTransferLine : contains
  CatalogItem ||--o{ StockTransferLine : transferred
  StockTransferLine ||--o{ InventoryMovement : creates

  Warehouse ||--o{ StockAdjustment : adjusted
  StockAdjustment ||--o{ StockAdjustmentLine : contains
  CatalogItem ||--o{ StockAdjustmentLine : adjusted
  StockAdjustmentLine ||--o{ InventoryMovement : creates

  Warehouse ||--o{ StockCount : counted
  StockCount ||--o{ StockCountLine : contains
  CatalogItem ||--o{ StockCountLine : counted
  StockAdjustment ||--o{ StockCount : generated_by

  Company ||--o{ Sale : issues
  Branch ||--o{ Sale : issues
  Warehouse ||--o{ Sale : stock_source
  CashRegister ||--o{ Sale : uses
  Sale ||--o{ SaleDetail : contains
  CatalogItem ||--o{ SaleDetail : sold_as_snapshot
  Warehouse ||--o{ SaleDetail : product_source
  Sale ||--o{ Payment : receives
  PaymentMethod ||--o{ Payment : method
  Sale ||--o| Receivable : may_create
  Receivable ||--o{ ReceivablePayment : paid_by
  Payment ||--o{ ReceivablePayment : allocates

  Sale ||--o{ ElectronicDocument : represented_by
  EmissionPoint ||--o{ ElectronicDocument : emits
  Sale ||--o{ CreditNote : credited_by
  CreditNote ||--o{ CreditNoteDetail : contains
  SaleDetail ||--o{ CreditNoteDetail : credits
  CreditNote ||--o{ ElectronicDocument : represented_by
  CreditNoteDetail ||--o{ InventoryMovement : may_return
```

## Entidades base

### Organizacion

- `Tenant`: id, name, status, plan, storageQuotaBytes, createdAt, updatedAt.
- `Company`: id, tenantId, legalName, tradeName, ruc, mainAddress, email, phone, logoObjectKey, status, taxConfig, currency, timezone, sriEnvironment, createdAt, createdBy.
- `Branch`: id, tenantId, companyId, code, name, address, phone, email, managerName, status, sriEstablishmentCode, createdAt, updatedAt.
- `Warehouse`: id, tenantId, companyId, branchId, code, name, status.
- `Supplier`: id, tenantId, companyId, name, identificationType, fiscalId, email, phone, address, status.
- `CashRegister`: id, tenantId, companyId, branchId, code, name, status.
- `EmissionPoint`: id, tenantId, companyId, branchId, code, sriEmissionPointCode, status, nextSequential.

### Catalogo

- `Category`: id, tenantId, type, name, description, status, createdAt, updatedAt.
- `Subcategory`: id, tenantId, categoryId, name, description, status, createdAt, updatedAt.
- `CatalogItem`: id, tenantId, subcategoryId, name, description, internalCode, barcode, salePrice, cost, taxRateId, status, createdAt, updatedAt.
- `CatalogItemImage`: id, tenantId, catalogItemId, objectKey, originalFileName, mimeType, sizeBytes, width, height, position, isPrimary, createdAt, createdBy.

### Ventas

- `Sale`: cabecera comercial.
- `SaleDetail`: lineas con snapshots historicos.
- `Payment`: pago recibido.
- `PaymentMethod`: metodo configurable.
- `Receivable`: saldo pendiente.
- `ReceivablePayment`: aplicacion de pagos a cartera.
- `ElectronicDocument`: documento electronico asociado a venta o nota.
- `CreditNote`: cabecera de nota de credito.
- `CreditNoteDetail`: detalle acreditado.

### Inventario

- `StockBalance`: saldo actual por producto y bodega, con on hand, reservado, costo promedio y version.
- `InventoryMovement`: kardex inmutable con origen, saldos/costos previos y posteriores, e idempotency key.
- `StockEntry`: entrada de stock por compra o manual.
- `StockEntryLine`: lineas de entrada.
- `StockTransfer`: transferencia entre bodegas con flujo DRAFT, REQUESTED, APPROVED, DISPATCHED y RECEIVED.
- `StockTransferLine`: lineas de transferencia y costo de salida.
- `StockAdjustment`: ajuste de inventario manual o generado por conteo.
- `StockAdjustmentLine`: lineas de ajuste con diferencia positiva o negativa.
- `StockCount`: conteo fisico de una bodega.
- `StockCountLine`: snapshot esperado y cantidad contada por producto.

## Restricciones recomendadas

- Indices compuestos por `tenantId` y claves de busqueda frecuentes.
- Unicidad por tenant para codigos internos relevantes: categoria por tipo/nombre, item internalCode, branch code, warehouse code.
- Unicidad por company/branch/emissionPoint para secuenciales electronicos.
- `idempotencyKey` unica por tenant en operaciones criticas de inventario, venta y nota.
- `StockBalance` unico por tenant, bodega y producto.
- `Supplier.fiscalId` unico por tenant y empresa.
- `Warehouse.code` unico por tenant y empresa.
- Una sola imagen primaria por item mediante indice parcial.
- Validaciones de tenant coherente entre entidades relacionadas.
