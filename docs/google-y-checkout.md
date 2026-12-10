# Activación de Google y medición del checkout

## Google Analytics 4

En Google Analytics, abrir **Administrar → Recogida y modificación de datos → Flujos de datos → Tienda web**. Copiar el **ID de medición** que empieza con `G-`. La URL del flujo es `https://www.marianelavieira.com`.

El contenedor de Google Tag Manager compartido tiene como destino la propiedad `G-MGFDKT8L7M`. Ese destino ya está configurado para el frontend. La web carga la etiqueta directa de GA4 solo en el dominio de la tienda y después del consentimiento. Para pruebas de integración con una propiedad separada, se puede establecer `VITE_GA4_MEASUREMENT_ID` en el entorno Preview y reconstruir el frontend. Mantener desactivada la Medición mejorada si se usa la instrumentación directa para evitar vistas repetidas y recolección automática de datos innecesarios.

### Eventos que mide el frontend

Con consentimiento analítico, la tienda envía `view_item_list`, `select_item`, `view_item`, `add_to_cart`, `remove_from_cart`, `view_cart` y `begin_checkout`. La tienda no transmite correos, teléfonos, direcciones ni entradas de búsqueda. Cuando hay consentimiento, agrega el identificador seudónimo de GA4 al carrito para vincular los eventos de Shopify.

### Pasos de envío y pago en Shopify

En **Configuración → Eventos de clientes**, agregar un pixel personalizado de análisis. Usar el mismo ID público en [el pixel de checkout](../scripts/integrations/shopify-checkout-pixel.js). Verificar con Shopify Pixel Helper que solo se activen `add_shipping_info` y `add_payment_info` con consentimiento. Si existe otra integración que mide esos mismos pasos, revisar deduplicación antes de activar el pixel.

### Compra confirmada

1. En el flujo de datos Web de GA4, abrir **Secretos de API de Measurement Protocol** y crear un secreto para compras del servidor. Guardarlo como `GA4_MEASUREMENT_PROTOCOL_SECRET` en Vercel.
2. Configurar en Shopify un webhook JSON para **Pago de pedido** (`orders/paid`) dirigido a `https://www.marianelavieira.com/api/shopify/order-paid`. Guardar su secreto de firma correspondiente como `SHOPIFY_ANALYTICS_WEBHOOK_SECRET` en Vercel. Ambos secretos se guardan como variables privadas del servidor.
3. Probar la firma y un pedido pagado en un entorno autorizado, el informe de tiempo real y el ID de transacción. El servidor deduplica para GA4 con el mismo `transaction_id` y cliente analítico si Shopify reintenta. Un navegador que llega a la página de confirmación y un pedido pendiente de cobro no generan `purchase`. Verificar con una orden de referencia que otro pixel tampoco envía la compra al mismo GA4.

## Search Console y Merchant Center

1. En Search Console, crear una propiedad **Dominio** para `marianelavieira.com` si tienes acceso DNS. Si prefieres una propiedad **Prefijo de URL**, usar `https://www.marianelavieira.com/` y agregar el contenido de la etiqueta de verificación a la variable `GOOGLE_SITE_VERIFICATION` en Vercel. Esta rama ya inserta esa etiqueta en el HTML inicial.
2. Tras publicar la web aprobada, enviar `https://www.marianelavieira.com/sitemap.xml` e inspeccionar una ficha, una categoría y la boutique en Search Console. Comprobar cuál URL eligió Google como canónica y si hubo errores de rastreo.
3. En Merchant Center, verificar el dominio y configurar una fuente de datos de productos con `https://www.marianelavieira.com/merchant-feed.xml`. Elegir Perú y PEN. Comparar precio, stock y enlace de variante por producto.
4. Configurar las condiciones de entrega que coincidan con el checkout. La política de devolución en Perú es de 14 días y exige la prenda en su estado original. La tarifa gratis desde S/ 159 es para Lima Metropolitana. Shopify limita ese umbral a su zona Lima Metropolitana y conserva S/ 14 para provincias y Callao. Validar en Merchant Center que la tarifa de cada destino coincida con el checkout antes de activar anuncios o fichas con tarifas de envío.

- [Google Analytics](https://analytics.google.com/)
- [Google Search Console](https://search.google.com/search-console)
- [Google Merchant Center](https://merchants.google.com/)
- [Documentación de envío en Google](https://developers.google.com/search/docs/appearance/structured-data/shipping-policy)
