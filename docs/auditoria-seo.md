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
| Media | Había dos plazos de devolución publicados. La cabecera indica 30 días y la política de reembolsos indica 14 días. | La tienda confirmó 14 días para pedidos en Perú, con el producto en su estado original. Se alinearon los avisos y se publicó el marcado de devoluciones en la rama. El perfil de tarifas del checkout separa Lima Metropolitana del resto de los destinos nacionales. |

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
| Sitemap | 200 HTML general | 13 URLs públicas canónicas en el catálogo de revisión más reciente |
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
- El seguimiento incluye Lighthouse 13.8 y una muestra de eventos de interacción detallados abajo. Queda pendiente la medición de campo con CrUX y la verificación de indexación en Search Console después de publicar.

## Priorización comercial en Perú

La priorización considera la intención, los productos publicados y la cobertura de venta. La muestra de autocompletado consultada con idioma español y país Perú devolvió «bikinis lima peru», «bikinis mujer lima», «tienda de bikinis lima» y «trajes de baño enterizos para mujer». «Tienda de trajes de baño Surco» no devolvió sugerencias en esa consulta. La página local conserva prioridad por la presencia física verificada en la web. El autocompletado sirve como señal cualitativa. Los volúmenes y el rendimiento por consulta quedan pendientes de Search Console. También aparecieron «trajes de baño con short para mujer», «trajes de baño manga larga mujer», «trajes de baño para niños con protección UV Perú» y «trajes de baño tallas grandes mujer». La prueba de «bikinis licra brasileña», «ropa fitness mujer Perú» y «trajes de baño personalizados Lima» no devolvió sugerencias. Las categorías que requieren inventario o especificaciones se mantendrán fuera de la indexación hasta contar con esa evidencia.

| Prioridad | Intención | Página o criterio |
| --- | --- | --- |
| Alta | Comprar bikinis en Lima, bikinis para mujer en Perú | `/collections/bikinis`. Tiene dos modelos publicados y enlaces a fichas con tallas, colores y precios. |
| Alta | Comprar traje de baño enterizo para mujer | `/collections/trajes-de-bano`. Tiene un modelo publicado al momento de la auditoría. |
| Alta | Ubicar una tienda de trajes de baño en Surco | `/pages/boutiques`. Dirección, teléfono publicado y cómo llegar. Validar el horario del perfil comercial con la dueña. |
| Media | Ropa de playa y prendas fuera del agua | `/collections/fuera-del-agua`. Incluye el vestido de hilo de algodón publicado. |
| Media | Cómo elegir talla, consejos de cuidado y licra brasileña | Guías existentes de talla y cuidado. Para hablar de materiales, respaldar cada afirmación en la ficha o en datos de confección del equipo. |
| Según inventario | Reductores, manga larga, con short, tallas grandes, infantil y ropa fitness | Crear colecciones específicas cuando Shopify tenga productos representativos y una descripción útil. La oferta o el inventario de estas líneas no quedaron confirmados. |
| Según evidencia | Protección UV, resistencia al cloro, prendas a medida y recomendaciones por preferencia | Requieren especificaciones o servicio verificados. Publicar guías con ejemplos reales, medidas o fichas técnicas antes de crear categorías. |

La política indica envío gratis desde S/ 159 en Lima Metropolitana, tarifa estándar de S/ 14 en provincias y Callao, coordinación previa de envíos por Shalom con pago contra entrega y envíos internacionales por DHL. La ficha enlaza a los envíos y devoluciones. La guía de licra brasileña conecta tallas, cuidados y categorías. Usar la página de tienda para atención en Surco. Mostrar el recojo solo cuando la opción esté disponible en Shopify.

## Medición y configuración pendiente

1. Autorizar el despliegue y validar en Vercel con el dominio de Shopify, el token Storefront vigente y las variables ya configuradas. Antes de cambiar producción, probar el paquete de Build Output API con los endpoints de boletín, variantes, inventario, webhooks y checkout de revisión.
2. Verificar la propiedad `marianelavieira.com` en Search Console y en Bing Webmaster Tools. Enviar el sitemap e inspeccionar portada, categoría y producto. Revisar cobertura, canónicas y rastreo real.
3. Configurar `VITE_GA4_MEASUREMENT_ID` con la propiedad GA4, el pixel de checkout y el webhook `orders/paid`. La implementación cubre los diez eventos solicitados. Se probó consentimiento y revocación con Google simulado. También se verificó el rechazo de una firma inválida y que un pedido autorizado, pendiente o de prueba no se registra como compra. La comprobación real requiere una propiedad configurada y una compra de prueba autorizada. [Guía de conexión](google-y-checkout.md)
4. Verificar dominio y cuenta de Merchant Center. Conectar `/merchant-feed.xml` como fuente y corregir las alertas de catálogo. Configurar el envío por zonas en la cuenta cuando el checkout coincida con la política. Google Search admite regiones de envío en Estados Unidos, Australia y Japón, por lo que trasladar un importe de cero a todo Perú en el marcado de una oferta sería incorrecto. La política de devolución nacional ya figura como `MerchantReturnPolicy`. Mantener los identificadores verificados en Shopify.
5. Confirmar horarios, recojo y vigencia del perfil de negocio en Google. La dirección y el teléfono provienen de las páginas públicas de la marca. El acceso externo a la ficha de Google Maps solicitó verificación en el entorno, por lo que no se validó su titularidad.
6. Si se renombra un *handle* que ya esté indexado, conservar la redirección del enlace anterior. El frontend ya redirige los IDs históricos y los prefijos antiguos, pero no importa las redirecciones personalizadas de Shopify en esta versión.

## Seguimiento de rendimiento y envío

Lighthouse 13.8, en Chromium con recursos remotos recuperados a través del proxy verificado del entorno. Una corrida por escenario, comparando la portada pública con la compilación de revisión. Los datos son de laboratorio.

| Escenario | Rendimiento | SEO | LCP | CLS |
| --- | ---: | ---: | ---: | ---: |
| Móvil, público | 70 | 91 | 6,23 s | 0,0014 |
| Móvil, revisión | 93 | 100 | 2,43 s | 0,0009 |
| Escritorio, público | 98 | 92 | 1,13 s | 0,0028 |
| Escritorio, revisión | 100 | 100 | 0,71 s | 0,0027 |

Event Timing registró cinco interacciones por dispositivo al elegir talla, agregar al carrito, cambiar cantidad y cerrar la bolsa. La interacción más lenta fue de **48 ms** a 390 px con CPU a 4× más lenta y **40 ms** a 1.440 px. Esta muestra de interacción sirve como aproximación de laboratorio. El INP de campo requiere datos reales de usuarias.

El perfil general de Shopify separa la provincia de Lima del resto del Perú. La zona **Lima Metropolitana** contiene únicamente `PE-LMA`, con **S/ 14** de tarifa estándar y **S/ 0 desde S/ 159**. La zona **Provincias y Callao** conserva **S/ 14**, según la decisión de la tienda. La tarifa internacional sigue en **S/ 65** para los destinos habilitados. La tienda coordina con su equipo los casos de Shalom contra entrega.

La compilación de revisión inicial devolvía 500 porque el empaquetado de Vercel no activaba las funciones auxiliares de Node. Se habilitaron para las rutas de API y se adaptó el renderizado a la respuesta HTTP nativa.

## Plan a 30, 60 y 90 días

- **30 días.** Revisar el despliegue, verificar Search Console, confirmar las modalidades de entrega en Merchant Center y configurar GA4 y Merchant Center. Establecer una línea base de impresiones, clics, canónicas válidas y ventas confirmadas. Mejorar las cuatro fichas actuales con medidas, materiales verificados y texto alternativo real.
- **60 días.** Revisar consultas y páginas que ya tienen impresiones. Mejorar títulos con bajo CTR cuando coincidan con la intención observada. Publicar una guía de ajuste y otra de cuidado con experiencia de la marca, fotos propias y enlaces a las fichas. Revisar errores del feed y abandono entre selección de talla y checkout.
- **90 días.** Expandir solo las colecciones que tengan demanda comprobada y suficiente inventario. Comparar rendimiento orgánico por categoría y conversión a compra pagada. Revisar resultados locales en Surco y segmentar Lima y provincias según ventas y tiempos reales de entrega.

### Referencias

- [Google sobre JavaScript y rastreo](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
- [Google sobre variantes de productos](https://developers.google.com/search/docs/appearance/structured-data/product-variants)
- [Especificación de datos en Merchant Center](https://support.google.com/merchants/answer/7052112)
- [Eventos de comercio electrónico en GA4](https://developers.google.com/analytics/devguides/collection/ga4/ecommerce)
- [Vercel Build Output API](https://vercel.com/docs/build-output-api/v3)
