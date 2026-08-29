# Reglas de dominio

## Tenancy y organizacion

- `Tenant` representa el cliente SaaS.
- `Company` representa una empresa legal dentro del tenant.
- `Branch` representa una sucursal de una empresa.
- `Warehouse`, `CashRegister` y `EmissionPoint` pertenecen a una sucursal.
- Toda entidad funcional debe tener `tenantId`.
- Las entidades operativas agregan `companyId`, `branchId` o `warehouseId` cuando el dominio lo requiera.
- No se permite consultar ni mutar datos de otro tenant, aunque se conozca el id.

## Catalogo

- Solo existen dos tipos de catalogo: `PRODUCT` y `SERVICE`.
- `CatalogType` es enum, no tabla editable.
- El tipo de un item se obtiene por `CatalogItem -> Subcategory -> Category -> type`.
- Servicios nunca controlan stock, no aparecen en kardex y no requieren bodega.
- Productos pueden controlar inventario y, si son inventariables, necesitan disponibilidad en bodega para venderse.
- Items usados historicamente no se eliminan fisicamente; se desactivan.
- No se modelan IMEI, series, variantes ni combinaciones de color/talla.

## Ventas

- `Sale` es cabecera y `SaleDetail` son lineas.
- Una venta puede contener productos y servicios en la misma transaccion.
- Cada linea conserva snapshots historicos: tipo, codigo, nombre, descripcion, precio, costo e impuesto.
- Cambios futuros en catalogo no alteran ventas anteriores.
- Confirmar venta descuenta stock una sola vez para productos que afectan inventario.
- Una venta confirmada no se elimina fisicamente.

## Pagos y cartera

- Una venta puede tener varios pagos.
- Los pagos pueden cubrir total, parcial o multiples formas de pago.
- Un abono posterior no modifica el total original de la venta.
- `Receivable` conserva saldo pendiente y `ReceivablePayment` vincula pagos a cartera.

## Documento electronico

- La venta y el documento electronico son conceptos relacionados, no identicos.
- Un fallo del SRI no borra ni duplica la venta.
- XML y RIDE se guardan como objetos en S3 compatible, no como blob primario en PostgreSQL.
- La integracion real con SRI se implementara despues, detras de jobs idempotentes.

## Nota de credito

- Toda nota de credito se relaciona con la factura original.
- La nota nunca elimina venta, factura, detalles, producto ni documento original.
- La nota no sobrescribe valores originales.
- No se puede acreditar mas dinero que el saldo disponible ni mas unidades que las pendientes.
- Una nota autorizada no puede editarse ni eliminarse.
- Una devolucion fisica puede reintegrar stock; un ajuste financiero o servicio no.

## Kardex

- `InventoryMovement` es inmutable.
- `StockBalance` se actualiza solo junto con un movimiento dentro de una transaccion.
- No se edita stock directamente.
- Una nota de credito no puede devolver stock dos veces.
