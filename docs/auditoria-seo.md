# Auditoría e implementación SEO de Marianela Vieira

Fecha de la prueba en Lima 9 de diciembre de 2026. Alcance en el frontend personalizado y su integración Storefront con Shopify. Esta rama se preparó para revisión en un entorno separado de producción.

## Diagnóstico y correcciones

| Gravedad | Evidencia comprobada antes | Corrección y resultado en la vista de prueba |
| --- | --- | --- |
| Crítica | La portada y las rutas de producto devolvían un documento de 3.809 bytes con el título global y `<div id="root"></div>`. El catálogo se consultaba en `useEffect` tras descargar JavaScript. Solicitudes con user-agents Mozilla, Googlebot y bingbot recibieron 200 con el mismo tamaño. | React y Vite se mantienen. El servidor consulta el catálogo público y renderiza la misma aplicación que luego hidrata el navegador. La respuesta contiene H1, imágenes, navegación, precio, descripción y disponibilidad en la ficha. Se comprobó con JavaScript desactivado. |
| Alta | `/robots.txt`, `/sitemap.xml`, `/merchant-feed.xml` y una URL inexistente respondían 200 con el HTML genérico. | Robots sirve texto plano y enlaza al sitemap. El sitemap y el feed sirven XML generado desde Shopify. Una URL inexistente devuelve 404 y una falla de catálogo devuelve 503, sin presentar el inventario como vacío. |
| Alta | Las fichas compartían metadatos. La canonical declaraba el dominio sin `www`, que redirige permanentemente a `www`. Los cards de producto dependían de eventos de clic. | Canonical absoluta en el dominio final, título y descripción por ruta, preferencias SEO de Shopify cuando existen, Open Graph, Twitter Cards y enlaces HTML. Las rutas antiguas por ID y los prefijos alternativos de categorías redirigen con 308 al URL canónico. |
| Alta | La interfaz ofrecía tallas y colores, pero el carrito enviaba por defecto el ID de la primera variante. | La selección se cruza con talla, color y stock de Shopify. El carrito envía esa variante y conserva el precio seleccionado. En una ficha agotada no se ofrece agregar al carrito. Se mantienen el endpoint y el checkout de Shopify. |
| Media | El hero pedía la imagen de 1.920 px también en celular. La segunda imagen del carrusel devolvió HTTP 402 desde Imgix. La imagen principal de viajes pesaba 4.679.540 bytes. | Imágenes responsivas, carga prioritaria del hero, segunda foto alojada en Shopify y diferida. Se optimizó la foto de viajes en WebP a 221.722 bytes, una reducción del 95,3 %. Carrito, búsqueda y favoritos se cargan cuando se abren. |
| Media | Tallaje, ubicaciones y políticas impedían una lectura contextual desde las fichas. La página de la tienda física tenía `noindex`. | La boutique ahora tiene datos de negocio local con la dirección y los horarios que ya publica la marca. Se agregó un enlace al lugar que usa el mapa existente. Las fichas enlazan a su colección, a los envíos y a modelos relacionados. La guía de tallas incluye instrucciones y enlaces comerciales. |
| Media | Había dos plazos de devolución publicados. La cabecera indica 30 días y la política de reembolsos indica 14 días. | Se documentó la discrepancia. La política estructurada de devolución y las tarifas de envío quedan pendientes de datos confirmados para que el feed, la ficha y el checkout coincidan. |

Los user-agents simulados confirman que el servidor entregaba el documento vacío en la muestra. La aceptación de solicitudes emitidas por rastreadores verificados y el estado de indexación requieren Search Console, Bing Webmaster Tools o logs del proveedor. El nuevo servidor entrega la misma respuesta comercial a visitantes y rastreadores.

## Arquitectura publicada en la rama

- `src/entry-server.tsx`, `src/main.tsx` y `src/App.tsx` comparten el catálogo y el renderizado de React. Las preferencias del dispositivo se cargan después de hidratar.
- `api/shopify/products.js` pagina productos y variantes publicados y consulta datos de SEO, fotos, tallas, colores, precios, SKU cuando existe y stock. Usa una caché de 60 segundos. La disponibilidad final la valida Shopify al comprar.
- `src/lib/seo.ts`, `src/lib/structured-data.ts`, `public/robots.txt` y `server/storefront.js` unifican canonical, reglas de indexación, redirecciones, estados HTTP, XML y JSON-LD. Las colecciones vacías se mantienen navegables con `noindex` y quedan fuera del sitemap.
- `scripts/build-vercel.mjs` y `vercel.json` empaquetan JS, CSS, recursos estáticos y funciones en Build Output API. `scripts/preview.mjs` permite ejecutar esa salida antes de publicar. Se conservaron las rutas públicas de las funciones de Shopify y sus alias con extensión `.js`.
- `src/lib/variants.ts`, `ProductDetail.tsx` y `QuickAddModal.tsx` usan la variante seleccionada. `FeaturedProducts.tsx` y `CategoryProducts.tsx` conservan las acciones de los cards y exponen los enlaces rastreables.
- `src/lib/analytics.ts` y `CookiePreferences.tsx` registran eventos de navegación y carrito solo con consentimiento y un ID GA4 configurado. `Hero.tsx`, `GroupTripsPage.tsx` e `images.ts` ajustan las imágenes y su prioridad.

## Resultados y pruebas

| Prueba | Producción antes | Vista de prueba después |
| --- | --- | --- |
| Portada sin JavaScript | H1 ausente | Un H1 y catálogo renderizado |
| Ficha del Bikini Triángulo | HTML general, URL por ID | Un H1, descripción, precio, disponibilidad, imágenes y enlaces en el HTML |
| Rutas inválidas | 200 HTML general | 404 con `noindex` |
| Sitemap | 200 HTML general | 14 URL públicas canónicas en el catálogo de prueba |
| Feed | 200 HTML general | 21 variantes en PEN de 4 productos publicados |
| Redirecciones | Varios prefijos y IDs respondían con la app general | 308 de categorías antiguas y fichas por ID hacia su ruta canónica |
| Principal móvil, recursos | Cloudinary 1.920 px, 218.174 bytes en la muestra | Cloudinary 480 px, 20.234 bytes en la muestra. La versión de 1.024 px para pantallas de mayor densidad transfirió 67.964 bytes |
| Viajes | JPEG 4.679.540 bytes | WebP 221.722 bytes |

Una corrida exploratoria de Chromium comparó producción con vista local, ambas con recursos externos recuperados a través del proxy verificado del entorno. Los resultados dependen de la red, el tamaño de pantalla, la carga y la infraestructura. Sirven como datos de laboratorio.

| Pantalla | LCP de producción | LCP vista local | CLS de producción | CLS vista local |
| --- | ---: | ---: | ---: | ---: |
| 390 px | 2,456 s | 1,448 s | 0,0037 | 0 |
| 1.440 px | 1,960 s | 1,540 s | 0,0168 | 0,0165 |

- Pasaron compilación, TypeScript y ESLint.
- Chromium confirmó navegación por enlaces HTML sin JavaScript a 390 y 1.440 px. Con JavaScript, comprobó hidratación, elección de talla, carrito y la entrega del ID de variante al checkout simulado. La API en producción también respondió 200 con una URL de Shopify en un carrito anónimo. Esa respuesta usó el respaldo sin ID de carrito. No se ingresaron datos de pago ni se realizó un cargo.
- Se analizaron los XML y el JSON-LD. Las 21 URL del feed devolvieron fichas, con datos de oferta y moneda tomados de Shopify. Se revisaron páginas de categorías, una boutique, un enlace antiguo y un 404.
- Marcado disponible para Product, ProductGroup, Offer, Organization, OnlineStore, ClothingStore y BreadcrumbList. ClothingStore es un tipo de negocio local. No se agregaron GTIN, opiniones, calificaciones ni certificaciones.
- Quedan por medir INP de campo y puntuaciones de Lighthouse en un despliegue de revisión con un entorno estable. La muestra de laboratorio no valida Core Web Vitals reales. Se recomienda contrastar con CrUX cuando tenga volumen e inspeccionar páginas publicadas en Search Console.

## Priorización comercial en Perú

La priorización considera la intención, los productos publicados y la cobertura de venta. Los términos son hipótesis cualitativas. No hay volúmenes ni estimaciones de tráfico verificados en esta auditoría.

| Prioridad | Intención | Página o criterio |
| --- | --- | --- |
| Alta | Comprar bikinis en Lima, bikinis para mujer en Perú | `/collections/bikinis`. Tiene dos modelos publicados y enlaces a fichas con tallas, colores y precios. |
| Alta | Comprar traje de baño enterizo para mujer | `/collections/trajes-de-bano`. Tiene un modelo publicado al momento de la auditoría. |
| Alta | Ubicar una tienda de trajes de baño en Surco | `/pages/boutiques`. Dirección, teléfono publicado y cómo llegar. Validar el horario del perfil comercial con la dueña. |
| Media | Ropa de playa y prendas fuera del agua | `/collections/fuera-del-agua`. Incluye el vestido de hilo de algodón publicado. |
| Media | Cómo elegir talla, consejos de cuidado y licra brasileña | Guías existentes de talla y cuidado. Para hablar de materiales, respaldar cada afirmación en la ficha o en datos de confección del equipo. |
| Según inventario | Reductores, manga larga, con short, tallas grandes, infantil y ropa fitness | Crear colecciones específicas cuando Shopify tenga productos representativos y una descripción útil. La oferta o el inventario de estas líneas no quedaron confirmados. |
| Según evidencia | Protección UV, resistencia al cloro, prendas a medida y recomendaciones por preferencia | Requieren especificaciones o servicio verificados. Publicar guías con ejemplos reales, medidas o fichas técnicas antes de crear categorías. |

La política existente comunica envíos a todo el Perú. Arequipa, Chiclayo, Trujillo, Piura y Cusco se pueden mencionar en la página de envíos cuando existan plazos o condiciones confirmados para esos destinos. Usar la página de tienda para atención en Surco. Mostrar el recojo solo cuando la opción esté disponible en Shopify.

## Medición y configuración pendiente

1. Autorizar el despliegue y validar en Vercel con el dominio de Shopify, el token Storefront vigente y las variables ya configuradas. Antes de cambiar producción, probar el paquete de Build Output API con los endpoints de boletín, variantes, inventario, webhooks y checkout de revisión.
2. Verificar la propiedad `marianelavieira.com` en Search Console y en Bing Webmaster Tools. Enviar el sitemap e inspeccionar portada, categoría y producto. Revisar cobertura, canónicas y rastreo real.
3. Configurar `VITE_GA4_MEASUREMENT_ID` con la propiedad existente. El código deja preparados `view_item_list`, `select_item`, `view_item`, `add_to_cart`, `remove_from_cart`, `view_cart` y `begin_checkout`. Configurar los eventos del checkout Shopify mediante la integración de eventos de cliente, verificando el consentimiento y el cruce de dominios. Emitir `purchase` cuando se confirme el pago y deduplicar con el ID de transacción. Falta configurar y comprobar `add_shipping_info`, `add_payment_info` y `purchase` con una orden de prueba autorizada. GTM es opcional y no se debe añadir si duplica eventos.
4. Verificar dominio y cuenta de Merchant Center. Conectar `/merchant-feed.xml` como fuente de actualización y revisar alertas por disponibilidad, políticas y atributos de moda. Confirmar la política y tarifas reales de envío y devolución antes de publicar MerchantReturnPolicy u OfferShippingDetails. Mantener los identificadores de producto que Shopify tenga. Los GTIN ausentes requieren confirmar con fabricación si existe un identificador comercial asignado.
5. Confirmar horarios, recojo y vigencia del perfil de negocio en Google. La dirección y el teléfono provienen de las páginas públicas de la marca. El acceso externo a la ficha de Google Maps solicitó verificación en el entorno, por lo que no se validó su titularidad.
6. Si se renombra un *handle* que ya esté indexado, conservar la redirección del enlace anterior. El frontend ya redirige los IDs históricos y los prefijos antiguos, pero no importa las redirecciones personalizadas de Shopify en esta versión.

## Plan a 30, 60 y 90 días

- **30 días.** Revisar el despliegue, resolver la política de devoluciones, verificar Search Console y configurar GA4 y Merchant Center. Establecer una línea base de impresiones, clics, canónicas válidas y ventas confirmadas. Mejorar las cuatro fichas actuales con medidas, materiales verificados y texto alternativo real.
- **60 días.** Revisar consultas y páginas que ya tienen impresiones. Mejorar títulos con bajo CTR cuando coincidan con la intención observada. Publicar una guía de ajuste y otra de cuidado con experiencia de la marca, fotos propias y enlaces a las fichas. Revisar errores del feed y abandono entre selección de talla y checkout.
- **90 días.** Expandir solo las colecciones que tengan demanda comprobada y suficiente inventario. Comparar rendimiento orgánico por categoría y conversión a compra pagada. Revisar resultados locales en Surco y segmentar Lima y provincias según ventas y tiempos reales de entrega.

### Referencias

- [Google sobre JavaScript y rastreo](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
- [Google sobre variantes de productos](https://developers.google.com/search/docs/appearance/structured-data/product-variants)
- [Especificación de datos en Merchant Center](https://support.google.com/merchants/answer/7052112)
- [Eventos de comercio electrónico en GA4](https://developers.google.com/analytics/devguides/collection/ga4/ecommerce)
- [Vercel Build Output API](https://vercel.com/docs/build-output-api/v3)
