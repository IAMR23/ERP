# Diseno de ventas

## Venta

`Sale` representa la cabecera de la venta. Contiene contexto organizacional, cliente, documento, estado, totales, pagos agregados y auditoria.

Campos minimos:

- `id`
- `tenantId`
- `companyId`
- `branchId`
- `warehouseId`
- `cashRegisterId`
- `cashSessionId`
- `customerId`
- `documentType`
- `documentNumber`
- `status`
- `issuedAt`
- `subtotal`
- `discountTotal`
- `taxTotal`
- `grandTotal`
- `paidAmount`
- `balance`
- `notes`
- `createdBy`
- `createdAt`
- `updatedAt`

Tipos de documento:

- `INVOICE`
- `SALE_NOTE`

Estados minimos:

- `DRAFT`
- `CONFIRMED`
- `PENDING_AUTHORIZATION`
- `AUTHORIZED`
- `PARTIALLY_CREDITED`
- `CREDITED`
- `REJECTED`
- `VOIDED`

`CREDITED` se muestra en UI como "Anulada mediante nota de credito". No significa borrado.

## Detalle de venta

`SaleDetail` representa cada producto o servicio incluido.

Campos minimos:

- `id`
- `tenantId`
- `saleId`
- `catalogItemId`
- `warehouseId`, obligatorio para productos
- `itemTypeSnapshot`
- `internalCodeSnapshot`
- `itemNameSnapshot`
- `descriptionSnapshot`
- `quantity`
- `unitPrice`
- `unitCostSnapshot`
- `discountAmount`
- `taxRateSnapshot`
- `taxAmount`
- `subtotal`
- `lineTotal`
- `affectsStock`
- `createdAt`

## Totales e impuestos

- Cada linea calcula `subtotal = quantity * unitPrice - discountAmount`.
- `taxAmount` se calcula con `taxRateSnapshot`.
- `lineTotal = subtotal + taxAmount`.
- La cabecera suma subtotal, descuentos, impuestos y total.
- Los redondeos deben centralizarse en `MoneyPolicy` dentro de `packages/domain`.
- Los snapshots impiden que cambios de precio o impuesto alteren ventas antiguas.

## Pagos

- Una venta puede tener uno o varios `Payment`.
- La suma puede igualar el total, quedar menor al total o combinar metodos.
- Si queda saldo, se crea o actualiza `Receivable`.
- Abonos posteriores actualizan saldo, no el total original.

## Stock

- Lineas `PRODUCT` con `affectsStock = true` descuentan inventario.
- Lineas `SERVICE` nunca descuentan inventario.
- La bodega es obligatoria para productos.
- La salida de stock crea `InventoryMovement` tipo `SALE_EXIT`.
- `StockBalance` e `InventoryMovement` se actualizan en la misma transaccion.

## Transaccion de confirmacion

1. Validar `tenantId`, permisos, company, branch, warehouse, caja y sesion.
2. Validar idempotency key.
3. Crear o bloquear la cabecera `Sale`.
4. Resolver catalogo y generar snapshots de cada linea.
5. Recalcular totales del lado servidor.
6. Validar stock disponible por producto/bodega.
7. Crear `SaleDetail`.
8. Crear pagos iniciales.
9. Crear `Receivable` si hay saldo.
10. Crear movimientos `SALE_EXIT` y actualizar `StockBalance`.
11. Marcar venta `CONFIRMED` o `PENDING_AUTHORIZATION` si requiere factura electronica.
12. Crear `ElectronicDocument` pendiente para `INVOICE`.
13. Encolar job real futuro de documento electronico.

Todo ocurre dentro de una transaccion PostgreSQL manejada por Prisma.

## Idempotencia

- Cada request critico incluye `Idempotency-Key`.
- Se registra resultado por tenant, actor y operacion.
- Si se repite la misma key, se devuelve el resultado original.
- Si se repite con payload distinto, se rechaza.
- Descuento de stock protegido por constraint y marca transaccional para impedir doble salida.
