# Roadmap

## Fase 0: aprobacion arquitectonica

- Revisar esta documentacion.
- Ajustar entidades, estados y reglas.
- Aprobar alcance MVP.

## Fase 1: base tecnica

- Crear pnpm workspace.
- Configurar TypeScript strict.
- Crear apps `web`, `api`, `worker`.
- Configurar NestJS, Vite, Prisma, Docker Compose, Redis, MinIO y Mailpit.
- Crear paquetes `domain`, `database`, `contracts`, `ui`, `config`.

## Fase 2: seguridad y organizacion

- Auth, tenants, empresas, sucursales, bodegas, cajas y puntos de emision.
- Roles, permisos y scope por empresa/sucursal.
- Auditoria base.

## Fase 3: sistema visual

- Implementar tokens CSS y estilos base.
- Crear AppShell, sidebar, topbar, tablas, formularios, modales, botones y alerts.
- Migrar identidad visual conceptual de Mascotaurbana sin copiar CSS.

## Fase 4: catalogo y storage

- Categorias, subcategorias, items PRODUCT/SERVICE.
- Imagenes con MinIO, validacion, miniaturas y cuotas.
- Impuestos base.

## Fase 5: inventario

- StockBalance, InventoryMovement, kardex, ajustes, ingresos y transferencias.
- Pruebas de concurrencia e idempotencia.

## Fase 6: ventas y pagos

- Sale, SaleDetail, totales, pagos, cartera y confirmacion transaccional.
- POS inicial y listado de ventas.

## Fase 7: documentos electronicos preparados

- ElectronicDocument, XML/RIDE como objetos, colas y estados.
- Adaptador SRI real pendiente de credenciales, certificados y pruebas formales.

## Fase 8: notas de credito

- Nota total, parcial, ajustes y devolucion fisica.
- Reintegro de inventario y limites acreditables.

## Fase 9: hardening

- Observabilidad.
- Backups.
- Seguridad de archivos.
- Pruebas E2E.
- Rendimiento y soporte multi-tenant.
