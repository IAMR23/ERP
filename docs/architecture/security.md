# Seguridad

## Modelo de acceso

Entidades preparadas:

- `User`
- `Role`
- `Permission`
- `UserRole`
- `RolePermission`
- `UserCompanyScope`
- `UserBranchScope`

## Permisos iniciales

- `company.create`
- `company.update`
- `branch.create`
- `catalog.view`
- `catalog.create`
- `inventory.view`
- `sale.create`
- `sale.cancel`
- `credit_note.create`
- `credit_note.approve`
- `role.manage`
- `user.manage`

## Reglas

- Denegar por defecto.
- Un usuario puede tener varios roles.
- Un rol puede tener varios permisos.
- El alcance puede limitarse por empresa y sucursal.
- Acciones administrativas se auditan.
- Guards NestJS validan autenticacion, tenant, permiso y scope.
- El frontend oculta acciones no permitidas, pero la API siempre decide.

## Tenancy

- El contexto de tenant se resuelve desde token/subdominio/configuracion aprobada.
- Todas las consultas Prisma funcionales incluyen `tenantId`.
- Relaciones cruzadas validan que ambos lados pertenezcan al mismo tenant.
- Logs y errores no exponen datos de otros tenants.

## Auditoria

`AuditLog` sugerido:

- `id`
- `tenantId`
- `actorUserId`
- `action`
- `entityType`
- `entityId`
- `before`
- `after`
- `ipAddress`
- `userAgent`
- `createdAt`

## Secretos

- Certificados y credenciales nunca se copian desde Mascotaurbana.
- Variables por ambiente, validadas en boot.
- Secretos fuera del repositorio.
- Rotacion documentada antes de produccion.
