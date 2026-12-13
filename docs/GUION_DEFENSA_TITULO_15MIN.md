# Guion de Defensa de Título UNAB (15 Minutos: Exposición + Demo MPV)

> **Fecha de Defensa:** Lunes `14 de diciembre de 2026` (`13:00+` hrs) · **Sede Santiago**  
> **Presentación:** [`docs/Defensa_Proyecto_Titulo_UNAB_InterChile.pptx`](./Defensa_Proyecto_Titulo_UNAB_InterChile.pptx) (**15 láminas** sobre plantilla oficial UNAB; Lámina 16 eliminada).  
> **Informe Final UNAB:** [`docs/Informe_Final_Proyecto_Titulo_InterChile_2026.docx`](./Informe_Final_Proyecto_Titulo_InterChile_2026.docx)  
> **Ambiente Productivo:** `https://bot-triage-interchile.onrender.com/dashboard` · WhatsApp Oficial **`+56 9 7235 2751`**

---

## 0. Checklist Pre-Defensa (10 minutos antes de entrar)

1. **Despertar instancia Render** (evitar cold start del plan gratuito): abrir `https://bot-triage-interchile.onrender.com/healthz` y validar **`OK`**.
2. **Dejar 4 pestañas listas en el navegador / escritorio:**
   - **PowerPoint:** `docs/Defensa_Proyecto_Titulo_UNAB_InterChile.pptx` en Modo Presentador / Pantalla completa.
   - **Dashboard InterChile:** `https://bot-triage-interchile.onrender.com/dashboard` ya autenticado con `TRIAGE_API_TOKEN` (badge verde **`Conectado`**).
   - **WhatsApp Web:** abierto en el chat con **`+56 9 7235 2751`** (dejar los mensajes de prueba copiados aparte para pegarlos rápido sin tipeo).
   - **GitHub + Jira (pestañas de respaldo):** `github.com/Afkllife2/bot-triage-interchile` + Tablero Jira `AAI` *(AAI-25/90/98/102 en Sprint 3 + `AAI-94` ya en `Listo` aislada como Auditoría QA tras feedback de Review)*.
3. **Verificar bloques libres del miércoles `2026-12-16`:** antes de partir, entrar a la pestaña **Agenda Benjamín** y mirar qué bloques de la semana están verdes (ej. **`11:00`** o **`15:00`** del miércoles `2026-12-16`).
4. **Plan B obligatorio:** si falla internet o Meta Cloud API en el auditorio, no perder tiempo depurando en vivo — pasar directo a la **Lámina 14** con el mosaico completo y narrar los 3 flujos sobre las capturas reales (o video pregrabado local si decides grabar uno antes del lunes).

---

## 1. Distribución Exacta del Reloj (`0:00 – 14:45`)

- **Bloque A — Contexto, Propuesta y Diseño (`0:00 – 4:45` · Láminas 1–6):** `4 min 45 s`
- **Bloque B — Planificación, Git, Pruebas y Release (`4:45 – 8:50` · Láminas 7–13):** `4 min 05 s`
- **Bloque C — Demo Funcional en Vivo del MPV (`8:50 – 13:30` · Lámina 14):** `4 min 40 s`
- **Bloque D — Cierre y Conclusiones (`13:30 – 14:45` · Lámina 15):** `1 min 15 s`
- *(Colchón de seguridad: **15 segundos** antes del límite de `15:00`).*

---

## 2. Guion Lámina a Lámina

### Lámina 1 · Portada (`0:00 – 0:25`)
> *"Buenos días miembros de la comisión. Soy Carlos González Salgado y presento mi Proyecto de Título: **Agente Autónomo de Triage Comercial, Cotización PDF y Agenda Inteligente**, desarrollado para la empresa real **InterChile Clima SpA** junto a su gerente comercial, **Benjamín Yáñez**."*

### Lámina 2 · 01 · Contextualización (`0:25 – 1:15`)
> *"InterChile Clima SpA atiende sistemas de climatización residencial y comercial. En su operación diaria, **más del 80% de solicitudes y urgencias llegan por WhatsApp**.*
> *Como muestra el flujo inferior **AS-IS vs. TO-BE**, antes un cliente que escribía de noche esperaba **4 a 12 horas**, el equipo perdía **15 a 40 minutos** pidiendo datos básicos por chat y existía riesgo de errores de IVA o topones de agenda.*
> *Con el MPV pasamos a atención autónoma en **~2,67 segundos** conectada directo al panel de Benjamín."*

### Lámina 3 · 02 · Problema y Solución Propuesta (`1:15 – 2:15`)
> *"La causa raíz era triple: falta de canal 24/7 estructurado, riesgo de que un LLM invente marcas o montos, y una agenda desconectada.*
> *Por eso diseñamos una solución que **separa la conversación del negocio**: Gemini 2.5 Flash conversa y entiende al cliente en WhatsApp, pero la validación de equipos, los precios y los bloqueos horarios corren en código determinista y PostgreSQL."*

### Lámina 4 · 03 · Requerimientos del MPV (`2:15 – 3:05`)
> *"Modelamos con **Camino A (UML)**. A la izquierda están los **8 Casos de Uso** con sus 4 actores: Cliente WhatsApp, Meta Cloud API, el encargado Benjamín Yáñez y el adaptador al ERP Kronos 2.0.*
> *A la derecha están las Historias priorizadas de Sprints 1 a 3 (`6 Must + 1 Should`), trazadas desde objetivos hasta código y pruebas."*

### Lámina 5 · 04 · Modelo de Datos del MPV (`3:05 – 4:00`)
> *"Aquí está la primera gran decisión de ingeniería (**ADR-02**): elegimos **PostgreSQL en Supabase** por integridad transaccional.*
> *Al cierre operamos con **5 tablas reales**: `clientes` (1:N), `casos_triage` (con cotización, `fecha_visita`, `created_at` inmutable y dirección/contacto propio por folio), `reuniones` (sincronizada con tickets vía `caso_id`, `duracion_bloques 1–5h` e índice único parcial `409`), más **`conversaciones_bot` y `webhook_mensajes_procesados` con Row-Level Security activo**, lo que cerró la deuda técnica de memoria en RAM y deduplicó reintentos `wamid` de Meta."*

### Lámina 6 · 04 · Alcance del MPV Evaluado (`4:00 – 4:45`)
> *"Con criterio MoSCoW acotamos qué se evaluó completo: triage 24/7, arnés Kronos, tarifario de **34 ítems + Opción A**, generador nativo **%PDF-1.4**, Dashboard de tickets y Agenda de Benjamín.*
> *Declaramos como **parcial** el enlace remoto a Kronos 2.0 (adaptador listo operando contra catálogo local por retraso externo) y las imágenes (guardan bandera `tiene_fotos=true` sin visión OCR sobre placas). Y dejamos **fuera de alcance** facturación SII, pagos, audios y cron 24 h."*

### Lámina 7 · 05 · Planificación Inicial (`4:45 – 5:20`)
> *"Metodológicamente ejecutamos **3 Sprints de cadencia fija (2 semanas activas cada uno, 97 Story Points totales: 24 + 39 + 34)** —Sprint 1 canal WhatsApp/BD, Sprint 2 arnés/dashboard y Sprint 3 cierre MPV—. Para ajustar los 15 minutos, profundizamos directamente en el **Sprint 3** que consolidó la arquitectura y documentación completa:*
> *En el **Sprint 3** comprometimos 4 Historias de Usuario y 1 Tarea Técnica de calidad en **16 subtareas (48 horas estimadas)**, bajo metas cuantitativas: latencia `< 4,0 s`, arnés `100%`, estrés `N=20` `> 99%` y PDF `100%`."*

### Lámina 8 · 05 · Resultado de la Planificación (`5:20 – 5:55`)
> *"A la izquierda se ve el cierre real de Jira: **16 de 16 subtareas completadas** (`17h 15m` reales en worklog trazadas a commits), cumpliendo el **100% del MPV**. Como detalle de agilidad real, en la Review nos observaron por qué Benjamín vería latencias en su panel: por eso mantuvimos `AAI-94` en estado **`Listo`** pero separada como botón colapsable **Auditoría QA (ISO 25010)** fuera de la vista diaria de negocio (`29 SP` comerciales en Sprint 3 + `5 SP` QA = `97 SP` totales)."*

### Lámina 9 · 06 · Diferencias Planificado vs. Realizado (`5:55 – 6:35`)
> *"Destacamos tres desviaciones clave de ingeniería:*
> *1. **Retraso externo de Kronos (`R-15`):** en lugar de quedar bloqueados esperando su API, activamos el Plan `R-15` construyendo Dashboard de estados `409` y Agenda autónoma con contrato `KRON2-152`.*
> *2. **Menús y tarifario:** tras validar con Benjamín eliminamos menús rígidos 1/2 para reuniones, cargamos sus **34 tarifas oficiales (`D01–E02`)** y activamos la regla **Opción A** para no inventar montos en instalaciones o reparaciones.*
> *3. **Memoria y concurrencia (`DT-02`):** migramos el historial y la deduplicación desde RAM hacia PostgreSQL con RLS y bloqueos `FOR UPDATE`."*

### Lámina 10 · 07 · Evidencia de Versionamiento (Git) (`6:35 – 7:10`)
> *"Evidencia real del repositorio `bot-triage-interchile`: trabajamos con `main` en producción Render, `develop` de integración y **1 rama `feat/AAI-*` por cada Historia de Usuario** con commits semánticos, incluyendo **PR `#5` de `Benjafyl` (`KRON2-152`)**."*

### Lámina 11 · 08 · Análisis Final de Funcionalidades (`7:10 – 7:45`)
> *"En el análisis final, los 3 bloques core —Triage + Arnés (`97,6%` cob.), Cotizador 34 ítems + PDF nativo (`< 5 ms`), y Dashboard + Agenda anti-topones— están **completos y operando**. Solo la conexión remota al servidor Kronos y OCR de fotos quedan desacoplados sin restar valor al MPV."*

### Lámina 12 · 09 · Pruebas y Criterios de Aceptación (`7:45 – 8:20`)
> *"Separamos **Verificación** unitaria de **Validación** E2E e ISO 25010. Como muestra la captura real de Windows PowerShell (`2026-12-12`): **9 de 9 suites y 109 de 109 pruebas PASS** en `7,68 s` (`7.678 s`), con **`90,38%` de cobertura de líneas** (`100%` en `metricsStore.js`, `98,01%` en `pdfGenerator.js`, `97,59%` en `arneses.js` y `95,85%` en `agenda.js`), `p95 = 169 ms` bajo carga HTTP (`N=50`) y `0` vulnerabilidades críticas/altas en `npm audit`."*

### Lámina 13 · 10 · Evidencia de Release Notes (`8:20 – 8:50`)
> *"Trazabilidad formal de entregas desde `v1.0.0-sprint1`, `v3.1.0-sprint3-cierre`, `v3.2.0-defensa` hasta el cierre final **`v3.3.2-final` (`12 dic`)**, operando estable 24/7 en Render HTTPS + Supabase."*

---

## 3. Bloque C — Guion de Demo Funcional en Vivo (`8:50 – 13:30` · Lámina 14)

> **Consejo visual:** Deja la pantalla dividida: **WhatsApp Web** a la izquierda, **Dashboard Render** a la derecha.

### Flujo 1 · Canal Cliente: Tarifario `D01`, Arnés Anti-Alucinaciones y Opción A (~1:40 min)
1. Enviar primero:
   ```text
   /reset
   ```
   *(Explicar que cierra cualquier sesión/caso en curso de ese teléfono limpiamente en Postgres).*
2. **Caso estándar catalogado (`D01`):**
   ```text
   Hola, soy Carlos González de Providencia, necesito mantención preventiva para un equipo Split muro marca Daikin.
   ```
   - **Señalar en voz alta (`~3 s`):** no hay menú 1/2 obligatorio; valida `Split + Daikin` en catálogo, y `cotizador.js` calcula fuera de la IA: **Neto `$60.000 CLP` + IVA 19% `$11.400 CLP` = `$71.400 CLP`**.
3. **Caso anti-alucinación (`src/arneses.js` + Opción A):**
   ```text
   /reset
   ```
   ```text
   Urgente en Las Condes, soy Camila Rojas, falla crítica en equipo SuperTurboX990 marca InventadaPro, está apagado.
   ```
   - **Señalar en voz alta:** Gemini entiende la urgencia, pero el arnés sanitiza la marca inexistente a **`[dato por confirmar]`** y **prohíbe emitir un monto cerrado inventado**.

### Flujo 2 · Bandeja Simplificada, `+ Nuevo Ticket`, Ficha `%PDF-1.4` y Auditoría QA (`~1:30 min`)
1. Presionar **`Actualizar`** en el Dashboard:
   - Mostrar los **4 KPIs comerciales** arriba (sube **`Urgencias`** y **`Por evaluar`**).
   - Destacar los **4 filtros operativos** (`Pendientes`, `Agendados`, `Resueltos`, `Todos`) y la fila de *Camila Rojas* con **`Urgente`**, **`[dato por confirmar]`** y chip directo de WhatsApp.
   - Mencionar (o abrir brevemente) **`+ Nuevo Ticket`** para llamadas telefónicas manuales con sucursal independiente por folio.
2. Hacer clic en **`PDF`** sobre la fila de *Carlos González (`#6`)* y sobre la de *Camila Rojas*:
   - Enseñar el contraste en vivo: el primero imprime el desglose **`$71.400 CLP`**, mientras que el segundo imprime ***"Ficha Técnica de Levantamiento — Sin monto cerrado inventado"***.
3. Mostrar brevemente **`Auditoría QA (ISO 25010)`** (clic en el toggle superior):
   - Justificar que los indicadores de ingeniería (**Eficiencia Latencia `< 4s`**, **Fiabilidad Arnés**, **Trazabilidad PDFs**) están separados para no ensuciar la gestión diaria de Benjamín.

### Flujo 3 · Agenda Única de Benjamín: Multi-hora `1–4h`, Drag & Drop y Bloqueo `409` (`~1:30 min`)
1. Volver a WhatsApp:
   ```text
   /reset
   ```
   ```text
   Hola, quiero agendar una reunión online con Benjamín para este miércoles 16 de diciembre a las 04:00 de la mañana.
   ```
   - **Señalar:** la IA extrae la fecha y hora, pero `src/agenda.js` **rechaza `04:00 AM`** (solo `09:00–12:00 / 14:00–18:00`, ampliado de **Lunes a Domingo** por feedback real de emergencias) y sugiere los bloques libres cercanos.
2. Sin usar `/reset` (demostrando **memoria multi-turno**):
   ```text
   Ah disculpa, entonces déjala el miércoles 16 de diciembre a las 11:00 hrs modalidad Online.
   ```
   *(Toda la semana `miércoles 16` está limpia en `Agenda Benjamín`; si ocupas otra hora, elegir `15:00` o `16:00`).*
3. Pasar a la pestaña **`Agenda Benjamín`** en el Dashboard (`SEMANA 14 DIC – 20 DIC` · `Lun–Dom`):
   - Mostrar la reserva ingresada desde **`WhatsApp`** el **`Mié 16 Dic 11:00`** y el bloque multi-hora **`#10 Edificio Apoquindo (14:00–16:00 · 2h)`** sincronizado desde Tickets.
   - Demostrar **reprogramación rápida Drag & Drop** arrastrando una cita libre (o haciendo clic para ver **`Online`** vs **`Presencial`** + **`Confirmar cita`**, y mostrar en Tickets operativos el selector de técnicos por zona Santiago/Temuco).

---

## 4. Lámina 15 · Conclusiones y Cierre (`13:30 – 14:45`)
> *"Para cerrar en términos de **calidad de ingeniería (ISO/IEC 25010)** demostrada con métricas reales: en **Eficiencia**, bajamos la primera respuesta de 4–12 horas a `~2,67 s` (`p95 = 169 ms` API y `> 99%` éxito bajo carga); en **Fiabilidad**, eliminamos al `100%` precios y marcas inventadas con arnés determinista + Opción A y logramos `0` topones de agenda (`HTTP 409`); en **Mantenibilidad**, alcanzamos `109/109` pruebas PASS con `90,38%` de cobertura de líneas; y en **Seguridad**, operamos con firma `HMAC-SHA256`, `RLS` en PostgreSQL y `0` vulnerabilidades críticas/altas.*
> *Esto prueba que combinar IA generativa controlada con reglas deterministas fuera del prompt resuelve hoy un dolor operativo real en una pyme chilena —y además ya incorporó validación en terreno con Benjamín (emergencias Lunes–Domingo, técnicos por zona Santiago/Temuco y hoja de ruta Fase 2 para ocultar precios en WhatsApp y avisar ETA de técnicos vía Meta HSM). Muchas gracias, quedo atento a las preguntas de la comisión."*
