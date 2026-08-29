# Estrategia de pruebas

## Herramientas

- Vitest para unit tests.
- Supertest para API integration/e2e de NestJS.
- Playwright para flujos web.
- Prisma con PostgreSQL real en test integration.
- Docker Compose para dependencias locales.

## Piramide

- Unit: reglas puras en `packages/domain`, calculos de totales, impuestos, saldos y limites.
- Integration: servicios NestJS con Prisma, transacciones, tenancy y permisos.
- Contract: OpenAPI y DTOs.
- E2E: flujos criticos con Playwright.

## Casos criticos

### Ventas

- Venta con varios items.
- Venta mixta producto + servicio.
- Producto descuenta stock; servicio no.
- Snapshots no cambian al modificar catalogo.
- Confirmacion idempotente no duplica stock.
- Pago total y pago parcial.

### Notas de credito

- Nota total cambia venta a `CREDITED`.
- Nota parcial cambia venta a `PARTIALLY_CREDITED`.
- No acredita mas que saldo.
- No devuelve mas unidades que las vendidas.
- Devolucion fisica reintegra stock una sola vez.
- Ajuste financiero no mueve inventario.

### Seguridad

- Denegar sin permiso.
- Alcance por empresa/sucursal.
- Imposible leer otro tenant.
- Auditoria en cambios administrativos.

### Storage

- MIME real invalido rechazado.
- Imagen principal unica.
- Cuota por tenant.
- Limpieza asincronica segura.

## Datos de prueba

- Seeds minimos por tenant.
- Factories por modulo.
- Fixtures pequenas y sin credenciales reales.
- No reutilizar datos sensibles de Mascotaurbana.
