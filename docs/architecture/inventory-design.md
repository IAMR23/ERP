# Diseno de inventario

Fecha: 2026-08-26

Este documento describe la implementacion de inventario de fase 2. El modulo mantiene
stock por tenant, empresa, bodega y producto, registra kardex inmutable y evita
descuentos duplicados mediante llaves de idempotencia.

## Entidades implementadas

### Supplier

Proveedor por tenant y empresa.

Campos principales:

- `tenantId`
- `companyId`
- `name`
- `identificationType`
- `fiscalId`
- `email`
- `phone`
- `address`
- `status`

### Warehouse

Bodega por tenant, empresa y sucursal.

Campos principales:

- `tenantId`
- `companyId`
- `branchId`
- `code`
- `name`
- `description`
- `status`

### StockBalance

Saldo actual por producto y bodega. Es la tabla operacional de consulta rapida.

Campos principales:

- `tenantId`
- `companyId`
- `branchId`
- `warehouseId`
- `catalogItemId`
- `quantityOnHand`
- `quantityReserved`
- `averageCost`
- `version`
- `updatedAt`

### InventoryMovement

Kardex inmutable. Cada movimiento guarda saldos y costos antes y despues de la
operacion.

Campos principales:

- `tenantId`
- `companyId`
- `branchId`
- `warehouseId`
- `catalogItemId`
- `type`
- `sourceType`
- `sourceId`
- `sourceLineId`
- `quantity`
- `unitCost`
- `totalCost`
- `previousQuantityOnHand`
- `nextQuantityOnHand`
- `previousAverageCost`
- `nextAverageCost`
- `notes`
- `createdBy`
- `createdAt`
- `idempotencyKey`

### Documentos operativos

- `StockEntry` y `StockEntryLine`: entradas por compra o ajuste manual.
- `StockTransfer` y `StockTransferLine`: transferencia entre bodegas con estados.
- `StockAdjustment` y `StockAdjustmentLine`: ajustes positivos o negativos.
- `StockCount` y `StockCountLine`: conteos fisicos con snapshot esperado y ajuste asociado.

## Tipos de movimiento

- `PURCHASE_ENTRY`
- `MANUAL_ENTRY`
- `TRANSFER_OUT`
- `TRANSFER_IN`
- `ADJUSTMENT_IN`
- `ADJUSTMENT_OUT`

El enum tambien reserva `SALE_EXIT` y `CREDIT_NOTE_RETURN` para fases posteriores.

## Reglas

- Todo movimiento de producto se registra.
- Kardex inmutable.
- No editar stock directamente.
- `InventoryMovement` y `StockBalance` se actualizan juntos.
- Servicios nunca aparecen en kardex.
- Una operacion confirmada no registra dos veces el mismo movimiento.
- El stock disponible se calcula como `quantityOnHand - quantityReserved`.
- Ninguna salida puede dejar `quantityOnHand` negativo.
- Las reservas se usan para transferencias aprobadas antes del despacho.
- Entradas por factura de compra requieren proveedor, documento y fecha.
- Entradas manuales requieren motivo y referencia.

## Operaciones

### Entrada

- Crear cabecera `StockEntry` en estado `DRAFT`.
- Validar que todas las lineas sean productos.
- Confirmar cambia a `CONFIRMED` y genera movimientos `PURCHASE_ENTRY` o `MANUAL_ENTRY`.
- La confirmacion es idempotente: si ya esta confirmada no duplica kardex.

### Transferencia

- `DRAFT` -> `REQUESTED` -> `APPROVED` -> `DISPATCHED` -> `RECEIVED`.
- Al aprobar se incrementa `quantityReserved` en la bodega origen.
- Al despachar se reduce reserva y stock en origen, y se registra `TRANSFER_OUT`.
- Al recibir se incrementa stock en destino y se registra `TRANSFER_IN`.
- Cancelar antes del despacho libera la reserva si estaba aprobada.

### Ajuste

- Crear cabecera `StockAdjustment` en estado `DRAFT`.
- Confirmar genera `ADJUSTMENT_IN` para diferencias positivas y `ADJUSTMENT_OUT` para negativas.
- El ajuste negativo valida stock suficiente.

### Conteo fisico

- Crear `StockCount` toma snapshot de `expectedQuantity` por producto contado.
- Aprobar crea un ajuste asociado solo para diferencias.
- Aprobar por segunda vez no crea otro ajuste.

## Costeo

El costo promedio ponderado se recalcula en entradas:

```text
newAverageCost = ((previousQuantity * previousAverageCost) + (incomingQuantity * unitCost)) / newQuantity
```

Las salidas usan el costo promedio vigente de la bodega origen. Una transferencia
conserva el costo de salida como costo de entrada en destino.

## Concurrencia

- Las confirmaciones se ejecutan con transacciones Prisma en aislamiento `Serializable`.
- Antes de mutar un saldo se bloquea la fila `StockBalance` con `FOR UPDATE`.
- Si no existe saldo, se crea dentro de la misma transaccion y se bloquea antes de aplicar el movimiento.
- Indices por `tenantId`, `warehouseId`, `catalogItemId`.
- Constraint unica `tenantId + idempotencyKey` en `InventoryMovement`.

## Permisos

- `supplier.read`, `supplier.create`, `supplier.update`, `supplier.disable`
- `warehouse.read`, `warehouse.create`, `warehouse.update`, `warehouse.disable`
- `inventory.balance.read`
- `inventory.kardex.read`
- `inventory.entry.*`
- `inventory.transfer.*`
- `inventory.adjustment.*`
- `inventory.count.*`
