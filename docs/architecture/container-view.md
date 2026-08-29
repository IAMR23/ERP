# Vista de contenedores

## Monorepo propuesto

```text
apps/
  web/
  api/
  worker/
packages/
  domain/
  database/
  contracts/
  ui/
  config/
infra/
  docker/
docs/
  architecture/
  adr/
Mascotaurbana/
  solo lectura, referencia funcional y visual
```

## Contenedores

| Contenedor | Stack | Responsabilidad |
| --- | --- | --- |
| `apps/web` | React, TypeScript, Vite | UI administrativa/POS, consumo REST, validacion cliente, accesibilidad y componentes de `packages/ui`. |
| `apps/api` | NestJS, TypeScript strict | REST API, OpenAPI, autenticacion, autorizacion, reglas de dominio, transacciones Prisma. |
| `apps/worker` | NestJS, BullMQ | Jobs asincronicos: imagenes, archivos, envio/autorizacion SRI real futuro, limpieza segura, correos. |
| `packages/domain` | TypeScript | Tipos, enums, value objects, reglas puras y contratos de dominio sin dependencia Nest. |
| `packages/database` | Prisma | Schema, migraciones, seed controlado y cliente Prisma compartido. |
| `packages/contracts` | OpenAPI/Zod opcional | DTOs compartidos, schemas de requests/responses y clientes generados. |
| `packages/ui` | React/CSS | Componentes, tokens, base, layout, utilities y patrones visuales. |
| `packages/config` | TypeScript | Carga y validacion de env vars por app. |

## Infraestructura local

Docker Compose contempla:

- `web`
- `api`
- `worker`
- `postgres`
- `redis`
- `minio`
- `mailpit`

`Mascotaurbana` no se incluye como servicio ni dependencia.

## Comunicacion

- Web llama a API por REST.
- API persiste con Prisma/PostgreSQL.
- API usa Redis/BullMQ para trabajos que no deben bloquear requests.
- Worker consume colas e interactua con PostgreSQL, S3 compatible y servicios externos.
- OpenAPI se genera desde NestJS para documentacion y contrato.

## Reglas de despliegue

- Dockerfiles multi-stage separados para `web`, `api` y `worker`.
- Imagenes pequeñas: instalacion pnpm, build, pruning y runtime sin dev dependencies.
- Migraciones Prisma ejecutadas como paso controlado de release, no implicitamente en cada arranque.
- Variables de entorno validadas al boot con schema compartido.
