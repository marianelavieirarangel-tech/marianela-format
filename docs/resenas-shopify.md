# Reseñas de compra verificada

La compradora inicia sesión con las cuentas de cliente de Shopify desde la ficha de producto. Shopify puede ofrecer el acceso con Shop si está habilitado en la cuenta de cliente. La web comprueba con la Customer Account API que su cuenta tiene un pedido pagado y sin cancelar que contiene el producto. Un mismo perfil puede enviar una reseña por producto. El enlace **Mis pedidos en Shopify** conserva el seguimiento de los pedidos.

Las reseñas ingresan como borradores. En Shopify, abrir **Contenido → Metaobjetos → Reseña de compra verificada** y cambiar a **Activo** las reseñas que se desean publicar. El bloque muestra las últimas 30 activas, con primer nombre, fecha, estrellas y la etiqueta **Compra verificada**.

## Configuración

1. En el escaparate del canal **Headless** de Shopify, habilitar la **Customer Account API** y registrar `https://www.marianelavieira.com/api/shopify/review-callback` como URL de redirección. Seleccionar acceso de lectura a los pedidos y al perfil de la compradora. Guardar el ID del cliente en Vercel como `SHOPIFY_REVIEW_ACCOUNT_CLIENT_ID`. Para un cliente público, el servidor usa PKCE. Si el cliente está configurado como confidencial, guardar también su secreto como `SHOPIFY_REVIEW_ACCOUNT_CLIENT_SECRET`.
2. Usar una app de la tienda con permisos `read_metaobjects` y `write_metaobjects` para consultar y guardar las reseñas. Para preparar la definición la app necesita `write_metaobject_definitions`. Guardar su ID y secreto como `SHOPIFY_REVIEWS_CLIENT_ID` y `SHOPIFY_REVIEWS_CLIENT_SECRET`, o usar un token Admin existente de esa app mediante `SHOPIFY_REVIEWS_ADMIN_TOKEN`.
3. Ejecutar `node --env-file=.env.local scripts/integrations/shopify-review-definition.mjs` una vez con las credenciales privadas de esa app. La definición queda vinculada a la app que la crea.
4. Generar 32 bytes aleatorios en hexadecimal para `SHOPIFY_REVIEW_SESSION_SECRET` con `openssl rand -hex 32`. Guardar los secretos en el servidor de Vercel y desplegar. El bloque de reseñas aparece al disponer de la configuración.
5. Para comprobar la integración real, usar una cuenta de prueba con un pedido pagado autorizado y una cuenta sin pedido. Enviar una reseña, publicarla desde Shopify y verificar que solo aparece esa reseña. Probar el rechazo de un segundo envío.

[Autenticación de Customer Account API](https://shopify.dev/docs/api/customer/2026-10) · [Metaobjetos publicables](https://shopify.dev/docs/apps/build/metaobjects/use-metaobject-capabilities)
