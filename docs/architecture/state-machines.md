# Maquinas de estado

## Sale

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> CONFIRMED
  CONFIRMED --> PENDING_AUTHORIZATION: invoice
  CONFIRMED --> AUTHORIZED: sale_note/no electronic auth
  PENDING_AUTHORIZATION --> AUTHORIZED
  PENDING_AUTHORIZATION --> REJECTED
  REJECTED --> PENDING_AUTHORIZATION: retry/correct allowed
  AUTHORIZED --> PARTIALLY_CREDITED
  AUTHORIZED --> CREDITED
  PARTIALLY_CREDITED --> CREDITED
  DRAFT --> VOIDED
```

Reglas:

- `CREDITED` se presenta como "Anulada mediante nota de credito".
- `VOIDED` no borra datos.
- `AUTHORIZED`, `PARTIALLY_CREDITED` y `CREDITED` son historicos.

## ElectronicDocument

```mermaid
stateDiagram-v2
  [*] --> PENDING
  PENDING --> GENERATED
  GENERATED --> SENT
  SENT --> RECEIVED
  RECEIVED --> AUTHORIZED
  RECEIVED --> REJECTED
  SENT --> FAILED
  FAILED --> PENDING: retry
  REJECTED --> PENDING: corrected retry when allowed
```

Reglas:

- El documento no es la venta.
- Fallas externas no duplican la venta.
- XML/RIDE se guardan en storage compatible S3.

## CreditNote

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> PENDING_AUTHORIZATION
  PENDING_AUTHORIZATION --> AUTHORIZED
  PENDING_AUTHORIZATION --> REJECTED
  REJECTED --> PENDING_AUTHORIZATION: retry/correct allowed
  AUTHORIZED --> [*]
```

Reglas:

- Una nota autorizada no se edita ni elimina.
- Si retorna stock, el movimiento de inventario es idempotente.

## InventoryMovement

```mermaid
stateDiagram-v2
  [*] --> RECORDED
  RECORDED --> [*]
```

Regla: kardex inmutable; no tiene edicion.
