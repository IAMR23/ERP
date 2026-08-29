# Contexto del sistema

## Objetivo

Construir un sistema administrativo SaaS comercializable para empresas ecuatorianas, con POS, inventario, ventas, pagos, documentos electronicos, notas de credito y seguridad multi-tenant. Esta fase define arquitectura y documentacion; no implementa pantallas completas, endpoints ni integracion real con el SRI.

## Alcance inicial

- Monolito modular con Node.js LTS, TypeScript strict, NestJS, React, Vite, PostgreSQL, Prisma, Redis, BullMQ, Docker Compose y pnpm workspaces.
- API REST documentada con OpenAPI.
- Frontend React que reutilizara un sistema de estilos compartido en `packages/ui`.
- Worker separado para trabajos asincronicos: imagenes, archivos, documentos electronicos y tareas de mantenimiento.
- Aislamiento por `tenantId` en toda entidad funcional.
- Soporte organizacional: Tenant, Company, Branch, Warehouse, CashRegister y EmissionPoint.

## Fuera de alcance en esta ejecucion

- No se construyen todas las pantallas.
- No se crean todos los endpoints.
- No se implementa integracion SRI ficticia.
- No se modifica `Mascotaurbana/`.
- No se copia PHP, SQL, CSS, credenciales, certificados ni assets sensibles del sistema anterior.
- No se introducen IMEI, series, variantes ni combinaciones por talla/color.

## Actores

- Super administrador SaaS: gestiona tenants, planes y soporte.
- Administrador del tenant: crea empresas, sucursales, usuarios, roles y configuraciones.
- Administrador de empresa: opera catalogo, inventario, ventas, facturacion y reportes segun alcance.
- Cajero o vendedor: registra ventas, pagos y documentos segun permisos.
- Bodeguero: registra movimientos de inventario y valida stock.
- Contador o supervisor: revisa documentos, notas de credito y auditoria.
- Sistemas externos: SRI, correo, almacenamiento S3 compatible y pasarela de pagos futura.

## Principios

- Denegar por defecto en seguridad.
- Inmutabilidad para ventas confirmadas, documentos electronicos, kardex y notas autorizadas.
- Transacciones para venta, detalles, pagos iniciales, stock y documentos relacionados.
- Idempotencia en operaciones que pueden repetirse por reintentos.
- Separacion conceptual entre venta comercial y documento electronico.
- Borrado logico mediante estado para entidades usadas historicamente.
- Diseno modular listo para crecer sin partir temprano a microservicios.

## Contexto C4

```mermaid
flowchart LR
  User[Usuarios administrativos y POS] --> Web[Web React]
  Web --> Api[NestJS REST API]
  Api --> Db[(PostgreSQL)]
  Api --> Redis[(Redis)]
  Api --> S3[(MinIO dev / S3 prod)]
  Api --> Queue[BullMQ]
  Worker[Worker NestJS] --> Queue
  Worker --> Db
  Worker --> S3
  Worker --> Sri[SRI real futuro]
  Worker --> Mail[Mailpit dev / SMTP prod]
```

## Referencia Mascotaurbana

`Mascotaurbana` se usa solo como referencia de lectura. Se identificaron flujos de empresas, sucursales, articulos, categorias, inventario, stock, kardex, ventas, facturacion, notas de credito, permisos, reportes y una navegacion administrativa basada en sidebar, tablas densas, formularios y modales. Esa identidad funcional y visual se reconstruira con React, tokens CSS y componentes mantenibles, sin dependencias ni copia literal.
