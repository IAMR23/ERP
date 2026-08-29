# Revision de arquitectura

## Estado

Fecha: 2026-08-26

La documentacion en `docs/architecture` fue revisada antes de iniciar la fase 1
y nuevamente antes de cerrar la fase 2 de inventario.

## Resultado

- Requisitos con estado `MISSING`: ninguno.
- Requisitos con estado `CONTRADICTION`: ninguno.
- Bloqueos externos: ninguno para la fase 2.

## Decisiones menores

- La fase 1 implementa solo la base funcional autorizada: autenticacion, multi-tenant, empresas, sucursales, roles/permisos, catalogo, imagenes, UI base, worker de imagenes, Docker y pruebas.
- La fase 2 implementa proveedores, bodegas, saldos de stock, entradas, kardex inmutable, transferencias, ajustes, conteos fisicos y costo promedio ponderado.
- Ventas, compras completas, facturacion electronica, notas de credito, SRI y cuentas por cobrar se mantienen fuera de fase 2 salvo tipos reservados para integracion futura.
- `Mascotaurbana` se conserva exclusivamente como referencia visual/funcional de solo lectura. No se copia codigo, SQL, CSS, credenciales, certificados ni assets.
- La identidad visual se recrea con tokens CSS propios en `packages/ui`.
- El stock no se edita directamente: todo cambio confirmado pasa por `InventoryMovement` y actualiza `StockBalance` en la misma transaccion.
- Para concurrencia se usan transacciones serializables, bloqueo de fila por saldo e idempotencia por movimiento.

## Aprobacion tecnica interna

La arquitectura es suficiente para operar la base funcional de fases 1 y 2 en el
monorepo modular con pnpm workspaces, NestJS, React, Prisma, PostgreSQL, Redis,
BullMQ, MinIO y Docker Compose.
