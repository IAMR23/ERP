# Estrategia de almacenamiento

## Principio

PostgreSQL guarda metadatos y relaciones. Los binarios viven en almacenamiento compatible con S3.

## Desarrollo y produccion

- Desarrollo: MinIO.
- Produccion: S3 compatible.
- URLs firmadas para lectura/escritura cuando corresponda.
- Buckets separados por ambiente.
- Prefijos por tenant y tipo de recurso.

## Objetos

| Recurso | Ubicacion | Comentario |
| --- | --- | --- |
| Imagen original de item | S3/MinIO | `CatalogItemImage.objectKey`. |
| Miniaturas | S3/MinIO | Generadas por worker. |
| XML electronico | S3/MinIO | `ElectronicDocument.xmlObjectKey`. |
| RIDE/PDF | S3/MinIO | `ElectronicDocument.rideObjectKey`. |
| Logos de empresa | S3/MinIO | Referencia desde `Company.logoObjectKey`. |

## Validacion de imagenes

- Validar extension y MIME real.
- Permitir JPEG, PNG y WebP.
- Tamano maximo configurable por tenant/plan.
- Leer dimensiones reales.
- Normalizar nombres internos con UUID.
- Optimizar y generar miniaturas en worker.
- Rechazar archivos sospechosos o corruptos.

## Cuotas

- Medir `sizeBytes` por tenant.
- Reservar cuota antes de confirmar carga grande.
- Liberar cuota solo cuando el objeto sea eliminado con exito.
- Reportar consumo por tipo de objeto.

## Eliminacion

- La eliminacion fisica se ejecuta por job.
- No se elimina un objeto ligado a registros historicos.
- Para reemplazos, marcar objeto anterior como no activo y limpiar solo si no tiene referencias.
- Las fallas de limpieza se reintentan y quedan auditadas.
