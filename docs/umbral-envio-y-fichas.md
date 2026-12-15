# Envío con cupón y datos de las fichas

Base de producción revisada: `96db31c`. La rama incluye un conjunto revisable de datos, preparado para aplicar en el Admin de Shopify tras autorización. Precios, variantes, tarifas, newsletter y checkout conservan su configuración actual.

## Datos de producto preparados

- **Triángulo, Aurora y Luna.** Tejido principal de Lycra brasileña, composición 85 % poliamida y 15 % elastano, y forro brasileño completo. Son datos proporcionados por el comerciante. Los formatos de texto de Shopify ya son compatibles con la ficha y con el atributo `material` del feed.
- **Vestido Hilo Algodón 100 %.** El material se deja pendiente, según la última indicación. Su ficha conserva el contenido actual. La propuesta añade textos descriptivos a sus tres fotos.
- **Protección UV.** Está pendiente la ficha del tejido exacto de Rosset. La propuesta elimina únicamente «con protección UV» de la descripción de Triángulo, donde ya se ve en producción. El resto de la descripción se conserva.
- **Fotografías.** Hay 25 textos alternativos asociados a archivos identificados por ID y URL en `datos-fichas-shopify.json`. Los textos describen lo visible en cada foto. Dos imágenes principales están asociadas a varios colores en Shopify y muestran una sola variante visual. Revisar esas asociaciones por separado si se quiere una imagen distinta al seleccionar cada color.
- **Campos que faltan.** Triángulo, Aurora y Luna aún necesitan datos confirmados por talla, medidas y calce. Confirmar cobertura, copas, soporte, cuidados y clasificación comercial cuando se disponga de cada ficha. El vestido necesita confirmación de tejido y medidas. En ninguna prenda se propone un grado UV, resistencia al cloro ni certificación adicional.

Para aplicar, volver a consultar los productos y confirmar que coincidan los ID, URLs y textos actuales. Crear solo las definiciones de metacampo que falten, con lectura pública en Storefront. Aplicar los campos y textos alternativos desde Shopify, y revisar la descripción de Triángulo antes de recortar la afirmación UV. Confirmar que el catálogo, las fichas y el feed reciban los datos. Las imágenes y los precios se conservan.

## Qué cobra Shopify hoy

Verifiqué el plan **Basic** y el perfil general. La zona **Lima Metropolitana** tiene una tarifa de S/ 14 y otra de S/ 0 condicionada a un precio mínimo de S/ 159. La zona **Provincias y Callao** muestra S/ 14. La lista completa de descuentos activos devolvió tres descuentos básicos por código, incluidos dos de bienvenida. Ninguno admite combinación con descuentos de envío. Los dos de bienvenida son del 10 %, tienen límite de un uso y una vez por cliente. No hay una app de envío instalada en la lista consultada.

| Caso | Evidencia actual | Resultado observado |
|---|---|---|
| Lima, S/ 158.99 antes del descuento | El catálogo activo no tiene una prenda ni suma de prendas a ese importe. La regla activa empieza en S/ 159. El precio real inferior más cercano es S/ 129. | La cotización real de S/ 129 devuelve envío S/ 14. S/ 158.99 queda pendiente como prueba exacta. |
| Lima, S/ 159 sin cupón | Cotización real del motor de entrega de Shopify. | S/ 0 de envío, total S/ 159. |
| Lima, S/ 159 con cupón de 10 % vigente | Comprobación real anterior con código de prueba. | Pedido S/ 143.10, envío S/ 14. El objetivo es S/ 0. Queda pendiente repetirlo con un código de prueba vigente tras el cambio. |
| Arequipa, S/ 159 | Cotización real sin cupón. Perfil aplicable verificado en Admin. | S/ 14 de envío, total S/ 173. Falta repetir con el código válido y comprobar que siga en S/ 14. |
| Lima, S/ 159 con cupón inválido | Cotización real con código inexistente. | El código se rechaza y el envío queda en S/ 0, porque el subtotal sigue en S/ 159. No se consumió un cupón para probar el caso de un código usado. |

### Alternativa compatible con Basic, pendiente de autorización

La tarifa nativa por precio considera el subtotal después del descuento. Reducir el mínimo de la zona a S/ 143.10 también regalaría el envío a carritos sin cupón entre ese importe y S/ 159. Shopify reserva las apps privadas con Shopify Functions a Plus. La tienda Basic admite apps públicas que implementen la función correspondiente.

Una opción es **RM: Advanced Free Shipping**. El proveedor documenta una condición de subtotal antes de descuentos y filtros por provincia y tarifa. La ficha vigente en Shopify App Store muestra **US$ 9.90 al mes** y el proveedor indica siete días de prueba. La compatibilidad con esta tienda sigue sujeta a una prueba acotada.

1. Autorizar la app, sus permisos y el posible cobro de la suscripción antes de instalarla. Revisar con el proveedor que el filtro para la provincia de Lima distinga Callao y las demás zonas existentes.
2. Preparar una regla automática del 100 % para la tarifa estándar de la zona **Lima Metropolitana**, con subtotal de prendas de **S/ 159 antes de descuentos**. Restringir inicialmente la prueba a una cuenta de prueba con etiqueta, según la guía del proveedor.
3. En la fase autorizada, permitir solo al cupón de bienvenida combinarse con el descuento de envío. Aplicar esta configuración tanto al emisor como a los cupones activos de bienvenida. Conservar el código, el segmento de primera compra, el porcentaje y el límite de uso. La cuenta conserva un solo código visible.
4. Probar el cupón elegible, inválido y usado en el checkout, los dos lados del umbral y los destinos de provincias y Callao. Probar S/ 158.99 con una variante temporal en un entorno de prueba, sin modificar precios del catálogo público. Confirmar que los otros descuentos conserven su configuración.
5. Si la prueba pasa, retirar la etiqueta de prueba con aprobación. Si falla, dejar vigente la tarifa nativa, desactivar la regla nueva y revertir únicamente el permiso de combinación añadido.

[App y precio](https://apps.shopify.com/better-free-shipping) · [Subtotal antes del cupón](https://advancedfreeshipping.com/guides/keep-free-shipping-with-discount-codes) · [Combinaciones de Shopify](https://help.shopify.com/en/manual/discounts/discount-combinations) · [Requisitos para Shopify Functions](https://shopify.dev/docs/apps/build/functions)

## Verificaciones de la propuesta

- Compilación, TypeScript y ESLint correctos. Prueba de Chromium con las cuatro fichas a 390 y 1440 px. Triángulo, Aurora y Luna muestran tejido, forro y composición con datos de muestra. La ficha y los datos estructurados del vestido no incorporan la composición pendiente.
- La muestra conserva 15 URLs en el sitemap y 49 entradas en el feed. Las 48 variantes de Triángulo, Aurora y Luna incluyen `g:material` con la composición confirmada. El vestido sigue sin ese campo. Los 25 textos alternativos están asociados a la imagen exacta del catálogo.
- La navegación normal desde la ficha pública hasta el checkout de Shopify devolvió HTTP 200. Las tarifas de la tabla provienen de cotizaciones reales de Shopify, excepto las filas que indican prueba anterior o pendiente. No se introdujeron datos de pago ni se creó un pedido.
