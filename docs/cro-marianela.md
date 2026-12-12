# Conversión y confianza comercial

Base auditada `42aeecab9205cd299d683a97d6da0216c5c22816`. La rama reorganiza la ficha existente. El resumen de opiniones reutiliza la respuesta de reseñas públicas que muestra la ficha. Si devuelve el máximo de treinta, la interfaz indica que se trata de las reseñas recientes. El ahorro usa los precios actuales y anteriores de la variante ya seleccionada. Las tarjetas sugieren productos de la misma colección o categoría y ropa de playa complementaria con disponibilidad confirmada por Shopify.

## Completar datos en Shopify

1. Dentro de **Configuración → Datos personalizados → Productos**, crea únicamente las definiciones necesarias como **Texto de una sola línea**. Activa el acceso de lectura desde Storefront. Usa los nombres y claves de esta tabla.
2. Abre **Productos → cada prenda → Metacampos** y escribe los valores confirmados de ese modelo. En certificaciones, conserva la ficha técnica o sustento correspondiente en tus registros.
3. Guarda y comprueba la ficha del producto. Deja vacío un atributo sin respaldo. La primera parte visible cerca de las tallas muestra hasta tres detalles de calce. Los demás salen en **Detalles de la prenda**.

| Etiqueta | Espacio de nombres y clave |
|---|---|
| Calce | `custom.fit` |
| Cobertura | `custom.coverage` |
| Copas y soporte | `custom.cups_and_support` |
| Talla de la modelo | `custom.model_size` |
| Tejido | `custom.fabric` |
| Forro | `custom.lining` |
| Protección UV | `custom.uv_protection` |
| Resistencia al cloro | `custom.chlorine_resistance` |
| Elasticidad y recuperación | `custom.stretch` |
| Comodidad | `custom.comfort` |
| Diseño y confección | `custom.craftsmanship` |
| Composición | `custom.material` o el campo existente `custom.materiales` |

La composición existente sigue llegando a Merchant Center como `material`. Los detalles visibles de producto suministrados desde Shopify se reflejan como `additionalProperty` en JSON-LD. Para las descripciones y títulos de buscadores, revisa **Publicación en motores de búsqueda → Editar** en cada prenda. Incorpora un diferencial real cuando aporte al resumen.

## Libro de Reclamaciones

El pie de la web pública y el del sitio nativo revisado no mostraron un enlace. `/libro-de-reclamaciones` en el dominio público devolvió HTTP 404. Antes de conectar un proveedor comprueba si el negocio ya tiene un libro virtual independiente que pueda reutilizarse.

El Reglamento base es el D.S. 011-2011-PCM. El D.S. 101-2022-PCM y el Anexo I describen la hoja y el plazo improrrogable de 15 días hábiles. La Ley 32495 incorpora expresamente el enlace permanente, visible y accesible para plataformas digitales. La RM 244-2026-PCM publica un **proyecto** de adecuación. Antes de activar, confirma si se publicó un texto definitivo posterior y coteja el formato, el aviso y el flujo de copia con la versión aplicable.

- [Portal de Indecopi y aviso oficial](https://consumidor.gob.pe/libro-de-reclamaciones/)
- [D.S. 101-2022-PCM y Anexo I](https://www.gob.pe/institucion/pcm/normas-legales/3346742-101-2022-pcm)
- [Ley 32495 en El Peruano](https://busquedas.elperuano.pe/dispositivo/NL/2457203-1)
- [Proyecto de adecuación, RM 244-2026-PCM](https://busquedas.elperuano.pe/dispositivo/NL/2536260-1)

### Prueba funcional local

Usa Node 22 o posterior. El servidor opera solo en loopback y escribe datos ficticios en un archivo SQLite privado del entorno. Registra folio, fecha de Lima, identificación del proveedor y consumidor, reclamo o queja, producto o servicio, detalle y pedido. Devuelve la copia imprimible y registra la copia del correo en una bandeja local dentro de la transacción. La misma solicitud conserva su folio al reintentar. El operador puede revisar folios y registrar su respuesta escrita desde la terminal del entorno de prueba.

```bash
MV_BOOK_TEST_DIR=/tmp/marianela-book-test node scripts/libro-reclamaciones/local.mjs
```

La prueba abre `http://127.0.0.1:4330/`. Con la misma variable, los subcomandos son `listar`, `ver FOLIO` y `responder FOLIO ARCHIVO_DE_TEXTO`. El correo está simulado. Esta herramienta de desarrollo no es el Libro oficial operativo.

### Arquitectura de producción pendiente de autorización

- Si existe un Libro operativo del negocio, revisa que emita y entregue copias, que reciba reclamos y quejas y que tenga un responsable asignado. Configura su URL pública HTTPS en la nueva variable pública `VITE_COMPLAINTS_BOOK_URL`. El pie del sitio muestra un enlace visible y permanente cuando dispone de esa URL.
- Si hace falta un Libro nuevo, usa una ruta pública servida por Vercel, PostgreSQL administrado y un servicio de correo transaccional. Opciones iniciales de bajo costo son Supabase y Resend. Confirma región, contratos de tratamiento, cuotas, copias de seguridad, retención y condiciones antes de usar datos personales. Comprueba el aviso oficial aplicable y vincúlalo al formulario desde el pie.
- El servidor valida y registra la hoja y su correo pendiente en una sola transacción, con folio y clave de reintento únicos. La visitante recibe copia imprimible inmediata. Un proceso con reintentos envía copia, confirma entrega o deja el fallo visible para atención manual. Prevé otro canal de respuesta cuando corresponda.
- Restringe el panel a roles autorizados con MFA y registro de acceso. Almacena solo los datos del Anexo aplicable, protege respaldos y evita datos personales en registros, URLs públicas y herramientas de medición. Añade límites de solicitudes, alertas internas, calendario de días hábiles, seguimiento de respuestas y el aviso específico de tratamiento de datos. Verifica entrega real y acceso administrativo con datos ficticios antes de habilitar el enlace.

## Publicación y descubrimiento

Antes de publicar, revisa la rama y la presentación móvil. Un futuro acceso fijo de compra podría aparecer solo cuando el botón principal salga de vista y llevar al selector cuando todavía falte talla. Así se reutiliza la acción de compra original sin alterar la página actual.

Search Console mostró anteriormente una propiedad verificada, 14 páginas indexadas y 5 excluidas. En **Indexación → Sitemaps**, revisa el estado y última lectura del XML. En **Inspección de URLs**, revisa portada, productos y categorías. En Merchant Center, abre **Configuración → Fuentes de datos** y usa el feed actual si aún no está registrado. Completa la fuente para Perú en español y revisa **Productos → Requiere atención** y **Fichas gratuitas**. Para Google Imágenes, completa el texto alternativo de fotos reales desde **Productos → Multimedia**. Mantén la URL oficial en los perfiles y en Google Business Profile. Bing acepta el mismo sitemap tras verificar la propiedad. El acceso de rastreadores se verifica por separado de la indexación y de la aparición en respuestas de asistentes.
