# Banco de Preguntas Técnicas — Defensa de Título UNAB

> Orientado a la evaluación declarada por la comisión: **explicar, justificar y defender con evidencia concreta las decisiones de ingeniería tomadas**.

---

### 1. ¿Por qué no dejar que Gemini calcule precios o consulte los horarios directo en el prompt? (`ADR-01`)
- **Decisión:** Desacoplar la inferencia semántica (**Gemini 2.5 Flash + Zod**) de las reglas de negocio (**`src/cotizador.js`**, **`src/arneses.js`**, **`src/agenda.js`**).
- **Por qué:** Un LLM es probabilístico; con temperatura cero igual puede equivocar cálculos de IVA (`19%`), inventar precios ante instalaciones no estándar o aceptar un bloque ya ocupado.
- **Cómo funciona:** Gemini solo extrae intención y entidades (`tipo_solicitud`, `equipo_tipo`, `equipo_marca`, `cantidad_equipos`, `reunion_fecha`, `reunion_hora`). Luego:
  1. `aplicarArnes()` (`src/arneses.js`) valida contra catálogo real de Kronos tolerando typos y capacidades en BTU/kW/TR, y sanitiza lo inexistente a `[dato por confirmar]`.
  2. `calcularCotizacionBorrador()` (`src/cotizador.js`) aplica las **34 tarifas preventivas (`D01–E02`)** o retorna `null` en **Opción A** (Instalación, Cotización/Suministro, Arriendo, Reparación, Proyecto Comercial y Rooftop `> 50 TR`).
- **Evidencia:** `test/arneses.test.js` + `test/fortalecimiento.test.js`, `src/cotizador.js` (`91,21%` líneas) y `src/arneses.js` (`97,59%` líneas).

---

### 2. ¿Por qué PostgreSQL (Supabase) y no MongoDB/JSON para este prototipo? (`ADR-02`)
- **Decisión:** Modelo relacional PostgreSQL (`pg` Pool SSL) con 5 tablas operativas en `supabase/migrations/` + `src/db.js`.
- **Por qué:** Teníamos dos requisitos críticos imposibles de garantizar con JSON en disco o sin control transaccional fuerte:
  1. **Cero topones simultáneos en agenda (`public.reuniones`):** combinamos validación previa (`src/agenda.js`), bloqueo pesimista a nivel de fila **`SELECT ... FOR UPDATE`** dentro de transacción `BEGIN/COMMIT` e **índice único parcial `uq_reuniones_slot_activo`** (`WHERE estado <> 'cancelada'`), capturando `SQLSTATE 23505` para responder `HTTP 409 HORARIO_OCUPADO` con las 3 horas cercanas disponibles. Al unificar visitas técnicas con la Agenda de Benjamín (`caso_id` + `duracion_bloques` `1..5` + reprogramación Drag & Drop), verificamos traslape de intervalos completos sin cruzar almuerzo (`13:00–14:00`) ni fin de jornada.
  2. **Concurrencia en tickets (`public.casos_triage`):** `PATCH /api/tickets/:id` usa concurrencia optimista con `expected_updated_at` (`HTTP 409 Conflict`), paginación por cursor `updated_at+id` con microsegundos (`KRON2-152`), ingreso manual (`POST /api/tickets`) y dirección/contacto propios por ticket (`cliente_nombre`, `sucursal_comuna`, `sucursal_direccion`) para clientes multi-sucursal.
- **Evolución real post-Sprint 3:** Cerramos la deuda `DT-02` migrando historial de chat y deduplicación a **`public.conversaciones_bot`** y **`public.webhook_mensajes_procesados`** con **Row-Level Security (`RLS`)** habilitado.

---

### 3. ¿Cómo evitan mensajes duplicados o pérdida de conversación si Render reinicia el contenedor?
- **Deduplicación (`src/server.js` + `src/db.js`):** Meta puede reintentar webhooks si no recibe `HTTP 200` a tiempo. Cada entrega se registra atómicamente por `clave_dedupe` (`wamid` / hash) en **`public.webhook_mensajes_procesados`** (`ON CONFLICT DO NOTHING`) con ventana de expiración (`15 min`). Si ya fue procesado, el webhook responde `HTTP 200` e ignora el duplicado sin duplicar tickets ni llamar a Gemini dos veces.
- **Memoria persistente:** `src/brain.js` hidrata y persiste cada turno en **`public.conversaciones_bot`** (límite contextual de turnos y ventana temporal). Si un contenedor Free de Render entra en suspensión o hace redeploy, el siguiente mensaje retoma el contexto desde Postgres y `/reset` cierra ordenadamente casos `en_proceso` y limpia el historial.

---

### 4. ¿Por qué ensamblar el PDF en binario a mano (`%PDF-1.4`) en vez de usar Puppeteer o una librería con navegador? (`ADR-03`)
- **Decisión:** Ensamblador nativo puro en JavaScript (`src/pdfGenerator.js`).
- **Por qué:** Nuestro servidor corre en **Render Free (512 MB RAM)**. Levantar un Chromium headless con Puppeteer consume `> 300 MB` RAM base y latencias de `1,5 a 4 s` por documento, arriesgando caída por *Out Of Memory* bajo ráfagas concurrentes.
- **Resultado medido:** Emite un `%PDF-1.4` corporativo válido con logo InterChile en **`< 5 ms`** en memoria (`~60 KB`), alcanzando **`p95 = 122,67 ms`** bajo prueba de carga HTTP de `125` solicitudes concurrentes (`test` + `load-test-report.json`), con `98,01%` de cobertura en `pdfGenerator.js`.

---

### 5. ¿Cómo aseguraron seguridad si la URL en Render es pública? (`RNF-02`)
- **Webhook Meta (`POST /webhooks/meta`):** Verifica la firma criptográfica **`x-hub-signature-256` (`HMAC-SHA256`)** usando `crypto.timingSafeEqual` sobre el `rawBody` antes de procesar o invocar a Gemini (`401/403` si falla).
- **API Administrativa (`/api/*`):** Protegida mediante Bearer Token privado **`TRIAGE_API_TOKEN`** aislado (si falta o intenta reutilizar secretos de Meta/Gemini devuelve **`503`** controlado). Nunca exponemos tokens en el HTML servido al navegador ni en Git.
- **Base de datos y dependencias:** `.env` fuera de Git, tablas auxiliares de bot con **`ENABLE ROW LEVEL SECURITY`** en Supabase, y remediación vía `npm audit fix` logrando **`0` vulnerabilidades críticas ni altas**.

---

### 6. ¿Qué hicieron cuando el sistema externo ERP Kronos 2.0 no estuvo listo a tiempo? (`R-15`)
- **Gestión del riesgo `R-15`:** Desacoplamos la dependencia desde la arquitectura con dos contratos:
  1. **Adaptador de catálogo (`src/kronos.js`):** Implementa consulta HTTP Bearer hacia `GET /api/kronos/catalogo` con timeout de `5 s`; mientras el servidor remoto no esté habilitado, degrada automáticamente al catálogo validado en memoria/local (`catalogo_verificado: false` cuando aplica o catálogo oficial `D01–E02`) sin botar la atención.
  2. **Autonomía operativa (Contingencia `R-15`):** Construimos el Dashboard de tickets (`PATCH` estados + visitas `409`) y la Agenda de Benjamín dentro del propio proyecto, cumpliendo además el contrato paginado **`KRON2-152`** para sincronización futura apenas se configuren `KRONOS_API_BASE_URL` y `KRONOS_CATALOGO_TOKEN`.

---

### 7. ¿Cómo validaron rendimiento y calidad? ¿Tienen limitaciones honestas en esas mediciones?
- **Separación Verificación vs. Validación:**
  - *Verificación (código):* `9/9` suites y **`107/107 PASS`** en Jest (`7,15 s` en consola real Windows), **`90,50%` de líneas cubiertas** (`100%` en `metricsStore.js`, `98,01%` en `pdfGenerator.js`, `97,59%` en `arneses.js` y `95,85%` en `agenda.js`).
  - *Validación & Carga (`ISO/IEC 25010`):* Carga HTTP local con `N=50` usuarios (`500` requests -> `500/500 OK`, `p95 = 169,06 ms`, PDF `p95 = 122,67 ms`) y concurrencia WhatsApp `N=20` usuarios simultáneos sin mezcla de sesiones. En producción real WhatsApp+Gemini medimos **`~2,67 s` promedio** (`SLA < 4,0 s`).
- **Transparencia ante la comisión (qué es simulado vs. real):** En las pruebas automatizadas Jest/carga HTTP, las llamadas externas a Gemini y Meta se simulan con mocks deterministas para medir estabilidad del backend sin quemar cuotas; el flujo E2E completo contra APIs reales se valida directamente en Render + WhatsApp `+56 9 7235 2751`.

---

### 8. Si alguien manda una foto de la etiqueta del equipo o una nota de voz, ¿el bot ya los lee con IA?
- **Respuesta honesta y precisa:**
  - Para **imágenes**, el bot **no se queda mudo ni pierde el registro**: detecta `type = 'image'`, lee el pie de foto (*caption*) si viene incluido, fuerza **`tiene_fotos = true`** para dejar constancia visual al técnico en el ticket y responde pidiendo el detalle por escrito (marca/equipo/síntoma). **No realiza visión computacional (OCR) sobre los píxeles de la placa**; eso queda priorizado como trabajo futuro para no introducir latencia ni alucinaciones de lectura.
  - Para **audios/notas de voz**, responde cortésmente guiando al cliente para que resuma brevemente su caso por texto.

---

### 9. ¿Cuál fue el defecto o cambio de último minuto más importante que corrigieron?
1. **Enum vacío `''` en Gemini (`c7167be`):** El esquema Zod enviaba cadena vacía en `reunion_modalidad` causando `400` en la API de Gemini; se corrigió usando valores enumerados válidos / opcionales.
2. **Reset sin cierre de caso (`92eb4ff`):** Al reiniciar con `/reset` quedaban tickets abiertos con cotizaciones viejas; se agregó `cerrarCasosEnProcesoPorTelefono()` en transacción.
3. **Pruebas sensibles al paso del calendario (`test/db-contrato.test.js`):** Detectamos en pre-defensa que fechas fijas (`2026-12-01`) fallaban al quedar en el pasado (`FECHA_PASADA 400`); se refactorizaron a días hábiles dinámicos futuros (`siguienteDiaHabil`).
4. **Refinamiento UX & Sucursal por Ticket (`8dcb4d3` + Sync WA-Tickets):** Simplificamos la bandeja de tickets a 4 filtros (`Pendientes`, `Agendados`, `Resueltos`, `Todos`) con `+ Nuevo Ticket`, unificamos visitas desde WhatsApp y Dashboard vinculando `caso_id` <-> `casos_triage ('agendado')`, añadimos duración multi-hora (`1h–5h`) + desambiguación de dos horarios en `brain.js` + Drag & Drop atómico, y separamos `cliente_nombre / sucursal_comuna / sucursal_direccion` por folio, recuperando **`107/107 PASS`**.
