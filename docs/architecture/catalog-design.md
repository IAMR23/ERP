# Diseno de catalogo

## Jerarquia obligatoria

```text
Tipo
  Categoria
    Subcategoria
      Item
```

`Tipo` es enum:

- `PRODUCT`
- `SERVICE`

No existe tabla editable de tipos.

## Modelo

### Category

Campos minimos:

- `id`
- `tenantId`
- `type`
- `name`
- `description`
- `status`
- `createdAt`
- `updatedAt`

### Subcategory

Campos minimos:

- `id`
- `tenantId`
- `categoryId`
- `name`
- `description`
- `status`
- `createdAt`
- `updatedAt`

### CatalogItem

Campos minimos:

- `id`
- `tenantId`
- `subcategoryId`
- `name`
- `description`
- `internalCode`
- `barcode`, opcional
- `salePrice`
- `cost`
- `taxRateId`
- `status`
- `createdAt`
- `updatedAt`

El tipo se resuelve recorriendo `subcategory.category.type`.

## Reglas

- `PRODUCT` puede controlar inventario.
- `SERVICE` nunca controla inventario.
- Un servicio no genera kardex ni stock.
- Un producto inventariable necesita disponibilidad por bodega.
- Productos y servicios usados en ventas no se eliminan fisicamente.
- Desactivacion por estado para preservar historico.
- No IMEI, no series, no variantes, no combinaciones.

## Imagenes

`CatalogItemImage` guarda metadatos y `objectKey`, nunca binarios en PostgreSQL ni base64.

Reglas:

- Una imagen principal.
- Varias secundarias.
- JPEG, PNG y WebP.
- Tamano maximo configurable.
- Validacion de MIME real.
- Miniaturas y optimizacion asincronica.
- Nombres internos unicos.
- Cuotas por tenant.
- Eliminacion fisica con jobs asincronicos cuando no afecte historico.
- No borrar imagenes ligadas a registros historicos.

## API futura

- CRUD de categorias y subcategorias con filtros por tipo.
- CRUD de items con carga de imagenes mediante URLs firmadas o endpoint multipart controlado.
- Busqueda por nombre, codigo interno, codigo de barras y estado.
- Respuestas con tipo derivado, no almacenado duplicado en `CatalogItem`.
