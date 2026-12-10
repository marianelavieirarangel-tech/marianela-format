# Segunda auditoría de Marianela Vieira

**Fecha de verificación** 10 de diciembre de 2026

**Producción auditada** `d9b74efc71eae8f13ee1b5300edd5b354c2f3ab5` en `main`

**Correcciones para revisión** `codex/auditoria-produccion-2`

GitHub devolvió el mismo SHA para `main` y el historial consultado terminaba en ese commit. El estado de Vercel asociado era exitoso. La comprobación del dominio público se hizo por separado, mediante HTTP y Chromium. El despliegue de la rama de revisión requiere aprobación para pasar a producción. [Commit de producción](https://github.com/marianelavieirarangel-tech/marianela-format/commit/d9b74efc71eae8f13ee1b5300edd5b354c2f3ab5) · [Despliegue de Vercel](https://vercel.com/marianela-vieira-swsp/marianelavieira-sw/DL9CH1yvyEze6AQXpow1GLPW4iYg)

## Estado diferencial

Estados de la **producción auditada**. **1** implementada y verificada en producción. **2** implementada, pendiente de validación. **3** parcialmente implementada. **4** sin implementación comprobada. **5** requiere configuración externa.

| Área | Estado | Evidencia o tarea pendiente |
|---|---:|---|
| Dominio, HTTPS, SSR de portada, categoría y fichas | 1 | HTTP 200, contenido comercial inicial y render en Chromium. |
| Navegadores y firmas Googlebot/Bingbot | 1 | HTML byte a byte idéntico en la muestra. La inspección del Googlebot real requiere Search Console. |
| Canonical, 404 y redirecciones | 3 | Canonical y 404 correctos. Rutas alternativas 308 con un parámetro interno de Vercel. |
| Sitemap, robots y feed | 1 | XML válido para ambos ficheros XML, robots como texto plano. El feed devuelve 21 variantes. |
| Precio, stock, color, talla e imagen por variante | 3 | El enlace selecciona variante. El feed tenía el precio de venta bajo `price` y carecía de `sale_price`; faltan datos de talla en 15 filas. |
| Identificadores, datos de ropa y fichas gratuitas | 3, 5 | 21 variantes sin códigos documentados. Faltan campos de ropa obligatorios para fichas gratuitas y falta comprobar el estado de la cuenta de Merchant Center. |
| Caché, paginación y serialización SSR | 3 | Paginación implementada en Shopify. El HTML de cada ficha llevaba todo el catálogo y el parámetro interno evitaba la caché CDN prevista. |
| SEO comercial, categorías y enlaces internos | 3 | Rutas principales, guías, boutique y enlaces de productos. Colecciones nuevas registradas por lista fija y cambios de handle sin lectura de las redirecciones de Shopify. |
| Fotos, medidas y contenido de producto | 3 | Galería y cuidados disponibles. La cobertura de alt, dimensiones, medidas por modelo, materiales y otros atributos depende de los datos del catálogo. |
| Variantes, favoritos y carrito | 1, 3 | Variantes, carrito y favoritos implementados. La galería móvil retrasaba el botón y el buscador quedaba debajo del encabezado. Prueba de persistencia y variante enviada en la rama. |
| Navegación, búsqueda y ordenamiento | 3 | Navegación, búsqueda, orden por precio y filtros editoriales existentes. Faltan filtros combinables de talla, color, disponibilidad y rango de precio. |
| Productos relacionados y experiencia de categorías vacías | 1, 3 | Relacionados por categoría y categorías vacías sin indexación observados. Las categorías reales nuevas requieren el cambio de rama. |
| Tallas extendidas, soporte, videos y confianza | 3 | La ficha puede usar variantes reales. Quedan por documentar composición, copas, soporte, forro, cobertura, medidas, fotos posteriores, videos y talla usada por modelo cuando existan. Boutique, guías y asesoría disponibles. |
| Tarifas Lima y provincias | 1 | Carritos anónimos con tarifas verificadas en Shopify, sin pedido. |
| Cupón del boletín y entrega de bienvenida | 2, 3 | Shopify tiene una regla segmentada de 10% y un uso total. Hay otra regla activa de bienvenida, también de 10%, para cualquier compradora, con límite por clienta y sin límite global. La aplicación del código y la entrega se mantienen pendientes de prueba de checkout en esta auditoría. |
| Izipay, confirmación y recuperación | 2, 5 | Se obtuvo un enlace al checkout de Shopify. Transacción, registro de pedido, automatizaciones y recepción efectiva dependen de su configuración y verificación. |
| GA4 del escaparate | 2, 3 | Etiqueta directa y eventos presentes. Se verificaron señales y consentimiento con Google simulado. La URL de eventos perdía las UTM en producción. |
| GA4 de envío y pago | 2, 5 | El píxel de Shopify está en el repositorio. Falta verificar instalación, autorización, recepción y coincidencia de sesión en la cuenta real. |
| GA4 `purchase` | 3, 5 | La función de producción devuelve 500. En pruebas aisladas la rama verifica firma, descarta pagos pendientes y mantiene el ID de transacción. Falta el envío real con orden pagada y la comprobación en GA4. |
| Reseñas verificadas, reposición, recientemente vistos, fidelización | 4 | Sin implementación comprobada en el escaparate. |
| Privacidad, validación y dependencias | 3 | Consentimiento y firma de webhooks existentes. El servicio de inventario aceptaba entradas laxas y podía devolver detalles de error. Quedan dependencias con avisos y faltan métricas operativas de límites. |

## 1. Evidencia del dominio público

| URL | HTTP | HTML inicial | Evidencia |
|---|---:|---:|---|
| `/` | 200 | 71.480 bytes | Encabezados, 4 enlaces de producto, 13 etiquetas de imagen y contenido indexable. SHA-256 empieza con `35aec2a3e7a1`. |
| `/collections/bikinis` | 200 | 53.753 bytes | 2 fichas enlazadas, 4 etiquetas de imagen e indexación habilitada. SHA-256 `707adc6454ad…`. |
| `/product/bikini-triangulo-negro` | 200 | 56.523 bytes | H1, precio, fotos y disponibilidad en HTML. SHA-256 `06e25f7ceeea…`. |
| `/sitemap.xml` | 200 | 1.247 bytes | `application/xml`, 13 URLs canónicas. |
| `/robots.txt` | 200 | 84 bytes | `text/plain`, sitemap anunciado y `/api/` excluida. |
| `/merchant-feed.xml` | 200 | 41.120 bytes | RSS/XML, 21 variantes. El encabezado `noindex` corresponde al documento de datos. |
| Ruta inexistente | 404 | — | Respuesta 404 real con `noindex`. |
| `/api/shopify/order-paid` | 500 | — | POST sin firma y sin datos de pedido. Vercel devolvió `FUNCTION_INVOCATION_FAILED`. |

- Cuatro firmas HTTP, incluidas Googlebot y Bingbot simuladas, devolvieron los mismos documentos comerciales. Los tiempos observados en las tres rutas variaron aproximadamente entre 0,38 y 1,10 s desde el entorno de auditoría. Son observaciones de red con proxy. Las hojas CSS, JavaScript e imágenes comprobadas devolvieron 200. No se reprodujo el bloqueo externo ni se observaron 500/503 en las páginas comerciales de la muestra. Para identificar la causa de una incidencia de otro rastreador hacen falta URL, hora, respuesta y registros de esa visita o una inspección de Search Console.
- El apex redirigió permanentemente a `www`. El CNAME de `www` es `8b7fd34f05680c84.vercel-dns-017.com.`. El handle numérico del Bikini Triángulo, `/products/…` y la barra final devolvieron 308 con `__route` expuesto en `Location`. La rama retira ese parámetro, conserva las UTM y devuelve en la prueba empaquetada `s-maxage=60` para documentos canónicos sin query. Las rutas de prueba devolvieron el destino limpio.
- El diagnóstico de cobertura, la canónica elegida por Google y la condición del perfil de negocio requieren acceso a sus consolas. [Inspección de URL](https://support.google.com/webmasters/answer/9012289)

## 2. Merchant Center

Las 21 filas corresponden a 4 productos publicados en el escaparate. Las tallas de bikini Triángulo son XS, S y M, con seis variantes combinadas con Blanco/Negro. Aurora y Luna publican opciones de color sin talla en sus variantes. El vestido tiene una sola variante. Los borradores de Shopify quedan fuera del feed.

| Campos | Producción | Rama y datos pendientes |
|---|---|---|
| `id`, `item_group_id` | 21 IDs únicos, 20 variantes agrupadas | Mismos IDs. Un artículo único queda sin grupo. |
| `title`, `description`, `link` | 21 de cada uno | Etiqueta de color o talla real en el título cuando existe. Cada URL lleva el ID de variante. |
| `image_link`, `additional_image_link` | 21 filas con ambos | Foto de variante asignada en Shopify, dimensiones en ficha y URLs originales en el feed. En Luna, Euforia y Rosa Choque tienen asignada la misma imagen. Confirmar y corregir el archivo de esos colores en Shopify. |
| `price`, `sale_price` | 21 precios, 0 rebajas explícitas | 21 precios, 20 rebajas en PEN, `price` es el precio de comparación de Shopify cuando es superior. El precio de oferta coincide con la página y el marcado. |
| `availability`, `brand`, `condition` | 21 de cada uno | Stock publicado por Shopify, marca declarada y condición `new` del catálogo propio. |
| `color`, `size` | 20 de color, 6 de talla | Se conserva la verdad del catálogo. Crear variantes de talla solo si representan unidades vendibles reales. |
| `gender`, `age_group` | 0 | Se leen de los metacampos `custom.gender` y `custom.age_group` si están publicados y usan valores de Google. Son requisitos de ropa para fichas gratuitas. |
| `size_system`, `size_type` | 0 | Configurables con `custom.size_system` y `custom.size_type`. Confirmar el sistema de la tabla de tallas y usar valores aceptados por Google. |
| `google_product_category`, `product_type` | 0 y 21, respectivamente | Taxonomía 211 para prendas de baño y 2271 para vestido. Se conserva el tipo comercial de tienda. |
| `material` | 0 | Se usa el metacampo público de composición si existe. Registrar qué fibras y porcentajes corresponden a cada modelo. |
| `gtin`, `mpn`, `identifier_exists` | Sin GTIN ni MPN, `no` en todas | Código de barras validado como GTIN por longitud y dígito de control. MPN únicamente del metacampo de fabricante. Se declara `yes` ante identificador válido, `no` si Shopify confirma ausencia y se omite ante un código inválido o campo desconocido. La muestra sigue sin GTIN ni MPN. El SKU interno no se exporta como MPN. |

Confirmar la composición y los demás datos directamente en las fichas de Shopify. Para meterlos al feed desde Shopify, definir los metacampos en **Configuración → Datos personalizados** y habilitar su lectura en Storefront en las definiciones. La configuración de los metacampos queda fuera de esta rama. [Especificación de datos de productos](https://support.google.com/merchants/answer/7052112) · [Categoría de Google](https://support.google.com/merchants/answer/6324436) · [Identificadores](https://support.google.com/merchants/answer/6324478) · [Género](https://support.google.com/merchants/answer/6324479) · [Edad](https://support.google.com/merchants/answer/6324463)

### Activación de fichas gratuitas

1. En Merchant Center, completar **Información de la empresa → Tienda online** y verificar y reclamar `https://www.marianelavieira.com/`. Si se usa Search Console para verificar, emplear una cuenta con acceso a ambas propiedades.
2. En **Configuración → Fuentes de datos**, crear la fuente de productos por archivo alojado, elegir Perú, español y PEN y programar la recuperación de `https://www.marianelavieira.com/merchant-feed.xml`. Ejecutar la primera recuperación tras publicar la rama aprobada.
3. En **Envíos y devoluciones**, reflejar el checkout. Lima Metropolitana cobra S/ 14 debajo de S/ 159 y S/ 0 desde ese monto. Provincias y Callao conservan S/ 14 en Shopify. La política comunica Shalom contra entrega para provincias y DHL internacional. Reproducir en Merchant únicamente destinos y costos realmente disponibles en el checkout, y delimitar la cobertura que admita la cuenta. Si la consola no permite esa división de Perú, usar un servicio que no prometa envío gratuito a todo el país y comprobar las alertas de discrepancia antes de activar las fichas. La devolución nacional es dentro de 14 días, prenda en su estado original, según la política vigente.
4. Completar las alertas de ropa en **Productos → Requiere atención**. Revisar una variante con descuento, una sin descuento y una agotada cuando haya una publicada. Comparar precio, color, talla, la primera foto y el estado de inventario por URL.
5. En **Métodos de marketing → Fichas gratuitas** o en la configuración de incorporación que muestre la cuenta, verificar elegibilidad y activarlas una vez resueltas las discrepancias. Revisar el estado por producto en lugar de iniciar una campaña de pago. [Fichas gratuitas](https://support.google.com/merchants/answer/9199328) · [Configurar envíos](https://support.google.com/merchants/answer/6069284) · [Políticas de devolución](https://support.google.com/merchants/answer/10220642)

## 3. SSR y crecimiento del catálogo

Prueba reproducible con siete renderizados medidos en Node a partir del catálogo público, clonado con IDs distintos. Sin red dentro de la medición. Los tamaños son bytes sin comprimir. La columna de consultas cuenta páginas de 40 productos en una caché fría y excluye páginas de variantes superiores a 50 por producto. Cada página posterior toma hasta 100 variantes. Los tiempos miden CPU de render y mapeo del catálogo, con variación por ejecución.

| Productos | Variantes | Páginas Shopify | HTML antes | HTML rama | JSON antes | JSON rama |
|---:|---:|---:|---:|---:|---:|---:|
| 4 | 21 | 1 | 56.523 | 50.901 | 15.494 | 9.191 |
| 50 | 259 | 2 | 229.244 | 63.394 | 187.930 | 21.399 |
| 100 | 525 | 3 | 422.484 | 63.394 | 381.170 | 21.399 |
| 300 | 1.575 | 8 | 1.184.734 | 63.394 | 1.143.420 | 21.399 |
| 500 | 2.625 | 13 | 1.946.984 | 63.394 | 1.905.670 | 21.399 |

- La ficha hidrata con su producto y hasta cuatro relacionados. El catálogo completo se carga al navegar a otra ruta o al abrir búsqueda o favoritos desde esa ficha. En móvil, la búsqueda muestra 16 resultados por tramo. Las páginas de listado aún ejecutan el catálogo completo. La reducción de HTML en una ficha de 500 productos ronda el 97%.
- La caché de catálogo en memoria dura 60 s por instancia y comparte peticiones simultáneas. La caché del HTML canónico también tiene una ventana de 60 s. Son cachés independientes y los cambios pueden permanecer visibles hasta que se actualicen ambas. Los enlaces del feed con query reciben `no-store` en Vercel y Shopify vuelve a validar la variante para el checkout. El webhook de inventario existente calienta su propio endpoint. No invalida el catálogo SSR. Un fallo sin catálogo disponible devuelve 503 con `Retry-After: 60`.
- La prueba real de Storefront devolvió 4 productos, 21 variantes, los campos de comparación, dimensiones y códigos de barras en la versión 2026-07. A 500 productos siguen existiendo 13 consultas en frío para el HTML y más si algún modelo supera 50 variantes. Las listas grandes, imágenes y JS en móvil son el próximo punto de medición. Consumo facturado de Vercel, límites efectivos de Shopify, p95 de TTFB y tráfico por instancia requieren métricas reales. Ante un crecimiento sostenido, medir antes de introducir paginación visible en listados y caché compartida invalidada por webhooks de catálogo.

## 4. SEO comercial y conversión

- En la muestra publicada, priorizar **bikinis para mujer en Perú**, **bikinis en Lima**, **trajes de baño enterizos** y **tienda de trajes de baño en Surco**. Ya tienen productos o una ubicación respaldada. Las búsquedas de manga larga y short pueden ir a las colecciones reales de Shopify al tener productos. Tallas grandes, UV, infantiles y personalizados requieren variantes, especificaciones o un servicio verificable antes de ampliar su promoción. Vacaciones se puede trabajar enlazando las guías a modelos y colecciones que sí existan. La demanda todavía requiere datos de Search Console y de palabras clave.
- La rama incluye colecciones de Shopify con productos públicos en el SEO, el sitemap y desde la portada, con título, contenido y filtros basados en su handle. Conserva las rutas prioritarias actuales. Para cambiar un handle, guardar en Shopify la redirección de la URL anterior. El SSR consulta la lista pública de Shopify para una ficha antigua y solo acepta una redirección 308 hacia otro producto publicado del mismo sitio. La tienda no devolvió redirecciones en la consulta de lectura. Se probó la lógica con datos de prueba.
- Los breadcrumbs del producto y las páginas de boutique, guía de tallas, cuidados y licra brasileña ya existen. La ficha de la rama enlaza su guía de tallas, condiciones de entrega/devolución y asesoría por WhatsApp cerca de la compra. La foto inicial del Bikini Triángulo coincide con el color elegido, incluso al entrar desde el catálogo sin parámetro de variante. Completar alt específicos delantero, posterior o detalle en Shopify cuando la foto corresponda, además de composición, dimensiones y medidas de la prenda. Las fotos auditadas usan URLs HTTPS rastreables de Shopify, `srcset`, dimensiones cuando las devuelve la API y carga diferida para la galería secundaria.
- El buscador admite términos sin tildes, sugiere categorías publicadas y deja visible y accesible el control de cierre. El ordenamiento y favoritos existentes se conservan. Al crecer el catálogo, priorizar filtros por talla, color y en stock, después rangos de precio. Evitar filtros para inventario que la tienda no publica.
- En una ficha a 390 px, la galería apilada dejaba el botón muy abajo. La rama muestra un carrusel desplazable y conserva la cuadrícula de escritorio. La posición del botón pasó de 1.656 a unos 960 px en la muestra móvil de 390 px. Se probaron carga de ficha, selección de talla, carrito, recarga, favoritos, búsqueda y envío de variante al checkout simulado. Mantener medición de inicio de checkout y conversión de móvil antes de considerar un botón fijo.
- Confirmar contenido de calidad por producto con la marca. La boutique y la asesoría son diferenciales comprobables, al igual que la historia de diseño y confección expuesta por la marca. Los campos de copas, soporte, forro, cobertura, medidas por modelo, talla de la modelo y medios deben completarse si se pueden documentar. La estimación de entrega requiere destino, stock y servicio con plazo real. Los relacionados disponibles usan categoría. La venta cruzada puede aprovechar colecciones de accesorios con existencias reales.

## 5. Checkout, automatización y fidelización

| Escenario real en Shopify, sin pedido | Resultado |
|---|---:|
| Santiago de Surco, subtotal S/ 129 | Envío S/ 14 |
| Santiago de Surco, subtotal S/ 159 | Envío S/ 0 |
| Arequipa, subtotal S/ 159 | Envío S/ 14 |

- Se obtuvo un enlace al checkout de Shopify en producción. El carrito web retiene artículos y variante localmente y el pago se entrega a Shopify. La rama verifica el resultado de cada actualización de carrito y detiene el avance ante un rechazo de stock o líneas. La pasarela Izipay, el pedido confirmado, su correo y el uso real del cupón siguen pendientes de prueba autorizada. En esta auditoría no se efectuaron cobros ni se enviaron mensajes comerciales.
- Shopify confirma una regla de bienvenida segmentada con 10%, `usageLimit: 1`, un uso por cliente, sin combinar descuentos y con elegibilidad `number_of_orders = 0` más etiqueta individual. También hay una regla activa de 10% para todas las compradoras, con límite por compradora y sin límite global. Revisar origen y uso de la regla general antes de decidir su vigencia. Las reglas de descuento y las tarifas de Shopify no se editaron.
- Usar las automatizaciones existentes de Shopify para recuperación, confirmación y seguimiento. Verificar si las automatizaciones de carritos activas se solapan y confirmar condiciones de consentimiento antes de habilitar envíos. En Flow, la prueba recomendada de entrega se realiza con una orden, titular y cuenta de pruebas autorizados. Aplicar segmentación del boletín por intereses declarados con consentimiento.
- Para fidelización, comenzar con opciones nativas y de bajo mantenimiento. Revisar reseñas con vínculo a compra y solicitud posterior a la entrega, alertas de talla por variante agotada y sugerencias por colección. Después de medir volumen y permiso, evaluar reactivación y fidelización de clientas recurrentes. La rama conserva el tema nativo y las automatizaciones de la tienda.

## 6. GA4, atribución y seguridad

| Evento | Comprobación |
|---|---|
| `page_view` y `view_item` | Chromium con etiqueta simulada, una emisión por entrada, solo con consentimiento. La rama utiliza ID y precio de la variante solicitada cuando existe. |
| `view_item_list`, `select_item`, `add_to_cart`, `remove_from_cart`, `view_cart`, `begin_checkout` | Puntos de medición existentes en navegación y carrito. Flujo de checkout simulado. `view_cart` corresponde a apertura explícita de la bolsa. La recepción real queda pendiente en DebugView. |
| `add_shipping_info`, `add_payment_info` | Píxel de checkout con consentimiento y deduplicación de pasos por token. Prueba aislada con datos sintéticos, instalación y recepción pendientes en Shopify Pixel Helper y GA4. |
| `purchase` | La función empaquetada recibe bytes crudos, valida HMAC y descarta pruebas, pedidos pendientes/cancelados y eventos sin identificador analítico. Usa un `transaction_id` estable en reintentos. La producción todavía devuelve 500 y no hay evidencia de ingreso real de compra. |

- La rama conserva UTM admitidas de campaña tras un consentimiento tardío y excluye parámetros de usuario y texto con patrones de correo. Prueba con Google simulado. Las entradas orgánicas se verifican con el referrer, y las de TikTok, Instagram y WhatsApp con enlaces que incluyan UTM consistentes. El checkout recibe el identificador analítico con consentimiento. El flujo no vincula explícitamente el ID de sesión de GA4, así que un mismo cliente seudónimo por sí solo no confirma continuidad de atribución.
- En **GA4 → Administrar → Flujos de datos → Tienda web**, comprobar dominio de checkout y referencias no deseadas solo para los dominios observados. En **Shopify → Eventos de clientes** comprobar el píxel presente y consentimiento. En Vercel verificar que la función modificada disponga de sus dos variables privadas y que el webhook de Shopify apunte a producción. Repetir luego el trazado de una compra pagada autorizada con métodos de prueba, una transacción única y una sola fuente `purchase`. [Guía de medición y checkout](google-y-checkout.md)
- Se retiró el cliente Supabase sin uso y el código cliente sin llamadas que referenciaba un token de Shopify. La serialización inicial escapa caracteres de fin de etiqueta y se sigue limitando a catálogo público. La rama valida IDs, dominio, cuerpos de webhooks, tiempos de espera y elimina detalles de respuestas y payloads de los registros modificados. Las peticiones de prueba usaron datos sintéticos.
- La auditoría de npm de producción pasó de 5 avisos (2 altos, 3 moderados) a 2 (1 alto, 1 moderado) en React Router. La auditoría completa de la base incluyó 59 avisos con dependencias de desarrollo. Revisar actualización compatible de React Router y de Vite en una tarea con pruebas de rutas antes de aplicar una migración. Verificar la rotación del secreto de la aplicación que se vio en una captura de esta conversación. El endpoint histórico de inventario conserva su respuesta por ubicación, por lo que quedan por confirmar consumidores y la conveniencia de restringirlo o limitarlo en Vercel.
- En **Vercel → Logs**, comprobar el webhook y respuestas 5xx durante el despliegue aprobado. En **Search Console**, enviar sitemap e inspeccionar una categoría y ficha con variantes. En **Merchant Center**, verificar elegibilidad y diagnósticos después de cargar fuente y tarifas. Los accesos y la configuración de esas consolas siguen pendientes de confirmación.

## 7. Prioridades y archivos

| Prioridad | Decisión |
|---|---|
| Alta | Validar el webhook publicado y la compra confirmada con GA4. Auditar la regla general de bienvenida y comprobar Izipay en un entorno de aceptación autorizado. |
| Alta | Completar tallas y atributos de Merchant Center y verificar fuente, tarifas y fichas gratuitas. |
| Alta en la rama | Corregir redirecciones y caché, precio original y rebajado, carga de ficha, galería móvil y búsqueda. |
| Media | Enriquecer los modelos y guías, medir navegación móvil y controlar duplicidad de automatizaciones. |
| Al crecer el catálogo | Medir caché real, límites de Shopify, gasto de funciones, latencia p95 y experiencia de listados antes de escalar caché e interacciones. |

**Archivos de datos y SEO** `api/shopify/products.js`, `src/data/catalog.ts`, `src/lib/shopify.ts`, `src/lib/merchant.ts`, `src/lib/structured-data.ts`, `src/lib/seo.ts`, `src/lib/variants.ts`, `src/entry-server.tsx` y `server/storefront.js`.

**Archivos de interfaz** `src/main.tsx`, `src/App.tsx`, `src/components/ProductDetail.tsx`, `src/components/CategoryProducts.tsx`, `src/components/SearchOverlay.tsx` y `src/lib/currency.ts`.

**Archivos de medición y servicios** `src/lib/analytics.ts`, `api/shopify/order-paid.js`, `api/shopify/inventory.js`, `api/shopify/webhook-handler.js`, `api/shopify/checkout.js`, `scripts/build-vercel.mjs`, `package.json` y `package-lock.json`.

### Pruebas ejecutadas

- `npm run build`, `npm run typecheck`, `npm run lint` y `git diff --check`.
- HTTP en el dominio público con cuatro firmas, comprobación de redirecciones, recursos, robots, sitemap, feed y URL inexistente.
- Chromium a 390 y 1.440 px con y sin JavaScript. Ruta de compra simulada, recarga del carrito, favoritos, búsqueda sin tildes y envío de la variante esperada.
- Cruce de las 21 variantes de la rama por ID, foto, precio efectivo PEN, stock, talla y color del marcado. Casos simulados de GTIN, MPN, tallas extendidas, precios decimales, colecciones, redirecciones y caída temporal de Storefront.
- GA simulado con ausencia de llamadas antes del consentimiento, navegación con UTM, retirada de consentimiento, aislamiento de Preview, píxel de checkout y webhook HMAC empaquetado. Sin configuración, el endpoint empaquetado devuelve 503. Una solicitud sin firma con configuración de prueba devuelve 401.
- Carritos de prueba anónimas en Shopify para tres cotizaciones de entrega. Checkout simulado ante stock rechazado y entradas inválidas. Consulta administrativa de solo lectura para revisar los descuentos de bienvenida.
