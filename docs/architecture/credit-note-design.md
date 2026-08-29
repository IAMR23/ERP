# Diseno de notas de credito

## Concepto

Una nota de credito acredita total o parcialmente una factura original. No elimina ni edita la factura, la venta, los detalles, el producto ni el documento electronico original.

## Modelos

### CreditNote

Campos minimos:

- `id`
- `tenantId`
- `companyId`
- `branchId`
- `saleId`
- `originalElectronicDocumentId`
- `creditNoteNumber`
- `reason`
- `type`
- `status`
- `subtotal`
- `taxTotal`
- `grandTotal`
- `createdBy`
- `createdAt`
- `authorizedAt`

Tipos:

- `FULL`
- `PARTIAL`
- `PRICE_ADJUSTMENT`
- `DISCOUNT`
- `PRODUCT_RETURN`

### CreditNoteDetail

Campos minimos:

- `id`
- `tenantId`
- `creditNoteId`
- `originalSaleDetailId`
- `catalogItemId`
- `warehouseId`
- `quantity`
- `unitPrice`
- `subtotal`
- `taxAmount`
- `lineTotal`
- `returnsToStock`
- `createdAt`

## Nota total

Cuando cubre el valor total pendiente:

- La factura permanece almacenada.
- La venta permanece almacenada.
- Sus detalles permanecen almacenados.
- El documento electronico original permanece almacenado.
- La venta/factura cambia a `CREDITED`.
- La UI muestra "Anulada mediante nota de credito".
- Se conserva vinculo factura original -> nota.
- La nota genera su propio `ElectronicDocument`.
- La factura original no se edita ni elimina.

## Nota parcial

Cuando acredita solo una parte:

- La venta/factura cambia a `PARTIALLY_CREDITED`.
- Se registra valor acreditado acumulado.
- Se conserva saldo disponible.
- No se permite acreditar mas que el total restante.
- No se permite devolver mas unidades que las pendientes.

## Ajuste de precio o descuento

- `returnsToStock = false`.
- No crea entrada de kardex.
- No modifica producto ni detalle original.
- Afecta saldo acreditable de la factura.

## Devolucion fisica

Cuando representa retorno real de producto:

- `returnsToStock = true`.
- Debe ser linea de producto.
- Debe indicar bodega.
- Crea `InventoryMovement` tipo `CREDIT_NOTE_RETURN`.
- Incrementa `StockBalance`.
- La cantidad reingresada coincide con la cantidad acreditada.
- Todo ocurre en una transaccion.

Servicios, ajustes financieros y descuentos no reintegran inventario.

## Limites acreditables

- Monto acreditable = total factura - notas autorizadas/persistidas aplicables.
- Cantidad acreditable por linea = cantidad vendida - cantidad devuelta/acreditada con retorno o credito de cantidad.
- Constraints e indices evitan numero duplicado de nota.
- La validacion se ejecuta bajo bloqueo transaccional de la venta/factura original.

## Flujo transaccional

1. Validar tenant, permisos y alcance.
2. Validar idempotency key.
3. Bloquear venta original y documento electronico original.
4. Verificar que la venta este autorizada o sea acreditable segun regla tributaria.
5. Calcular saldo y cantidades disponibles.
6. Crear `CreditNote` y `CreditNoteDetail`.
7. Si hay devolucion fisica, crear kardex `CREDIT_NOTE_RETURN` y actualizar `StockBalance`.
8. Actualizar estado acumulado de la venta: `PARTIALLY_CREDITED` o `CREDITED`.
9. Crear `ElectronicDocument` de la nota en estado pendiente.
10. Encolar job SRI real futuro.
11. Registrar auditoria.

## Auditoria e inmutabilidad

- Toda nota registra creador, fecha, motivo, detalle y estado.
- Una nota autorizada no se edita ni elimina.
- Correcciones posteriores requieren otra nota o proceso contable permitido.
- Reintentos no duplican reintegro de stock ni documento.
