# Informe Técnico Formal de Pruebas — Sprint 3 (Cierre de Titulación)

**Proyecto:** Agente Autónomo de Triage Comercial e Integración ERP Kronos — InterChile Clima SpA  
**Autor:** Carlos Gabriel González Salgado  
**Profesora Metodológica:** Sarita González Catalán  
**Profesor Guía Técnico:** Matías Vargas  
**Fecha de Consolidación:** `2026-12-12T21:06:57-03:00` (`America/Santiago`)  
**Rama de Cierre:** `develop` (Cierre `DELETE /api/reuniones/:id` + Sync WA-Tickets & Multi-hora) $\longrightarrow$ `main` (`v3.3.2-final`)

---

## 1. Resumen Ejecutivo de Ejecución Automatizada y Cobertura en Jest

* **Framework de Pruebas:** Jest `^29.7.0` + Supertest `^7.0.0` (`npx jest --coverage --verbose=false --runInBand --silent`).
* **Suites Ejecutadas (`9 passed, 9 total`):**
  1. `test/interchile.test.js` (`4 passed`) — Regresión Brain IA (`HU-01`, `HU-02`, `HU-03`, `HU-06`, `HU-20`).
  2. `test/arneses.test.js` (`15 passed`) — Regresión Arnés Anti-Alucinaciones Kronos (`HU-18` / `HU-21`).
  3. `test/integracion.test.js` (`16 passed`) — Seguridad HMAC Webhook, Flujo E2E WhatsApp, `/api/tickets` y Dashboard Auth.
  4. `test/memoria-persistente.test.js` (`3 passed`) — Persistencia de historial conversacional e idempotencia multi-turno en PostgreSQL (`DT-02`).
  5. `test/fortalecimiento.test.js` (`7 passed`) — Tarifario `D01–E02`, validación Opción A, normalización de entradas y robustez HTTP.
  6. `test/db-contrato.test.js` (`14 passed`) — Capa `src/db.js`, cursor keyset `updated_at+id`, concurrencia optimista `409`, locks `FOR UPDATE` / SQLSTATE `23505`, sincronización `caso_id` desde WhatsApp, reprogramación Drag & Drop, bloques multi-hora `1h–5h`, eliminación auditada `eliminarReunion`, `+ Nuevo Ticket` y sucursal por folio.
  7. `test/sprint3.test.js` (`22 passed`) — Cotizador CLP, generador `%PDF-1.4`, paginación `KRON2-152`, catálogo remoto Kronos, estrés `N=20` e integración completa `S1+S2+S3`.
  8. `test/hu22-metricas-sla.test.js` (`10 passed`) — Unitarias e integración de `metricsStore.js`, alertas SLA `> 4000 ms`, conteo de PDFs y panel técnico separado en Dashboard.
  9. `test/hu23-reuniones-agenda.test.js` (`18 passed`) — Unitarias de `src/agenda.js`, detección automática de reuniones (incl. `duracion_bloques 1..5` + `caso_id`) en WhatsApp, `/api/reuniones*` con colisiones `409`, `DELETE /api/reuniones/:id` auditado y controles/limpieza del calendario en `/dashboard`.
* **Resultado Consolidado:** **`109 passed, 109 total (100% PASS)`** — `0 failed`, `0 skipped` (tiempo en consola Windows PowerShell con cobertura: `7.678 s`).
* **Evidencia Visual Principal:** [`real_jest_109_pass.png`](./defensa_evidencias/real_jest_109_pass.png).

![Evidencia Ejecución Suite Jest Completa y Cobertura 109/109 PASS](./defensa_evidencias/real_jest_109_pass.png)

### 1.1 Cobertura de Código por Módulo (`jest --coverage`) — Métrica de Verificación

| Archivo (`src/`) | % Stmts | % Branch | % Funcs | % Lines | Rol en Calidad ISO/IEC 25010 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`agenda.js`** | **94.39%** | 75.26% | **100%** | **95.85%** | Reglas hábiles (Lun–Vie), multi-hora (`1h–5h`), `Online` vs `Presencial`, estados y anti-topones (`HU-23`) |
| **`arneses.js`** | **97.61%** | **90.00%** | **100%** | **97.59%** | Fiabilidad · Interceptación anti-alucinación |
| **`brain.js`** | 87.03% | 69.51% | 88.23% | 89.79% | Orquestación LangChain + Gemini + Zod (incl. `reunion_duracion_bloques` y desambiguación) |
| **`cotizador.js`** | 85.10% | 82.14% | **100%** | **91.21%** | Cálculo determinista CLP + IVA 19% (`D01–E02`) y Opción A fuera del LLM |
| **`db.js`** | 80.72% | 68.25% | 71.42% | 82.80% | Transacciones PG, cursor keyset (`US`), choques `409`, `FOR UPDATE`, sync `caso_id`, `eliminarReunion`, ticket manual y sucursal por folio |
| **`kronos.js`** | 84.87% | 73.13% | 92.30% | 88.88% | Integración `GET /api/kronos/catalogo` con timeout `5 s` |
| **`metricsStore.js`** | **100%** | **92.30%** | **100%** | **100%** | Eficiencia · Ventana móvil SLA (`< 4000 ms`) |
| **`pdfGenerator.js`** | **97.64%** | 78.62% | **100%** | **98.01%** | Trazabilidad · Ensamblador nativo `%PDF-1.4` |
| **`server.js`** | **89.89%** | 76.89% | 86.95% | **92.05%** | API REST Bearer, Webhook HMAC (sync WhatsApp <-> Tickets), `POST /api/tickets` y `/api/reuniones` (`DELETE` auditado) |
| **TOTAL PROYECTO (`All files`)** | **87.99%** | **74.64%** | **89.75%** | **90.38%** | **Cobertura global automatizada > 90%** |

### 1.2 Separación Formal: Verificación (Pruebas Unitarias) vs. Validación y Calidad (Integración ISO/IEC 25010)

En cumplimiento de la retroalimentación metodológica de Sprint Review (Profesora Sarita González y Profesor Matías Vargas), la estrategia de aseguramiento de calidad distingue explícitamente ambos niveles:

| Dimensión | Propósito de Ingeniería | Nivel de Prueba | Métrica / Indicador Formal | Valor Medido |
| :--- | :--- | :--- | :--- | :---: |
| **Verificación** (*"¿Construimos el producto correctamente según especificación?"*) | Comprobar que cada función determinista (cálculo CLP + IVA 19%, reglas horarias Lun–Vie y multi-hora `1h–5h`, normalización de estados, PDF `%PDF-1.4`, arnés) ejecuta todas sus ramas lógicas sin defectos internos. | **Pruebas Unitarias aisladas** (`jest` con mocks de red/BD) | **Cobertura de Código Automatizada** (`% Lines` / `% Statements` en Jest) | **`90.38%` Líneas** (`87.99%` Stmts; `100%` `metricsStore.js`, `98.01%` `pdfGenerator.js`, `97.59%` `arneses.js`, `95.85%` `agenda.js`) |
| **Validación y Calidad** (*"¿Construimos el sistema correcto para la operación del cliente?"*) | Demostrar que los módulos integrados satisfacen los requerimientos del negocio y atributos de calidad **ISO/IEC 25010** bajo tráfico real y concurrente. | **Pruebas Funcionales, Integración E2E y Estrés** (`Supertest` + Supabase + Render) | **1. Eficiencia (Latencia SLA):** $< 4.0\text{ s}$<br>**2. Fiabilidad (Arnés Kronos):** $100\%$ alucinaciones interceptadas<br>**3. Concurrencia ($N=20$):** $> 99\%$ éxito y `0` topones (`HTTP 409`)<br>**4. Trazabilidad PDF:** $100\%$ descarga válida | **`2.67 s` prom. (`100%` SLA)**<br>**`100%` interceptado**<br>**`20/20` (`100%`, `0` colisiones)**<br>**`100%` (`%PDF-1.4`)** |

---

## 2. Matriz de Trazabilidad Estricta ($\text{HU} \longrightarrow \text{CA} \longrightarrow \text{Tipo} \longrightarrow \text{Archivo} \longrightarrow \text{Resultado} \longrightarrow \text{Captura}$)

| Historia de Usuario (Jira) | Criterio de Aceptación (BDD) | Tipo de Prueba | Archivo Test (Jest) | Resultado | Captura de Evidencia (con Timestamp) |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **`AAI-25` (`[INT-HU-05]`)** Borrador de Cotización y Ficha PDF | **CA-1:** Cálculo determinista de Subtotal Neto, IVA (`19%`) y Total CLP para mantención/falla y recargo prioridad Alta | Unitaria | `test/sprint3.test.js` | **PASS** | `Evidencia_AAI_86_Cotizador_CLP.png` (`2026-11-12`) |
| **`AAI-25` (`[INT-HU-05]`)** Borrador de Cotización y Ficha PDF | **CA-2:** Retorno `null` (sin inferir `0`) cuando el equipo es `[dato por confirmar]` o proyecto complejo sin tarifa automática | Unitaria | `test/sprint3.test.js` | **PASS** | `Evidencia_AAI_89_Jest_Coverage_HU05.png` (`2026-11-12`) |
| **`AAI-25` (`[INT-HU-05]`)** Borrador de Cotización y Ficha PDF | **CA-3:** Ensamblado nativo `%PDF-1.4` formato oficial InterChile y descarga autenticada en `GET /api/tickets/:id/pdf` | Unitaria + Integración | `test/sprint3.test.js` | **PASS** | `Evidencia_AAI_87_PDF_Generator.png` · `real_ficha_ticket_6_p1.png` |
| **`AAI-25` (`[INT-HU-05]`)** Borrador de Cotización y Ficha PDF | **CA-4:** Inyección de valor referencial CLP y contacto de Benjamín al confirmar solicitud en WhatsApp | Unitaria + Integración | `test/sprint3.test.js` | **PASS** | `Evidencia_AAI_88_WhatsApp_Cotizacion_PDF.png` (`2026-11-12`) |
| **`AAI-90` (`[INT-HU-19]`)** & **`KRON2-152`** Agendamiento, Estados y Auth API | **CA-1:** Protección Bearer (`TRIAGE_API_TOKEN`) aislada (`401` sin token, `503` si falta o reutiliza Meta/Gemini) y paginación por cursor `updated_at+id` con microsegundos | Integración + Unitaria | `test/sprint3.test.js` / `test/db-contrato.test.js` | **PASS** | `Evidencia_AAI_91_PATCH_Estados_DB.png` (`2026-11-15`) |
| **`AAI-90` (`[INT-HU-19]`)** & **`KRON2-152`** Agendamiento, Estados y Auth API | **CA-2 / CA-3 / CA-4:** `PATCH /api/tickets/:id` soporta 4 estados, exige fecha y hora completas al agendar (`400`), previene choques horarios de visitas técnicas (`409 horario_visita_ocupado`) y colisiones de versión (`409 conflict`) | Unitaria + Integración | `test/sprint3.test.js` / `test/db-contrato.test.js` | **PASS** | `Evidencia_AAI_92_Dashboard_Estados_PDF.png` · `Evidencia_AAI_93_Jest_Integration_HU19.png` |
| **`AAI-94` (`[INT-HU-22]`)** & **`KRON2-152`** Métricas SLA, Kronos y UX | **CA-1 / CA-2 / CA-4:** `metricsStore.js` calcula latencia promedio (`< 4.0s`), emite alerta sin cortar WhatsApp si `> 4000 ms`, registra bloqueos del arnés Kronos (`GET /api/kronos/catalogo`) y PDFs | Unitaria + Integración | `test/hu22-metricas-sla.test.js` / `test/sprint3.test.js` | **PASS** | `Evidencia_AAI_95_MetricsStore_SLA.png` · `Evidencia_AAI_97_Jest_SLA_Coverage.png` |
| **`AAI-94` (`[INT-HU-22]`)** Rediseño Corporativo & Observabilidad | **CA-3:** `/dashboard` implementa estética oficial `interchileclima.cl` y separa los **4 KPIs Comerciales** del panel **Auditoría QA (ISO/IEC 25010)** (`#btn-toggle-qa`) | Integración + E2E UI | `test/hu22-metricas-sla.test.js` / `test/sprint3.test.js` | **PASS** | `real_dashboard_qa_iso.jpg` (`2026-12-12`) |
| **`AAI-102` (`[INT-HU-23]`)** Agendamiento de Reuniones con Benjamín | **CA-1:** Detección automática de `solicita_reunion` en WhatsApp (`brain.js`), registro inicial en estado **`ingresada`**, y flujo **`ingresada` $\rightarrow$ `confirmada` $\rightarrow$ `completada`** (`#R-{id}`) | Unitaria + Integración | `test/hu23-reuniones-agenda.test.js` | **PASS** | `Evidencia_AAI_103_Backend_Reuniones_DB.png` (`2026-11-24`) |
| **`AAI-102` (`[INT-HU-23]`)** Widget Calendario, Reglas Hábiles y Lista | **CA-2 / CA-4:** Reglas estrictas Lunes–Viernes (`09:00–12:00` y `14:00–18:00`; bloqueo de `04:00 AM`, colación `13:00`, Sáb/Dom y pasado con `HTTP 400`) y tabla sincronizada WhatsApp + Dashboard | Unitaria + Integración + E2E | `test/hu23-reuniones-agenda.test.js` | **PASS** | `real_dashboard_agenda.png` (`2026-12-12`) |
| **`AAI-102` (`[INT-HU-23]`)** Bloqueo Anti-Topones | **CA-3:** Prevención atómica `FOR UPDATE` + índice único parcial `uq_reuniones_slot_activo` (`SQLSTATE 23505` $\rightarrow$ `HTTP 409 HORARIO_OCUPADO` + 3 sugerencias cercanas) | Unitaria + Integración + Vivo PG | `test/db-contrato.test.js` / `test/hu23-reuniones-agenda.test.js` | **PASS** | `Evidencia_AAI_105_Jest_Reuniones_Coverage.png` · `real_dashboard_agenda.png` (`2026-12-12`) |
| **Cierre UX (`+ Nuevo Ticket`, Multi-hora `1–5h`, Sync WA-Tickets, Drag & Drop y Limpieza/Eliminación)** | **CA-UX / CA-6:** Alta manual `POST /api/tickets`, bloques consecutivos `1h–5h` + sync `caso_id` <-> `agendado` desde WhatsApp, reprogramación Drag & Drop atómica, `DELETE /api/reuniones/:id` solo para `cancelada`/`completada` (`400 ESTADO_NO_ELIMINABLE` para activas) y filtro de historial pasado | Unitaria + Integración | `test/db-contrato.test.js` / `test/integracion.test.js` / `test/hu23-reuniones-agenda.test.js` | **PASS** | `real_jest_109_pass.png` · `real_dashboard_tickets.jpg` · `real_dashboard_agenda.png` (`2026-12-12`) |
| **`AAI-98` (`[INT-TSK-03]`)** Concurrencia & Flujo S1+S2+S3 | **CA-1 / CA-4:** Prueba de estrés con $N = 20$ usuarios concurrentes en `POST /webhooks/meta` (`20/20` HTTP 200, `0` colisiones, SLA `100%` en `/api/metricas`) + integración S1+S2+S3 | Integración / Estrés | `test/sprint3.test.js` | **PASS** | `Evidencia_AAI_99_Concurrencia_N20_Jest.png` · `real_validacion_jest_panel.png` (`2026-12-12`) |
| **Regresión S1, S2 y Fortaleza (`HU-01` a `HU-21`)** | **CA-Global:** Verificación HMAC-SHA256 webhook, memoria conversacional persistente (`DT-02`), derivación humana, botones interactivos Meta y arnés anti-alucinación | Unitaria + Integración | `test/interchile.test.js` / `test/arneses.test.js` / `test/integracion.test.js` / `test/memoria-persistente.test.js` / `test/fortalecimiento.test.js` | **PASS** | `real_jest_109_pass.png` (`2026-12-12 21:06`) |

---

## 3. Verificación Cuantitativa del Sprint Goal (Sprint 3)

| Indicador del Sprint Goal | Meta Comprometida | Resultado Verificado en Pruebas / Producción | Estado |
| :--- | :---: | :--- | :---: |
| **1. Latencia promedio de respuesta del bot** | $< 4.0\text{ s}$ (`< 4000 ms`) | **`100% SLA (< 4.0 s)`** verificado en ráfaga concurrente (`N=20`, suite completa `109/109` en `7.678 s`) | **CUMPLIDO (`100%`)** |
| **2. Efectividad del arnés anti-alucinaciones (Kronos)** | `100%` interceptado | **`100%`** de marcas/tipos/repuestos no verificados convertidos en `[dato por confirmar]` antes de responder | **CUMPLIDO (`100%`)** |
| **3. Tasa de éxito en pruebas de estrés y concurrencia (`N=20`)** | `> 99%` sobre `20` usuarios | **`100%` (`20/20` respuestas HTTP 200, `20/20` sesiones aisladas, `0` colisiones)** | **CUMPLIDO (`100%`)** |
| **4. Generación y descarga exitosa de fichas en PDF** | `100%` | **`100%` (`%PDF-1.4` válido en `< 5 ms`, verificado en Jest y descarga viva en Render Folio `#6` · `54.5 KB`)** | **CUMPLIDO (`100%`)** |

---

## 4. Validación de Calidad en Vivo (Cloud Render + Supabase + Separación Comercial vs. QA)

1. **Despliegue Productivo HTTPS/SSL (`https://bot-triage-interchile.onrender.com/dashboard`):**
   - Verificado en producción (`Conectado`) sobre Supabase PostgreSQL SSL (`5` folios curados `#1, #4, #6, #7, #10` + `7` reuniones comerciales activas en `public.reuniones`), descarga viva de ficha `%PDF-1.4` (`ficha-triage-6.pdf`), bandeja simplificada de 4 filtros con ingreso manual **`+ Nuevo Ticket`** y calendario unificado L–V con bloques multi-hora (`#10 Edificio Apoquindo · 14:00-16:00 (2h)`) y Drag & Drop atómico.
2. **Validación UI post-Sprint Review (`real_dashboard_qa_iso.jpg`):**
   - En la vista principal para gerencia (Benjamín Yáñez) se presentan exclusivamente **4 KPIs comerciales** (`Solicitudes`, `Urgencias`, `Por evaluar`, `Reuniones Benjamín`).
   - La observabilidad técnica (**Eficiencia `< 4.0s`**, **Fiabilidad Arnés**, **Trazabilidad PDFs**) opera aislada en el panel colapsable **Auditoría Técnica ISO/IEC 25010** (`#btn-toggle-qa`).

![Evidencia Dashboard Negocio vs Auditoría QA ISO 25010 en Producción](./defensa_evidencias/real_dashboard_qa_iso.jpg)
