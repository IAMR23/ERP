# Reporte de implementacion fase 2

Fecha: 2026-08-26

## Resumen

Se implemento la fase 2 de inventario para el POS SaaS: proveedores, bodegas,
saldos de stock, entradas, kardex inmutable, transferencias, ajustes, conteos
fisicos, permisos, auditoria, migracion Prisma, seed, API y pantallas frontend.

La implementacion conserva multi-tenant desde el usuario autenticado y no toma
`tenantId` desde el frontend. `Mascotaurbana` se mantuvo como referencia externa
de solo lectura; no se copio codigo, SQL, CSS, credenciales, certificados ni
assets.

## Migraciones

- `packages/database/prisma/migrations/0002_inventory/migration.sql`

Incluye:

- Enums de proveedores e inventario.
- `Supplier`
- `Warehouse`
- `StockBalance`
- `InventoryMovement`
- `StockEntry`
- `StockEntryLine`
- `StockTransfer`
- `StockTransferLine`
- `StockAdjustment`
- `StockAdjustmentLine`
- `StockCount`
- `StockCountLine`
- Nuevas acciones de auditoria para inventario.

## Permisos agregados

- `supplier.read`, `supplier.create`, `supplier.update`, `supplier.disable`
- `warehouse.read`, `warehouse.create`, `warehouse.update`, `warehouse.disable`
- `inventory.balance.read`
- `inventory.kardex.read`
- `inventory.entry.read`, `inventory.entry.create`, `inventory.entry.confirm`
- `inventory.transfer.read`, `inventory.transfer.create`, `inventory.transfer.request`, `inventory.transfer.approve`, `inventory.transfer.dispatch`, `inventory.transfer.receive`, `inventory.transfer.cancel`
- `inventory.adjustment.read`, `inventory.adjustment.create`, `inventory.adjustment.confirm`
- `inventory.count.read`, `inventory.count.create`, `inventory.count.approve`

## Endpoints implementados

- `GET /api/v1/suppliers`
- `GET /api/v1/suppliers/:id`
- `POST /api/v1/suppliers`
- `PATCH /api/v1/suppliers/:id`
- `PATCH /api/v1/suppliers/:id/disable`
- `GET /api/v1/warehouses`
- `GET /api/v1/warehouses/:id`
- `POST /api/v1/warehouses`
- `PATCH /api/v1/warehouses/:id`
- `PATCH /api/v1/warehouses/:id/disable`
- `GET /api/v1/inventory/balances`
- `GET /api/v1/inventory/kardex`
- `GET /api/v1/inventory/entries`
- `POST /api/v1/inventory/entries`
- `PATCH /api/v1/inventory/entries/:id/confirm`
- `GET /api/v1/inventory/transfers`
- `POST /api/v1/inventory/transfers`
- `PATCH /api/v1/inventory/transfers/:id/request`
- `PATCH /api/v1/inventory/transfers/:id/approve`
- `PATCH /api/v1/inventory/transfers/:id/dispatch`
- `PATCH /api/v1/inventory/transfers/:id/receive`
- `PATCH /api/v1/inventory/transfers/:id/cancel`
- `GET /api/v1/inventory/adjustments`
- `POST /api/v1/inventory/adjustments`
- `PATCH /api/v1/inventory/adjustments/:id/confirm`
- `GET /api/v1/inventory/counts`
- `POST /api/v1/inventory/counts`
- `PATCH /api/v1/inventory/counts/:id/approve`

## Pantallas implementadas

- Proveedores.
- Bodegas.
- Existencias.
- Ingresos.
- Kardex.
- Transferencias.
- Ajustes.
- Conteos.

Todas las pantallas consumen la API real y usan permisos sembrados para el rol
administrador.

## Reglas funcionales cubiertas

- Los servicios no pueden tener movimientos de inventario.
- Las entradas manuales requieren motivo y referencia.
- Las entradas por factura de compra requieren proveedor, numero de documento y fecha.
- Las entradas confirmadas no duplican kardex si se confirma otra vez.
- El kardex es append-only desde la API.
- El costo promedio ponderado se recalcula en entradas.
- Las salidas usan el costo promedio vigente.
- Una transferencia aprobada reserva stock en origen.
- El despacho descuenta origen y registra `TRANSFER_OUT`.
- La recepcion incrementa destino y registra `TRANSFER_IN`.
- Los ajustes negativos validan stock suficiente.
- Un conteo aprobado genera un unico ajuste por diferencias.

## Concurrencia e idempotencia

- Las confirmaciones de inventario corren en transacciones Prisma con aislamiento `Serializable`.
- Cada saldo se bloquea con `SELECT ... FOR UPDATE` antes de mutar cantidades o costo.
- `InventoryMovement` tiene unicidad por `tenantId` e `idempotencyKey`.
- `StockBalance` tiene unicidad por `tenantId`, `warehouseId` y `catalogItemId`.

## Pruebas agregadas

- `apps/api/src/modules/suppliers/suppliers.service.test.ts`
- `apps/api/src/modules/warehouses/warehouses.service.test.ts`
- `apps/api/src/modules/inventory/inventory.service.test.ts`
- `apps/web/e2e/phase-2.spec.ts`

Cobertura principal:

- Validaciones de proveedor y bodega.
- Aislamiento tenant en proveedores y bodegas.
- Rechazo de servicios en inventario.
- Idempotencia de confirmacion de entradas.
- Reserva de stock en transferencia aprobada.
- Idempotencia de aprobacion de conteo.
- Flujo E2E de proveedor, bodegas, entrada, kardex y transferencia.

## Comandos de validacion ejecutados

- `pnpm --filter @pos/database prisma:validate`: correcto.
- `pnpm --filter @pos/database prisma:generate`: correcto.
- `pnpm db:migrate`: correcto, sin migraciones pendientes despues de aplicar `0001_initial` y `0002_inventory`.
- `pnpm db:seed`: correcto.
- `pnpm lint`: correcto.
- `pnpm typecheck`: correcto.
- `pnpm test`: correcto, 9 archivos y 21 tests pasan.
- `pnpm build`: correcto.
- `pnpm test:e2e`: correcto, 2 specs Playwright pasan.
- `docker compose ps`: servicios base sanos.
- `docker compose build api`: correcto.
- `docker compose build worker`: correcto.
- `docker compose build web`: correcto.
- `docker compose up -d api worker web`: correcto.
- `Invoke-RestMethod http://127.0.0.1:3000/api/v1/health`: correcto, responde `status: ok`.
- `curl.exe -I http://127.0.0.1:5173`: correcto, responde `HTTP/1.1 200 OK`.

## Estado de Docker Compose

Servicios levantados y sanos:

- `postgres` en `localhost:55432`.
- `redis` en `localhost:6379`.
- `minio` en `localhost:9000` y consola `localhost:9001`.
- `mailpit` en `localhost:1025` y UI `localhost:8025`.
- `api` en `localhost:3000`, saludable.
- `worker` en ejecucion.
- `web` en `localhost:5173`, responde `HTTP/1.1 200 OK`.

Se corrigio la resolucion DNS de Docker Desktop y se separo un manifiesto Docker
dedicado para `web`, evitando que descargue Prisma/Nest durante el build. El
servicio `web` fija `WEB_PORT=4173` dentro de Compose para no heredar el puerto
host desde `.env`.

## Decisiones tecnicas

- Se agrego `postgres:17` y puerto host `55432` para evitar colision con un PostgreSQL local en `5432`.
- API y worker cargan `.env` desde la raiz del monorepo cuando se ejecutan con filtros pnpm.
- Swagger queda publicado en `/api/docs` con descripcion de fases 1 y 2.
- El frontend mantiene una aplicacion operativa directa, sin landing page.

## Limitaciones pendientes

- Ventas, compras completas, documentos electronicos SRI, notas de credito y cuentas por cobrar quedan para fases posteriores.
- `SALE_EXIT` y `CREDIT_NOTE_RETURN` estan reservados en el enum, pero no conectados a flujos de venta/nota en fase 2.
- No se implemento edicion de documentos de inventario confirmados; las correcciones deben hacerse con ajustes o documentos nuevos.
