# Instrucciones permanentes del proyecto

## Validación manual

- El usuario realizará manualmente las pruebas completas de interfaz y los recorridos como usuario final.
- Al terminar una funcionalidad, entregar una lista breve, ordenada y concreta de pruebas manuales.
- La lista debe indicar:
  - Pasos que debe seguir el usuario.
  - Datos que debe ingresar.
  - Resultado esperado.
  - Posibles efectos sobre inventario, pagos, documentos o stock cuando corresponda.

## Playwright y pruebas E2E

- Está prohibido crear, modificar o ejecutar pruebas Playwright o E2E sin autorización expresa del usuario.
- No ejecutar "pnpm test:e2e", "playwright test" ni comandos equivalentes, salvo que el usuario lo autorice explícitamente en la tarea actual.
- No interpretar una autorización anterior como autorización permanente.
- La autorización para pruebas E2E debe darse específicamente para la tarea en curso.
- Si el usuario no menciona pruebas E2E, asumir que no están autorizadas.
- No eliminar, desactivar ni modificar pruebas E2E existentes.
- No instalar herramientas adicionales de pruebas E2E.
- No afirmar que una funcionalidad pasó pruebas E2E si estas no fueron autorizadas y ejecutadas.

## Pruebas de integración

- No crear ni ejecutar pruebas de integración completas salvo que el usuario las solicite expresamente.
- No describir pruebas con mocks de Prisma, base de datos, API o servicios como pruebas de integración.
- Las pruebas con mocks deben describirse como pruebas unitarias o de servicio.
- No montar infraestructura adicional de base de datos, Docker o servicios externos únicamente para pruebas sin autorización del usuario.

## Lint

Después de realizar cambios de código:

- Ejecutar "pnpm lint".
- Corregir únicamente errores relacionados con los archivos o la funcionalidad modificada.
- No modificar archivos ajenos a la tarea para corregir advertencias antiguas.
- Si existe un error preexistente, informarlo y diferenciarlo de los cambios realizados.

No ejecutar lint para cambios exclusivamente en documentación o archivos Markdown.

## Typecheck

Después de cambios en TypeScript, React, NestJS, contratos, DTO, modelos o interfaces:

- Ejecutar "pnpm typecheck".
- Corregir errores de tipos introducidos por la tarea.
- No afirmar que los tipos están correctos si el comando no terminó exitosamente.
- Informar separadamente errores preexistentes que no estén relacionados con la tarea.

No ejecutar typecheck para cambios exclusivamente en documentación.

## Build

- Ejecutar "pnpm build" una sola vez al finalizar una funcionalidad o cambio de código relevante.
- No ejecutar repetidamente el build durante cada modificación pequeña.
- El build debe confirmar que los paquetes, API y frontend compilan.
- Corregir errores de compilación introducidos por la tarea.
- No afirmar que el build pasó si no terminó exitosamente.

No ejecutar build para cambios exclusivamente en documentación.

## Pruebas unitarias y de servicio

Crear, actualizar o ejecutar pruebas unitarias o de servicio únicamente cuando el cambio afecte:

- Reglas de negocio.
- Cálculos monetarios.
- Validaciones del backend.
- Permisos.
- Aislamiento por tenant.
- Persistencia.
- Inventario o stock.
- Transacciones.
- Manejo de errores.
- Rollback.

Cuando correspondan pruebas:

- Crear o modificar únicamente las pruebas relacionadas directamente con la funcionalidad.
- Ejecutar primero las pruebas específicas del módulo modificado.
- No crear baterías extensas de pruebas para cada funcionalidad.
- No duplicar el mismo comportamiento en múltiples pruebas.
- No crear pruebas unitarias artificiales para textos, estilos CSS o cambios exclusivamente visuales.
- Ejecutar la suite completa con "pnpm test" únicamente cuando:
  - El cambio afecte varios módulos.
  - Se modifique código compartido.
  - Exista un riesgo razonable de regresión general.
  - No sea posible ejecutar de forma segura solamente las pruebas relacionadas.

## Prisma y base de datos

Ejecutar los siguientes comandos solamente cuando cambien el esquema Prisma o las migraciones:

- "pnpm --filter @pos/database prisma:validate"
- "pnpm --filter @pos/database prisma:generate"

Además:

- Crear una nueva migración cuando cambie la estructura de la base de datos.
- No modificar migraciones ya aplicadas.
- No ejecutar validaciones de Prisma cuando la tarea no afecte Prisma ni la base de datos.

## Comandos según el tipo de cambio

### Documentación

Para cambios únicamente en Markdown, documentación o instrucciones:

- No ejecutar lint.
- No ejecutar typecheck.
- No ejecutar pruebas.
- No ejecutar build.
- No ejecutar Playwright ni E2E.

### Cambios visuales

Para cambios exclusivamente visuales, textos, presentación o CSS:

- Ejecutar "pnpm lint".
- Ejecutar "pnpm typecheck".
- Ejecutar "pnpm build" una sola vez al finalizar.
- No crear pruebas unitarias artificiales.
- No ejecutar pruebas de integración.
- No ejecutar Playwright ni E2E sin autorización expresa del usuario.

### Cambios de lógica o backend

Para cambios de lógica, API, DTO, cálculos, permisos, persistencia, inventario o transacciones:

- Ejecutar "pnpm lint".
- Ejecutar "pnpm typecheck".
- Crear o actualizar únicamente las pruebas unitarias o de servicio necesarias.
- Ejecutar las pruebas relacionadas con el módulo modificado.
- Ejecutar "pnpm build" una sola vez al finalizar.
- Ejecutar validaciones de Prisma cuando corresponda.
- No ejecutar pruebas de integración, Playwright ni E2E sin autorización expresa del usuario.

## Uso eficiente de recursos

- No ejecutar comandos que no correspondan al tipo de cambio realizado.
- No ejecutar repetidamente lint, typecheck, pruebas o build después de cada archivo modificado.
- Agrupar las validaciones y ejecutarlas cuando la implementación esté lista.
- No crear pruebas adicionales solo para aumentar cobertura.
- No instalar dependencias de pruebas sin necesidad y sin informar al usuario.
- No ampliar el alcance de la tarea para corregir problemas no relacionados.
- Priorizar las verificaciones directamente relacionadas con la funcionalidad modificada.

## Manejo de errores

- No afirmar que un comando pasó si no fue ejecutado o no terminó correctamente.
- No ocultar errores desactivando reglas, eliminando pruebas o excluyendo archivos.
- Diferenciar claramente entre:
  - Error introducido por la tarea.
  - Error preexistente.
  - Limitación del entorno.
- Si una validación no puede ejecutarse, explicar el motivo.
- No corregir problemas ajenos a la tarea sin autorización del usuario.

## Criterio de finalización

No considerar terminada una funcionalidad si:

- Solo está implementada visualmente cuando requiere backend.
- Los datos no se persisten correctamente.
- El backend no valida las reglas críticas.
- Existen botones, campos o selectores decorativos sin funcionamiento.
- Se rompen permisos o aislamiento por tenant.
- Se afecta incorrectamente inventario, stock, pagos o documentos.
- Fallan lint, typecheck, pruebas relacionadas o build cuando sean aplicables.
- Se afirma que una validación pasó sin haberla ejecutado.
- No se entrega la lista de pruebas manuales para el usuario.
