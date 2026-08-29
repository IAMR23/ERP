# Migracion visual desde Mascotaurbana

## Referencia analizada

Se reviso `C:\xampp\htdocs\mascotaurbana` en modo solo lectura. Se identificaron:

- CSS publico en `style.css`.
- Login en `app/login/login.css` y cabecera relacionada.
- Layout administrativo basado en Bootstrap, Ace Admin, Font Awesome, Select2, Alertify y jqGrid.
- Navegacion lateral con modulos de inventario, ventas, facturacion, notas de credito, reportes, usuarios/permisos y sucursales.
- Tablas densas, formularios, modales/alertas, botones por accion e iconografia administrativa.

No se copia CSS antiguo ni se importan hojas existentes. La identidad se reconstruye con tokens y componentes React.

## Rasgos visuales encontrados

- Marca con encabezados fuertes y nombre visible.
- Tipografias observadas: Poppins/Inconsolata en zona publica, Century Gothic en login y fuentes tipo Helvetica/Roboto/Bootstrap en componentes administrativos.
- Paleta conceptual: neutros oscuros para navegacion, superficies blancas/grises claras, acentos naranja para CTA, azul para accion primaria, verde para exito/ventas, rojo para errores o acciones peligrosas, amarillo/naranja para advertencias.
- Bordes redondeados medios en inputs, botones y modales.
- Formularios compactos con labels cercanos y campos de ancho completo.
- Tablas administrativas con cabecera clara, filas densas y acciones por fila.
- Modales de confirmacion y alertas con overlay oscuro.
- Sidebar con grupos plegables e iconos.

## Tokens propuestos

Archivo: `packages/ui/src/styles/tokens.css`

- Colores:
  - `--color-brand`: naranja principal inspirado en el CTA historico.
  - `--color-primary`: azul administrativo para acciones principales.
  - `--color-success`: verde para confirmaciones.
  - `--color-danger`: rojo para rechazos/anulaciones.
  - `--color-warning`: amarillo/naranja para advertencias.
  - `--color-sidebar-bg`: gris casi negro.
  - `--color-surface`: blanco.
  - `--color-surface-muted`: gris claro.
  - `--color-border`: gris suave.
  - `--color-text`: gris muy oscuro.
  - `--color-text-muted`: gris medio.
- Tipografia:
  - `--font-sans`: Inter o system UI para administracion.
  - `--font-brand`: Poppins para marca y titulos especiales.
  - `--font-mono`: familia mono solo para codigos, secuenciales y claves.
- Espaciado:
  - Escala 4, 8, 12, 16, 20, 24, 32, 40.
- Bordes:
  - Radios 4, 6, 8, 999 para avatar/circulos.
- Sombras:
  - `--shadow-sm`, `--shadow-md`, `--shadow-overlay`.
- Estados:
  - Hover, focus, disabled, loading, selected y destructive.

## Estructura CSS propuesta

```text
packages/ui/src/styles/
  tokens.css
  base.css
  layout.css
  components/
    buttons.css
    forms.css
    tables.css
    modals.css
    sidebar.css
    headers.css
    cards.css
    alerts.css
  utilities.css
```

## Responsabilidad por archivo

- `tokens.css`: variables globales, colores, tipografia, espaciado, radios, sombras y z-index.
- `base.css`: reset, body, links, focus visible, seleccion, scrollbar basica.
- `layout.css`: app shell, sidebar, topbar, content, grids, page headers.
- `components/buttons.css`: variantes primary, secondary, success, danger, ghost, icon.
- `components/forms.css`: input, select, textarea, checkbox, switch, validation messages.
- `components/tables.css`: tablas densas, sticky header, acciones por fila, estados vacios.
- `components/modals.css`: overlay, dialog, header, body, footer.
- `components/sidebar.css`: grupos, items, colapso, iconos, item activo.
- `components/headers.css`: navbar, breadcrumbs, page toolbar.
- `components/cards.css`: tarjetas de entidad y resumen, radio maximo 8px.
- `components/alerts.css`: success, warning, danger, info.
- `utilities.css`: helpers pequenos y documentados.

## Componentes visuales a recrear

- AppShell administrativo con sidebar plegable.
- Topbar con usuario, empresa/sucursal actual y salida.
- Tabla de datos con filtros, busqueda y acciones.
- Formularios en modal para CRUD.
- ConfirmDialog para acciones sensibles.
- Badge de estado.
- MonetaryInput, TaxRateSelect y EntityScopePicker.
- Upload de imagenes con preview y estado asincronico.

## Codigo que no debe copiarse

- CSS literal de `style.css`, `login.css`, Ace, Bootstrap, jqGrid o Alertify.
- Selectores, layouts o bloques completos del sistema PHP.
- JS de navegacion, formularios o fetch.
- Assets, logos, imagenes, certificados y credenciales.

## Criterio de exito

La UI nueva debe sentirse familiar para usuarios actuales por estructura, densidad, jerarquia visual y colores conceptuales, pero debe ser profesional, consistente, accesible y mantenible en React.
