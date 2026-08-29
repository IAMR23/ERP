# Modulos del monolito

## Modulos API

| Modulo | Responsabilidad |
| --- | --- |
| `AuthModule` | Login, sesiones/tokens, refresh, recuperacion y contexto de tenant. |
| `TenancyModule` | Resolucion de tenant, guards, filtros Prisma y auditoria base. |
| `CompaniesModule` | Empresas legales, configuracion tributaria, moneda, zona horaria y ambiente SRI. |
| `BranchesModule` | Sucursales, bodegas, cajas y puntos de emision. |
| `UsersModule` | Usuarios, perfiles y alcance por empresa/sucursal. |
| `AccessControlModule` | Roles, permisos, denegar por defecto y auditoria administrativa. |
| `CatalogModule` | Categorias, subcategorias, items PRODUCT/SERVICE e imagenes. |
| `InventoryModule` | StockBalance, InventoryMovement, kardex, ajustes y transferencias. |
| `SalesModule` | Venta, detalle, totales, pagos iniciales, confirmacion e idempotencia. |
| `PaymentsModule` | PaymentMethod, Payment, Receivable y ReceivablePayment. |
| `ElectronicDocumentsModule` | ElectronicDocument, estados, XML/RIDE y jobs SRI reales futuros. |
| `CreditNotesModule` | Nota total/parcial, limites acreditables, stock por devolucion fisica. |
| `StorageModule` | MinIO/S3, URLs firmadas, cuotas, validacion y limpieza asincronica. |
| `AuditModule` | AuditLog para acciones administrativas y operaciones sensibles. |
| `HealthModule` | Health checks de API, DB, Redis y storage. |

## Separacion interna por modulo

Cada modulo NestJS debe mantener:

- `*.controller.ts`: REST y OpenAPI.
- `*.service.ts`: casos de uso y transacciones.
- `*.repository.ts` o Prisma adapter cuando aporte claridad.
- `dto/`: requests/responses.
- `policies/`: permisos y alcance.
- `tests/`: unit e integration del modulo.

## Dependencias permitidas

- API puede depender de `packages/domain`, `packages/database`, `packages/contracts` y `packages/config`.
- Worker puede depender de los mismos paquetes que API, pero no de controladores.
- Web puede depender de `packages/ui`, `packages/contracts` y `packages/config` cliente.
- `packages/domain` no depende de Nest, Prisma ni React.

## Modulos frontend

| Area | Vistas futuras |
| --- | --- |
| Organizacion | Tenants internos, empresas, sucursales, bodegas, cajas, puntos de emision. |
| Catalogo | Categorias, subcategorias, items, imagenes, impuestos. |
| Inventario | Existencias, kardex, ingresos, ajustes, transferencias. |
| Ventas | POS, ventas, notas de venta, facturas, pagos, documentos. |
| Notas de credito | Busqueda de factura, nota total/parcial, devolucion y autorizacion. |
| Seguridad | Usuarios, roles, permisos, alcances y auditoria. |

## Convenciones

- Todos los queries funcionales filtran por `tenantId`.
- `companyId`, `branchId`, `warehouseId` se agregan cuando corresponda.
- Los nombres de estados y enums viven en `packages/domain`.
- Los DTOs no exponen campos internos como `objectKey` cuando se debe usar URL firmada.
