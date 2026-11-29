# Supermercado: apertura rápida

## Causa comprobada
Supermercado espera todos los productos y sus enlaces de fotos antes de mostrar la página. Tiendas muestra su página mientras obtiene los resultados. La medición anterior del Supermercado fue de 14,4 segundos y 1.298 tarjetas; la consulta principal promedia ahora 23 ms. El retraso no se explica solo por la base de datos.

## Cambios propuestos
- Mostrar inmediatamente el encabezado y espacios de carga con las mismas medidas que las tarjetas actuales.
- Obtener primero una parte pequeña del catálogo; cargar más productos por categoría al acercarse a ellos al desplazarse.
- Conservar búsqueda, categorías, ofertas y más vendidos sobre todo el catálogo, sin omitir productos por la carga parcial.
- Guardar temporalmente las lecturas para que volver al Supermercado no repita toda la espera. Refrescar el catálogo para no conservar precios antiguos indefinidamente.
- Mantener las fotos actuales y cargar solo las necesarias. Las miniaturas WebP del proveedor no están habilitadas; esta mejora no dependerá de ellas ni requerirá rehacer fotos o cambiar el plan de Supabase.

## Límites
Solo rendimiento del Supermercado. No modificar Tiendas, productos, precios, fotos guardadas, clientes, permisos, carrito, checkout ni Stripe. Sin migraciones ni publicación. “Y todo lo demás” se interpreta como conservar el resto funcionando, no rehacer otras secciones.

## Verificación breve
Una comparación de apertura antes/después y un recorrido en vista previa: entrada, desplazamiento, categoría y búsqueda. Confirmar que las imágenes cargan y que no se pierden productos. No probar pagos ni prometer tiempos idénticos en todas las conexiones.

## Detalles técnicos
Lecturas públicas acotadas y ordenadas, separadas de getPublicStore para no alterar otras tiendas. TanStack Query para caché y deduplicación, límites de carga con Suspense y observación de visibilidad. Conservar los permisos públicos actuales y la forma de los datos que usa el carrito. Documentar la separación de lecturas en AGENTS.md.
