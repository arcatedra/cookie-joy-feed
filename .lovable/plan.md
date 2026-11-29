# Acelerar únicamente el Supermercado

## Medición y causa
- No hay lecturas de rendimiento de visitantes para `/supermercado` en los últimos siete días; no se puede afirmar un tiempo habitual de producción.
- En una carga local de la vista previa: el título apareció a los **14,4 segundos**, con la respuesta inicial a los **12,9 segundos**. Estos tiempos incluyen el entorno de desarrollo y no representan una puntuación del sitio publicado.
- La página espera todos los productos, prepara los enlaces de todas sus fotos y genera **1.298 tarjetas** de una vez. Las fotos ya tienen carga diferida, pero se solicitan los originales, no miniaturas.
- Se iniciaron 45 solicitudes de fotos sin desplazarse. Algunas tardaron hasta 1,6 segundos; el navegador no informa el peso transferido de todas las fotos externas.
- La consulta principal de productos tarda unos 24 ms de media en la base de datos: no hay indicios de que requiera cambiar tablas o índices. El trabajo completo previo a mostrar la página y las fotos originales son los objetivos de la mejora.

## Cambios propuestos
1. Mostrar la página sin esperar las fotos ni todas las tarjetas. Cargar productos por categoría y por páginas al acercarse con el scroll, tanto vertical como horizontal; conservar los filtros y la búsqueda completa.
2. Mantener únicamente la información ligera necesaria para identificar productos y conservar el carrito actual. Preparar enlaces de fotos solo para los productos que se van a mostrar, sin cambiar compras ni cobros.
3. Reutilizar el catálogo consultado durante cinco minutos y actualizarlo al vencer ese plazo. No guardar precios indefinidamente ni compartir datos privados.
4. Servir miniaturas comprimidas WebP donde el servicio de imágenes lo permita, con carga diferida y dimensiones estables. Mantener originales, etiquetas y créditos intactos. Comprobar primero la disponibilidad del servicio; si exige un servicio de pago o convertir masivamente las fotos, parar e informar, sin contratar ni rehacer fotos.
5. Mostrar esqueletos temporales con las mismas dimensiones de las tarjetas, sin cambiar el diseño final.

## Alcance y trabajo
Trabajo mediano: lectura pública del catálogo, página del Supermercado, utilidad de miniaturas y pruebas pequeñas, más documentación. Requiere varios archivos, por eso se solicita aprobación antes de implementar. No incluye buscar ni generar fotos nuevas ni revisar producto por producto. No puedo dar un coste exacto en créditos por adelantado.

## Verificación breve
Una comprobación final en computadora y celular: carga inicial, scroll entre categorías, filtro, búsqueda de un producto de una categoría aún no cargada, fotos y regreso a la página usando la caché. Comparar tarjetas iniciales y tiempos con la medición local, sin prometer resultados de producción. Ejecutar las pruebas específicas de paginación y caché, sin pruebas de pagos.

## No cambiar
Precios, filas del catálogo, fotos originales, clientes, permisos, diseño final, carrito, checkout, Stripe, entrega, propinas ni otras páginas. Sin migraciones y sin publicar.

## Detalles técnicos
Consultas del Supermercado separadas de las lecturas existentes de otras tiendas, usando el cliente público y sus permisos actuales. TanStack Query para caché y carga inicial; IntersectionObserver para páginas próximas al área visible. Respuestas serializables y orden estable por `orden` e `id`, sin truncar el catálogo por límites de filas. Transformación de imágenes administrada, sin procesadores nativos incompatibles ni descargas de URLs arbitrarias.