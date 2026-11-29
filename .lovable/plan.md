# Corregir solo los dos avisos seleccionados

## 1. Comentarios de videos
**Riesgo medio:** cualquier persona registrada puede leer todos los comentarios, incluso si el video deja de estar disponible.

Cambiar únicamente la regla de lectura: permitir comentarios de videos disponibles, los comentarios propios y la revisión del administrador. Conservar escritura, edición y borrado propios. No convertir los comentarios en privados por autor: eso ocultaría las conversaciones existentes a otros clientes.

## 2. Configuración de lotes
**Riesgo bajo de confidencialidad, alto de compatibilidad:** visitantes y personas registradas pueden consultar toda la configuración interna, incluidos bonos y pagos sugeridos. La lectura pública de tarifas y la preparación de compras consultan actualmente esa misma tabla completa.

Separar los campos necesarios para mostrar la entrega de los ajustes internos. Mantener una lectura pública limitada para las tarifas, límites de peso y opciones de entrega; reservar configuración operativa a administradores y lecturas necesarias a repartidores autorizados. Actualizar la lectura pública y la lectura utilizada al preparar una compra para que no dependan del acceso abierto a la tabla. Conservar exactamente los importes y el funcionamiento de lotes apagados.

**Autorización necesaria:** este segundo arreglo requiere ajustar la lectura de configuración utilizada por las compras y coordinar su publicación con el cierre de permisos. No modificar Stripe, cobros, pedidos existentes ni clientes. No aplicar el cierre de permisos a producción antes de que el dueño publique las lecturas compatibles: una migración afecta el sitio publicado inmediatamente.

## Orden seguro
1. Añadir pruebas aisladas de permisos y preparar las lecturas compatibles.
2. Comprobar comentarios visibles, configuración pública limitada y configuración interna protegida, sin pagos reales.
3. El dueño publica las lecturas compatibles. Después se aplica la migración de cierre de permisos y se comprueban ambos avisos.
4. Marcar como corregido únicamente cada aviso cuya protección esté aplicada y verificada; no ignorar ni modificar ningún otro aviso.

## Límites
Solo estos dos avisos. Sin cambios de precios, productos, fotos, clientes, cuentas Stripe o pedidos existentes. Sin publicación automática. Si no se autoriza la coordinación del segundo arreglo, dejarlo pendiente y no cerrar permisos a ciegas.

## Detalles técnicos
Migración limitada de políticas de `reel_comments` y `delivery_block_settings`; proyección pública estricta de configuración comercial mediante función de lectura o vista con permisos específicos, sin exposición de campos operativos. Mantener control administrativo por `has_role` y acceso necesario del repartidor mediante reglas existentes. Pruebas de permisos en base desechable, no escrituras de prueba en producción.