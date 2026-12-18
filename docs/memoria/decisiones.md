# Registro de decisiones

Cada decisión importante, con su evidencia. Ninguna tiene todavía un resultado medido, porque no hay datos de analítica.

---

### D1 · Rediseño con identidad de "taller"
- **Problema:** la versión oscura con resplandores y tarjetas se parecía a cualquier plantilla.
- **Evidencia:** auditoría visual del sitio anterior (observado, `AUDITORIA.md`).
- **Hipótesis:** una identidad propia y clara aumenta la confianza percibida.
- **Cambio:** fondo claro, un solo punto oscuro (el banco de trabajo), naranja solo en acciones.
- **Métrica:** tasa de clic en "Cotizar" por sesión.
- **Resultado:** pendiente de datos reales.
- **Aprendizaje:** pendiente.
- **Siguiente experimento:** ninguno; no conviene volver a la versión anterior sin evidencia.

### D2 · Unir portafolio y casos en "Trabajos" y bajar de 13 a 10 secciones
- **Problema:** contenido repetido y página larga.
- **Evidencia:** portafolio y casos mostraban las mismas imágenes (observado).
- **Hipótesis:** menos repetición mantiene a más personas hasta el contacto.
- **Cambio:** pestañas por tipo de negocio, con el caso y las piezas juntos.
- **Métrica:** profundidad de scroll y clics en las pestañas.
- **Resultado:** pendiente.

### D3 · Simulador "Mira cómo se vería tu negocio"
- **Problema:** el visitante no puede imaginar su propio resultado.
- **Evidencia:**
  - Observaciones del producto: solo había trabajos de otros.
  - Ninguno de los 4 competidores revisados ofrece una vista previa personalizada (observado).
  - Simulación de usuarios (hipótesis).
- **Hipótesis:** ver su propio nombre en la vista previa reduce la incertidumbre y aumenta la intención de contacto.
- **Cambio:** simulador con tipo de negocio, nombre y color; CTA con mensaje prellenado.
- **Métrica:** `sim_start` → `sim_name` → `sim_cta` → `generate_lead` (eventos instrumentados el 4 de octubre de 2026 y verificados con un ID de prueba).
- **Resultado:** pendiente de datos reales.
- **Siguiente experimento:** E1 (simulador frente a vista estática).

### D4 · Prerenderizar el HTML
- **Problema:** el HTML llegaba vacío sin JavaScript.
- **Evidencia:** al leer el sitio publicado, solo aparecía el mensaje "Activa JavaScript" (observado el 3 de octubre de 2026).
- **Hipótesis:** mejora la indexación y la vista previa al compartir.
- **Cambio:** renderizado en la compilación + hidratación.
- **Métrica:** páginas indexadas en Google Search Console; clics orgánicos.
- **Resultado:** **verificado técnicamente** (el sitio publicado entrega el contenido sin JavaScript). Impacto en tráfico: pendiente.

### D5 · Casos marcados como "Proyecto demostrativo" y opiniones vacías
- **Problema:** no hay clientes reales.
- **Evidencia:** observado.
- **Decisión:** no inventar casos ni opiniones; mostrarlo de forma honesta.
- **Costo aceptado:** menos prueba social que la competencia (observado en `competencia.md`).
- **Métrica:** cuando haya clientes, comparar la conversión antes y después de publicar opiniones reales (E3).

### D6 · Corregir textos sin evidencia (4 de octubre de 2026)
- **Problema:** la tabla comparativa decía que la IA da "plantillas que usan miles de negocios" y que "nadie responde". Son afirmaciones que no se pueden respaldar.
- **Evidencia:** revisión de los textos (observado).
- **Cambio:** "Las mismas plantillas que puede usar cualquier negocio" y "Lo resuelves tú solo".
- **Métrica:** no aplica; es una corrección de veracidad.

### D7 · Promesas operativas pendientes de confirmar con el dueño
- **Problema:**
  - "Respondemos en menos de 24 horas" y los tiempos de entrega (1–2 semanas para landing, 2–4 para web) se definieron durante el desarrollo.
  - No los confirmó el dueño.
- **Estado:** **aprobado por Juanes el 4 de octubre de 2026.** Son compromisos del dueño; si se incumplen, se corrigen en la página.
- **Métrica:** tiempo real de respuesta y de entrega por proyecto (anotarlo a mano en cada cliente). **Resultado:** no disponible aún.

### D8 · Validar el hash de la URL (seguridad + producto)
- **Problem:** un enlace con `%` mal formado dejaba la página en blanco.
- **Evidence:** reproducido en Chromium: `URIError`, 0 encabezados visibles (observado, 4 oct 2026).
- **Risk:** cualquiera puede compartir ese enlace; quien lo abre ve una marca "rota".
- **Decision:** tratar el hash como entrada no confiable.
- **Change:** `try/catch` en `Layout.tsx`.
- **Test:** R1 y R2 en `tests/regresion-seguridad.mjs`.
- **Result:** la página carga completa con el enlace malicioso. **Status:** VERIFIED.
- **Next:** la prueba queda como regresión permanente.

### D9 · Límite de errores con salida a WhatsApp
- **Problem:** cualquier error de JavaScript desmontaba toda la página.
- **Evidence:** el mismo caso D8 (observado).
- **Hypothesis:** si algo falla, ofrecer WhatsApp conserva contactos que hoy se perderían.
- **Change:** `ErrorBoundary.tsx` + evento `exception` a GA4.
- **Test:** R3 (fallo simulado → pantalla con botón de WhatsApp). **Status:** VERIFIED (técnico).
- **Metric:** eventos `exception` en GA4. **Result:** NOT YET AVAILABLE.

### D10 · Quitar afirmaciones que no se pueden defender
- **Problem:** "El más pedido" (no hay pedidos) y "Aparece en Google" (nadie lo puede garantizar).
- **Evidence:** 0 clientes (observado); la indexación depende de Google (hecho conocido).
- **Decision:** "Recomendado" y "Lista para Google"; el plan Web dice "preparado para que Google lo lea bien".
- **Metric:** no aplica; es una corrección de veracidad (sec. 19). **Status:** VERIFIED en el build.
- **Learning:** las etiquetas de plantilla ("el más popular") son afirmaciones, aunque parezcan diseño.

### D11 · Veto de seguridad automático en el build
- **Problem:** sin un control automático, un secreto o una cabecera rota podría publicarse sin que nadie lo note.
- **Decision:** `scripts/security-check.mjs` al final de `npm run build`; si falla, Vercel no publica.
- **Test:** se plantó un token falso y se quitó una directiva de la CSP: bloqueó en ambos casos. **Status:** VERIFIED.
- **Risk accepted:** detecta patrones conocidos; no reemplaza una revisión (sec. 91).

### D12 · Analítica solo con consentimiento previo
- **Problem:** GA4 se cargaba apenas existiera `VITE_GA_ID`, sin preguntar. La Ley 1581 exige autorización previa, expresa e informada cuando las cookies recogen datos personales.
- **Evidence:** fuente citada en `legal.md`; código de `analytics.ts` (observado).
- **Decision:** aviso con "Aceptar" y "Rechazar" del mismo peso; sin decisión no se carga nada; la decisión se puede cambiar desde el pie.
- **Trade-off aceptado:** se medirá menos tráfico (solo quien acepte). La tasa de aceptación pasa a ser una métrica: NOT YET AVAILABLE.
- **Test:** 23 comprobaciones en `tests/consentimiento.mjs`. **Status:** VERIFIED.

### D13 · Términos y condiciones y política de privacidad completas
- **Problem:** no había términos; a la política le faltaban domicilio, procedimiento, vigencia, IA, terceros y borrado.
- **Decision:** `/terminos` con 50 % de anticipo y 50 % al entregar (aprobado por Juanes), retracto según la Ley 1480, garantía legal, licencia de plantillas y créditos. Política reescrita según el Decreto 1074.
- **Pending:** correo del responsable; validación de un abogado (`legal.md`). **Status:** PASSED (contenido), NOT YET VALIDATED (legal).

### D14 · Una página por intención: `/plantillas-canva`
- **Problem:** quien busca plantillas para Canva tiene otra intención que quien busca contratar una web; las dos estaban en la misma página.
- **Hypothesis:** una página propia puede posicionarse para búsquedas de plantillas. **Metric:** impresiones en Search Console. **Result:** NOT YET AVAILABLE.
- **No se hizo:** páginas por servicio (sin datos de búsqueda, serían contenido duplicado).

### D15 · Un solo dominio público
- **Problem:** `forja-digital.vercel.app` y `forja-digital-mlid.vercel.app` servían el mismo sitio (dos proyectos de Vercel).
- **Decision:** 301 hacia la URL canónica actual (`-mlid`), para no romper enlaces ya compartidos. **Open question:** Juanes puede preferir la URL más corta; cambiarla toma minutos.

### D16 · Movimiento revisado con criterios de Emil Kowalski
- **Change:** curva ease-out más fuerte, presión en botones y opciones, hover solo con mouse, movimiento reducido con fundidos. Tabla en `SISTEMA-DE-DISENO.md`.
- **Metric:** no medible con datos; es calidad percibida. **Status:** PASSED en Chromium; en un celular real: NOT TESTED.

### D17 · Activar GA4 con el ID en el código
- **Decision:** `G-XKHGRSYFDP` como valor por defecto en `config.ts` (la variable `VITE_GA_ID` de Vercel tiene prioridad). Es un identificador público, no un secreto, y así no hay que configurarlo en los dos proyectos de Vercel. Aprobado por Juanes ("Ponlo tú").
- **No se usó el fragmento de Google tal cual:** cargaría GA sin consentimiento y la CSP bloquea scripts en línea.
- **Test:** 20 comprobaciones del aviso con el ID real; 25 pruebas funcionales. **Status:** VERIFIED (técnico). Datos: NOT YET AVAILABLE.
- **Next:** en 48 horas, revisar en GA4 → Tiempo real que lleguen visitas; marcar `generate_lead` como evento clave.

### D18 · Servicio de apps y micro apps
- **Problem:** Juanes quiere ofrecer apps; la página no las mencionaba.
- **Decision (Juanes):** micro app desde $800.000 (2–4 semanas) y app desde $2.500.000 (6–10 semanas), PWA primero y tiendas aparte.
- **Change:** página `/apps`, enlace en el menú y el pie, fila destacada en "Lo que hacemos", opción en el formulario, nota en Planes, sección 8b en los términos, redirecciones y datos estructurados.
- **Evidence:** requisitos de tiendas verificados en fuentes oficiales (`apps.md`). Demanda: UNKNOWN.
- **Metric:** clics en "Cotizar una micro app" o "Cotizar una app" (`generate_lead` con su etiqueta) y visitas a `/apps`. **Result:** NOT YET AVAILABLE.
- **Risk:** prometer apps sin una entregada; la página no muestra casos inventados.

### D19 · Blindaje legal ("que no me demanden")
- **Problem:** faltaban la política de cookies, la de reembolsos, la autorización explícita en el formulario y los datos del negocio. Además, la CSP permitía marcos de Google que no se usan.
- **Evidence:** Ley 1480, art. 50 (comercio electrónico) y art. 47; Ley 2300 de 2023; Ley 1581 (fuentes en `legal.md`).
- **Decision:** casilla obligatoria sin marcar; `/cookies` y `/reembolsos`; GA4 con datos mínimos; `frame-src 'none'`; datos del negocio en el pie.
- **Trade-off:** la casilla agrega un paso al formulario y puede bajar los envíos. Métrica: `generate_lead` con método formulario. Resultado: NOT YET AVAILABLE.
- **Residual risk:** NIT y dirección de notificación pendientes (decisión de Juanes).

### D20 · Rediseño "vitrina" del inicio
- **Problem:** Juanes percibe el diseño como genérico, "se nota que tiene IA". Usó como referencia el sitio de Apple (grabación de pantalla, 4 oct 2026).
- **Evidence:** opinión del dueño (observado). Crítica propia: rejillas de tarjetas con listas de ✓ y titulares a la izquierda iguales en cada sección; producto pequeño; patrón que repiten los competidores revisados (`gates.md`). Comportamiento de usuarios: NOT YET AVAILABLE.
- **Decision:** tomar los **principios**, no la apariencia de Apple (sec. 0: no copiar visualmente a ninguna empresa):
  - una idea por pantalla;
  - el producto como protagonista (dispositivos grandes con ejemplos);
  - titulares cortos y centrados;
  - dos acciones por vitrina;
  - fondos que alternan oscuro y claro;
  - notas al pie honestas.
  Se mantienen el naranja, el logo y el tono de Forja.
- **Change:**
  - El héroe pasa a ser una vitrina oscura centrada.
  - "Lo que hacemos" se reemplaza por vitrinas: páginas web, apps, y 4 medianas (plantillas, redes, datos y seguridad).
  - Los titulares cambian a Manrope 800; Unbounded queda solo para el logo.
  - Botones en píldora y menú translúcido.
  - Aparición suave al desplazarse, solo donde el navegador lo soporta y sin JavaScript; respeta el movimiento reducido.
  - Notas al pie: precios y ejemplos ilustrativos.
  - La sección "Plantillas" sale del inicio porque ya tiene vitrina y página propia.
- **Test:** 27 funcionales, checklist de 15 en 9 páginas, axe 0, consentimiento 20/20, R1–R4. Lighthouse móvil 98/100/100/100 (LCP 1,7 s); escritorio 100 en todo.
- **Metric:** tasa de contacto (`generate_lead` / sesiones) y clics por vitrina. **Result:** NOT YET AVAILABLE: no hay línea base, así que no se podrá atribuir un cambio de conversión al rediseño. Hipótesis: mejora la confianza percibida.
- **Risk:** un rediseño sin datos es una apuesta estética. Es reversible: rama `rediseno/vitrina`.

---

## Matriz de evidencia

| Cambio | Problema | Evidencia | Hipótesis | Solución | Métrica | Resultado | Confianza | Próximo paso |
|---|---|---|---|---|---|---|---|---|
| D1 Rediseño | Identificado | Parcial (auditoría) | Definida | Implementada | Definida | Pendiente | Media | Activar GA4 |
| D2 Trabajos | Identificado | Disponible | Definida | Implementada | Definida | Pendiente | Media | Medir clics en pestañas |
| D3 Simulador | Identificado | Parcial | Definida | Implementada | Definida e instrumentada | Pendiente | Baja–media | E1 |
| D4 Prerenderizado | Identificado | Disponible | Definida | Implementada y verificada | Definida | Técnica: verificada; tráfico: pendiente | Alta (técnica) | Search Console |
| D5 Honestidad | Identificado | Disponible | — | Implementada | Definida | Pendiente | Alta (ética) / baja (efecto) | Conseguir opiniones reales |
| D6 Textos | Identificado | Disponible | — | Implementada | No aplica | — | Alta | — |
| D7 Promesas | Identificado | Disponible | — | Aprobada por el dueño | Tiempo real de respuesta/entrega | No disponible aún | Media | Anotar tiempos de los primeros clientes |
| D8 Hash | Identificado | Reproducido | — | Implementada | Prueba R1/R2 | VERIFIED | Alta | Regresión permanente |
| D9 Errores | Identificado | Reproducido | Definida | Implementada | `exception` | Técnico: VERIFIED; negocio: pendiente | Media | Activar GA4 |
| D10 Veracidad | Identificado | Disponible | — | Implementada | No aplica | VERIFIED | Alta | — |
| D11 Veto | Identificado | Disponible | — | Implementada | Bloqueo probado | VERIFIED | Alta (alcance limitado) | Revisar reglas cada ciclo |

### D21 · Logo nuevo: martillo y golpe (opción C)
- **Problem:** Juanes propuso como logo una imagen generada con IA (estilo ciberpunk). Crítica de Claude: demasiado detalle, no se lee a 16 px y se parece a muchos logos de IA.
- **Evidence:** hoja comparativa con 3 opciones (yunque y cursor, F de dos piezas, martillo y golpe), probadas en negro, blanco y naranja, a 32 y 16 px reales. Juanes eligió la **C** (4 oct 2026, 23:19). Claude recomendaba la B por legibilidad a 16 px; la C también se lee a ese tamaño. Opinión de clientes: NOT YET AVAILABLE.
- **Decision:** martillo inclinado en el momento del golpe con tres chispas, dentro del cuadro naranja de siempre (martillo grafito, chispas blancas). Se mantienen el naranja, Unbounded para el nombre y el cuadro de 32 px.
- **Change:** `Navbar.tsx` (componente `Logo`, usado en el menú y en el pie), `index.css` (`.logo__fondo`, `.logo__martillo`, `.logo__chispas`), `public/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icon-512.png` y `og.jpg` regenerados.
- **Riesgo residual:** el martillo es un símbolo común; no se hizo búsqueda de marcas registradas parecidas (NOT TESTED). Antes de registrar la marca en la SIC conviene revisarlo.

### D22 · Quitar el "mismo cuadro para todo"
- **Problem:** Juanes (captura del celular, 4 oct 2026, 23:23): "el mismo tipo de tarjeta que encierra la información es la misma para toda la página, se nota hecha por IA".
- **Evidence:** auditoría de capturas a 1440 y 390 px. Las 6 vitrinas repetían la misma fórmula: etiqueta naranja centrada, titular centrado, subtítulo, dos botones en píldora y una imagen abajo. 4 de ellas, además, dentro del mismo cuadro gris redondeado. Todos los títulos de sección también iban centrados.
- **Decision:** cada servicio tiene su propia composición y ninguna usa cuadros:
  - Web: texto a la izquierda con una ficha técnica de precio y tiempo, y el portátil saliéndose por la derecha.
  - Apps: fondo oscuro, los celulares primero y el texto a la derecha.
  - Plantillas y redes: una sola sección con dos ofertas separadas por líneas y una tira de piezas reales que cruza la pantalla.
  - Datos y seguridad: dos columnas con líneas, como un libro de cuentas.
  - Numeración 01–05 en lugar de la etiqueta naranja; títulos de sección alineados a la izquierda; solo el héroe queda centrado.
- **Change:** `Vitrinas.tsx` reescrito; `index.css` (se quitan `.tiles-grid`, `.tile--half`, `.fan`, `.data-card`, `.secure-card`; se agregan `.feat`, `.specs`, `.strip`, `.reel`, `.ledger`, `.link-arrow`).
- **Validación:** build con veto OK; lint y tipos OK; 27 funcionales (el enlace dentro de una frase está exento); axe 0 en 9 páginas; checklist de 15 OK; S1–S4 OK; Lighthouse móvil 98/100/100/100, LCP 2,0 s, CLS 0,012. Opinión de clientes: NOT YET AVAILABLE.

### D23 · Operación, pruebas automáticas y DESIGN.md (videos del 4 oct, noche)
- **Problem:** Juanes pidió aplicar sin excepción 10 capturas y 2 videos: 6 y 4 errores al lanzar una app, cómo diseñar con un DESIGN.md y qué hacer antes de publicar una web. Pidió además llevar la página al nivel de Apple y superarlo.
- **Evidence:** matriz punto por punto en `lanzamiento.md` (A1–D4). Los videos no tienen transcripción: se leyeron los subtítulos cuadro por cuadro.
- **Decision:**
  - Aplicar al sitio lo que le corresponde y llevar a `apps.md` lo que solo existe en una app: límite de solicitudes, índices, caché de datos, topes de gasto y Sentry.
  - No agregar PostHog ni Sentry al sitio: duplicarían terceros y el aviso de cookies sin responder una pregunta nueva. Sentry queda en el backlog porque requiere la cuenta de Juanes.
  - Del sistema de Apple (Refero) se toman los principios: sin sombras, capas con color y líneas, un solo color de acción y titulares de peso medio.
  - La recomendación automática de UI UX Pro Max (negro y dorado, Cormorant) se descarta porque contradice la marca.
- **Change:**
  - `DESIGN.md` nuevo en la raíz del proyecto.
  - Sin sombras en el contenido (`--sombra-1` pasa a ser una línea de 1 px; `--sombra-flotante` queda solo para lo que flota) y titulares en Manrope 700.
  - El menú marca la sección visible (`aria-current`).
  - Evento `view_section`.
  - Títulos, descripción y datos estructurados con Bogotá.
  - Ficha de `/apps` con límites, caché, índices y topes de gasto.
  - `npm test` con 5 suites (Playwright y axe) y la CI de GitHub `pruebas.yml`.
  - `backlog.md` nuevo.
- **Hallazgo nuevo:** Vercel Hobby es solo para uso no comercial (backlog #2), y la decisión es de Juanes.
- **Validación:** `npm test` con 183 comprobaciones en verde. Lighthouse móvil 98/100/100/100 (LCP 2,1 s, CLS 0,013) y escritorio 100/100/100/100. Build con veto y lint en verde.

### D24 · Celular sin nada cortado y recarga al inicio
- **Problem:** Juanes (capturas del celular, 4 oct 2026, 23:57):
  - en el celular, el portátil de ejemplo y la tira de piezas se salían por el borde y se veían cortados;
  - al recargar, la página quedaba a mitad, tanto en celular como en computador.
- **Evidence:** auditoría de elementos cortados en 9 páginas a 320, 360, 390, 430 y 768 px. Además de lo reportado aparecieron otros 4 casos: las pestañas de Trabajos, las tablas de `/cookies` y `/reembolsos` (con desplazamiento lateral), un botón largo en `/plantillas-canva` a 360 px y la base del portátil a 768 px. Recarga: reproducida. Con la página a 3000 px, al recargar volvía a 2574 px. El navegador restaura la posición y el #ancla.
- **Decision:** en celular y tableta nada se sale del borde (el efecto de "salirse por la derecha" queda solo en computador). Al recargar, la página empieza arriba; un enlace con #ancla que llega de afuera sigue llevando a su sección.
- **Change:**
  - `mount.tsx`: `scrollRestoration = 'manual'`; en una recarga se quita el #ancla y se vuelve arriba.
  - `index.css`:
    - el portátil cabe completo;
    - la tira de piezas pasa a cuadrícula de 3 y 2 columnas con 6 piezas cuadradas;
    - pestañas de 2 por fila;
    - los botones largos bajan de línea;
    - las tablas legales se muestran como bloques con etiquetas (`data-label`).
- **Prevención:** nuevas pruebas automáticas: "recargar empieza arriba" en escritorio y celular, "un enlace con #ancla sí lleva a la sección" y "nada cortado por el borde" (9 páginas × 5 anchos). Total: 234 comprobaciones en verde.

### D25 · Los 20 puntos de "una web que no trae clientes"
- **Problem:** Juanes pidió aplicar "como un experto, cero errores" el video de @luisalvarezweb (5 oct 2026).
- **Evidence:** matriz en `lanzamiento.md`. Hallazgos:
  - 4 servicios sin página propia;
  - el título del inicio era un lema que no decía qué se vende;
  - en la vitrina de apps, el botón principal no llevaba al contacto;
  - un enlace roto en `/gracias`;
  - la marca no aparece en Google.
- **Decision:**
  - Crear las 4 páginas con contenido real y sin precios inventados: donde no hay precio aprobado dice "se cotiza". Esto revierte la decisión del 4 oct de no crear páginas por servicio: ahora hay contenido propio suficiente para cada una (incluye, muestra y preguntas).
  - El título dice qué se ofrece y el lema queda como etiqueta.
  - Un botón principal por sección.
- **Change:**
  - `src/servicios.ts` y `src/pages/Servicio.tsx`, más 4 `.html` con datos estructurados `Service`.
  - Pie con la columna "Servicios".
  - 7 redirecciones cortas (`/web`, `/diseno`, `/seguridad`…).
  - Título del héroe, botones de la vitrina y enlaces de las vitrinas a sus páginas.
  - `whatsapp.md` con los mensajes automáticos.
  - `tests/veinte-puntos.mjs`.
- **Validación:** `npm test`, 364 comprobaciones en verde (6 suites). Lighthouse móvil: inicio 98/100/100/100 (LCP 2,0 s) y /paginas-web 98/100/100/100 (LCP 1,9 s). Se quitó la opacidad de la animación de entrada: Lighthouse medía el texto a medio aparecer y marcaba un contraste insuficiente.

### D26 · Tienda de ejemplo del kit para vender por WhatsApp
- **Problema:** el estudio de mercado del 16 dic 2026 eligió el "kit para vender por WhatsApp" como la idea para construir ya. Juanes pidió desarrollarlo juntos ("código, funciones…").
- **Evidencia:** *Inferido* del estudio: los negocios pequeños de Bogotá venden por WhatsApp y responden las mismas preguntas en cada chat (precio, total, domicilio, cómo pagar). Bre-B ya tiene llaves para personas y comercios. *Hipótesis* por validar con clientes reales: una tienda que arma el pedido reduce los mensajes de ida y vuelta.
- **Decisión:**
  - Una página demostrativa, `/demo-tienda`, con un negocio inventado (Dulce Esquina) y marcada "Ejemplo ilustrativo" arriba. Los precios, los productos y la llave `@dulceesquina` son de muestra.
  - Sin servidor ni pagos: el pedido sale como texto en un enlace `wa.me`. En la demo llega al WhatsApp de Forja, con una línea que dice que es una prueba.
  - `noindex`, fuera del sitemap y sin enlace desde el menú hasta que Juanes la apruebe.
  - Sin fotos inventadas: el catálogo es una lista con precio y cantidad. Las fotos se agregan con cada cliente real.
- **Cambio:** `demo-tienda.html`, `src/entries/demo-tienda.tsx`, `src/pages/DemoTienda.tsx`, estilos al final de `src/index.css`, registro en `vite.config.ts` y `src/entry-server.tsx`, `tests/demo-tienda.mjs` y `/demo-tienda` en `tests/accesibilidad.mjs`.
- **Seguridad:** lo que escribe el visitante solo se muestra como texto de React y se codifica con `encodeURIComponent` (`waLink`). Campos con `maxLength`. El portapapeles se usa solo al pulsar "Copiar llave" y, si el navegador no deja, se pide copiar a mano.
- **Pendiente:** decidir el precio del kit, si la demo se enlaza desde `/apps` y si el mensaje de prueba debe llegar a otro número.

### D27 · Cuentas del día de ejemplo (micro app junto al kit para vender por WhatsApp)
- **Problema:** el estudio de mercado del 16 dic 2026 puso como primera necesidad llevar las cuentas del negocio desde el celular. Juanes dijo "Ve armando cosas y vamos mirando".
- **Evidencia:** DANE, Encuesta de Micronegocios 2025 (24 ciudades): 58,2% no lleva registro contable, 83,9% usa celular y solo 17,4% tiene computador. Fenalco (mayo 2026): 85,45% de los tenderos no tiene datáfono. *Hipótesis* por validar con clientes reales: anotar en segundos, ver el fiado y cuadrar la caja reemplaza el cuaderno.
- **Decisión:**
  - Página demostrativa `/demo-cuentas` con el mismo negocio inventado de D26 (Dulce Esquina). Los datos del negocio pasan a `src/demo/dulceEsquina.ts` para que las dos demos usen los mismos productos y precios.
  - Anota ventas (efectivo, Nequi, Bre-B o fiado) y gastos; lleva la lista de fiado con botón "Cobrar" por WhatsApp y registro de pago; cierre de caja con base, efectivo esperado y diferencia; resumen del día por WhatsApp.
  - Sin servidor: los movimientos se guardan solo en `localStorage` del navegador (clave `forja:demo-cuentas:v1`). Lo guardado se lee después de montar para no romper la hidratación, y cualquier dato inválido se descarta.
  - Los cobros y el resumen abren WhatsApp sin destinatario (`wa.me/?text=`) y llevan `data-no-lead`, para que la analítica no los cuente como contactos con Forja.
  - `noindex`, fuera del sitemap y del menú. La tienda de ejemplo enlaza a esta página.
- **Cambio:** `demo-cuentas.html`, `src/entries/demo-cuentas.tsx`, `src/pages/DemoCuentas.tsx`, `src/demo/dulceEsquina.ts`, estilos al final de `src/index.css`, `src/analytics.ts` (`data-no-lead`), registro en `vite.config.ts` y `src/entry-server.tsx`, `tests/demo-cuentas.mjs` y `/demo-cuentas` en `tests/accesibilidad.mjs`.
- **Pendiente:** decidir si va dentro del mismo kit o como producto aparte, el precio, y si una versión real necesita cuentas en la nube para usarla en dos celulares.

### D28 · Autoevaluación de ejemplo para la visita sanitaria
- **Problema:** el estudio de mercado del 16 dic 2026 encontró que la mayoría de negocios de comida en Bogotá no pasa la visita sanitaria a la primera. En 2025, 26% salió favorable y 61,3% favorable con requerimientos (SaluData). La lista oficial de autorregulación es Cumplo/No cumplo, no da puntaje y pide cumplir el 100% antes de pedir la visita. Juanes pidió seguir armando prototipos.
- **Evidencia:** requisitos que publica la Alcaldía para restaurantes (bogota.gov.co, 26 jun 2025; Ley 9 de 1979 y Resolución 2674 de 2013). No se encontraron apps privadas ni precios de asesores. *Hipótesis* por validar: un porcentaje con puntos críticos y un plan en orden ayuda al dueño a prepararse y a asesores a vender acompañamiento.
- **Decisión:**
  - Página demostrativa `/demo-visita-sanitaria` con 18 puntos en cinco bloques. Respuestas Cumplo, A medias, No cumplo o No aplica (1, 0,5, 0 o fuera de la cuenta), como el proyecto de bienestar animal de Juanes, sin usar su nombre ni su marca.
  - Cinco puntos críticos (plan de saneamiento, certificado médico, agua potable y alcantarillado, lavado de manos, temperatura de almacenamiento). Si uno no se cumple del todo, el nivel es "Riesgo alto" aunque el porcentaje sea alto. "Listo para pedir la visita" exige el 100% con todo respondido.
  - Plan de trabajo con los críticos primero, aviso de vencimiento del certificado médico (un año, Res. 2674) y plan por WhatsApp sin destinatario con `data-no-lead`.
  - Aviso visible: ejemplo ilustrativo, no es herramienta oficial, la visita y la lista oficial son gratis. Guardado solo en `localStorage` (`forja:demo-visita:v1`), leído después de montar y validado. `noindex`, fuera del sitemap y del menú.
- **Cambio:** `demo-visita-sanitaria.html`, `src/entries/demo-visita-sanitaria.tsx`, `src/pages/DemoVisitaSanitaria.tsx`, estilos al final de `src/index.css`, registro en `vite.config.ts` y `src/entry-server.tsx`, `tests/demo-visita-sanitaria.mjs` y la página en `tests/accesibilidad.mjs`.
- **Pendiente:** listas por tipo de negocio (panadería, cafetería, estética), validar los puntos con la lista oficial completa y con un asesor real, y decidir a quién se vende (dueño o asesor).

### D29 · Hoja de vida de ejemplo para primer empleo
- **Problema:** el estudio de mercado del 16 dic 2026 encontró que 70,2% de los jóvenes nombra la falta de experiencia como su principal barrera, y solo 11,8% de las empresas contrata sin experiencia. Juanes pidió seguir armando prototipos, con foco en jóvenes.
- **Evidencia:** las herramientas que se usan hoy son plantillas genéricas (Canva gratis) o planes pagos de afuera (Kickresume, desde USD 8 al mes). elempleo.com vende una membresía de $35.000 por tres meses con asesoría grupal. *Hipótesis* por validar: una hoja de vida armada con proyectos, con consejos que se ajustan a lo escrito, le sirve más a quien no tiene experiencia que una plantilla bonita.
- **Decisión:**
  - Página demostrativa `/demo-primer-empleo`: datos, perfil, hasta 4 proyectos (qué hiciste y qué cambió), habilidades separadas por coma, formación e idiomas.
  - Siete consejos que se marcan solos (contacto, perfil de 120 a 450 caracteres, 2 proyectos, resultado en cada uno, un número, 5 habilidades, formación). Vista previa en vivo y PDF con `window.print()` y estilos de impresión que dejan visible solo la hoja.
  - Los enlaces de proyectos solo se vuelven enlace si empiezan por `https://`. Aviso de no poner documento ni dirección.
  - Guardado solo en `localStorage` (`forja:demo-primer-empleo:v1`), leído después de montar y limpiado campo por campo. La analítica solo cuenta el clic de PDF, nunca el contenido. `noindex`, fuera del sitemap y del menú.
- **Cambio:** `demo-primer-empleo.html`, `src/entries/demo-primer-empleo.tsx`, `src/pages/DemoPrimerEmpleo.tsx`, estilos al final de `src/index.css`, registro en `vite.config.ts` y `src/entry-server.tsx`, `tests/demo-primer-empleo.mjs` y la página en `tests/accesibilidad.mjs`.
- **Pendiente:** probarla con 5 estudiantes reales, decidir si se vende a colegios, universidades o fundaciones, y si una versión real ajusta los consejos a una vacante pegada por la persona.

### D30 · Aviso de facturación electrónica de ejemplo
- **Problema:** muchos dueños de tiendas, peluquerías e independientes en Bogotá no saben cuánto les falta para tener que facturar electrónicamente y cobrar IVA. Se enteran tarde, cuando ya pasaron el tope. Juanes pidió seguir armando prototipos mientras sigue el estudio de mercado.
- **Evidencia:** el parágrafo 3 del artículo 437 del Estatuto Tributario pone el tope en 3.500 UVT de ingresos del año anterior o del año en curso: $174.296.500 para 2025 y $183.309.000 para 2026. Las mismas 3.500 UVT aplican a contratos y a consignaciones, y hay condiciones que obligan aunque no se llegue al tope (más de un establecimiento, franquicia, usuario aduanero). Siigo y Alegra venden la factura, no el aviso previo. La DIAN tiene un servicio gratuito de facturación. *Hipótesis* por validar: un aviso simple de "qué tan cerca estás" sirve como gancho para venderle al negocio la habilitación y el acompañamiento.
- **Decisión:**
  - Página demostrativa `/demo-aviso-facturacion`: ingresos de 2025, ventas de 2026 hasta un mes, contrato más grande, consignaciones y tres preguntas de condiciones. Una barra por medida con su porcentaje del tope.
  - Estados "Por ahora sigues como no responsable de IVA", "Estás cerca del tope" (80% o más, o si la proyección del año pasa el tope) y "Ya te toca facturar electrónicamente". Nota aparte para el Régimen Simple.
  - Pasos a seguir y aviso claro de que no es asesoría tributaria ni una herramienta de la DIAN. No usa marca de la DIAN.
  - Guardado solo en `localStorage` (`forja:demo-facturacion:v1`), leído después de montar y validado campo por campo. La analítica solo cuenta el estado al cambiar, nunca los montos. `noindex`, fuera del sitemap y del menú.
- **Cambio:** `demo-aviso-facturacion.html`, `src/entries/demo-aviso-facturacion.tsx`, `src/pages/DemoAvisoFacturacion.tsx`, estilos al final de `src/index.css`, registro en `vite.config.ts` y `src/entry-server.tsx`, `tests/demo-aviso-facturacion.mjs` y la página en `tests/accesibilidad.mjs`.
- **Pendiente:** actualizar la UVT de 2027 cuando la DIAN la fije en firme (el borrador del 25 nov 2026 propone $55.673), revisar las reglas con un contador y probarla con 5 tenderos reales.

### D31 · Cuánto subir los precios en 2027, de ejemplo
- **Problema:** en enero de 2027 les suben a la vez el salario mínimo, el arriendo y la mercancía a tiendas, panaderías y peluquerías de Bogotá. Muchos suben precios a ojo, o no los suben y pierden margen. Juanes pidió seguir armando prototipos mientras sigue el estudio de mercado.
- **Evidencia:** el mínimo de 2027 quedó en $1.927.746 (+10,1%) y el auxilio de transporte en $294.254 (acuerdo del 15 dic 2026; falta el decreto). Un empleado con el mínimo cuesta unos $3.273.624 al mes si el negocio paga salud, SENA e ICBF y unos $3.013.378 si está exonerado (art. 114-1 del Estatuto Tributario). La Ley 820 deja subir el arriendo hasta el IPC del año anterior, que el DANE publica en enero; en noviembre de 2026 iba en 6,62%. Fenalco (mayo 2026) encontró que 47% de los comerciantes ya tenía menos margen. Las calculadoras que hay en Colombia hacen un solo costo (nómina, liquidación o arriendo), no el precio final. *Hipótesis* por validar: una cuenta que junta todo y da "sube un X%" sirve de gancho para vender las cuentas del día o la lista de precios.
- **Decisión:**
  - Página demostrativa `/demo-precios-2027`: un mes normal de 2026 (ventas, mercancía, arriendo, servicios, otros), empleados con mínimo y si paga aportes, y los porcentajes de inflación y arriendo editables (6,6% por defecto).
  - Dos resultados: subir para seguir ganando lo mismo en pesos (el principal) y subir para mantener el margen. Si los gastos ya pasan las ventas, lo dice y da solo el porcentaje para no perder. Desglose por gasto y un precio de muestra redondeado hacia arriba a $50 (menos de $2.000) o $100.
  - Supone que se venden las mismas cantidades, y lo dice. Aviso claro de que no es asesoría contable.
  - Guardado solo en `localStorage` (`forja:demo-precios-2027:v1`), leído después de montar y validado campo por campo. La analítica solo cuenta que se vio un resultado, nunca los montos. `noindex`, fuera del sitemap y del menú.
- **Cambio:** `demo-precios-2027.html`, `src/entries/demo-precios-2027.tsx`, `src/pages/DemoPrecios2027.tsx`, estilos al final de `src/index.css`, registro en `vite.config.ts` y `src/entry-server.tsx`, `tests/demo-precios-2027.mjs` y la página en `tests/accesibilidad.mjs`.
- **Pendiente:** cambiar los valores cuando salga el decreto del mínimo y el IPC de 2026 en enero, revisar la cuenta de prestaciones con un contador y probarla con 5 tenderos reales.
