# Estrategia Docker

## Servicios Compose

```text
web
api
worker
postgres
redis
minio
mailpit
```

No se agrega `Mascotaurbana`.

## Dockerfile multi-stage

Patron por app:

1. `base`: Node.js LTS, corepack, pnpm.
2. `deps`: instalar dependencias del workspace con lockfile.
3. `build`: compilar app y paquetes necesarios.
4. `runtime`: copiar artefactos minimos y ejecutar usuario no root.

## PostgreSQL

- Base por ambiente.
- Migraciones Prisma versionadas.
- Backups y restore documentados antes de produccion.
- Healthcheck en Compose.

## Redis y BullMQ

- Redis local para colas y cache.
- BullMQ con colas separadas: `images`, `electronic-documents`, `storage-cleanup`, `mail`.
- Jobs idempotentes con reintentos y backoff.

## MinIO

- Bucket local inicializado por script.
- Credenciales solo de desarrollo.
- Politicas por bucket y URLs firmadas desde API.

## Mailpit

- Captura correos de desarrollo.
- No enviar correos reales en local por defecto.
