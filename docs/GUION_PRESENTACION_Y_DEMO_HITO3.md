# Flujo de Presentación, Demo en Vivo y Auditoría — Defensa Hito 3 (INSW422)

**Fecha de presentación:** Jueves `2026-11-26`  
**Evaluadores:** Prof. Sarita González Catalán · Prof. Matías Vargas Marín  
**Contraparte / Stakeholder:** Benjamín Yáñez Lasalvia (InterChile Clima SpA)  
**Ambiente productivo:** `https://bot-triage-interchile.onrender.com/dashboard` · WhatsApp Oficial **`+56 9 7235 2751`**

---

## 0. Checklist Pre-Defensa (5–10 minutos antes de presentar)

1. **Despertar Render Cloud** (evita cold start del plan gratuito): abrir `https://bot-triage-interchile.onrender.com/healthz` y confirmar que responde **`OK`**.
2. **Dejar abiertas estas 4 pestañas + 2 ventanas en orden:**
   - **Presentación:** `Presentacion_Hito3_Sprint3_InterChile.pptx` en **Vista del Moderador** (tus apuntes ya están en las Notas de cada lámina).
   - **Dashboard en Producción:** `https://bot-triage-interchile.onrender.com/dashboard` ya conectado con tu **`TRIAGE_API_TOKEN`** (botón verde `API Protegida` arriba).
   - **GitHub (Rama `main` / Tag `hito3`):** abierto en `README.md` con enlaces directos a `docs/`.
   - **Tablero Jira:** abierto en el Sprint 3 (`AAI-25`, `AAI-90`, `AAI-94`, `AAI-102`) mostrando criterios BDD, horas y aprobaciones.
   - **WhatsApp Web** (o celular proyectado) en el chat con **`+56 9 7235 2751`**.
   - **Terminal PowerShell** en `c:\Users\count\Documents\New project\bot-verificador-x-prototipo` por si piden correr Jest o probar *"romper a propósito"*.
3. **Revisar bloques libres del viernes `2026-11-27`:** antes de entrar, mira en la sección **Agenda de Reuniones** del Dashboard qué bloque del viernes `2026-11-27` está en verde (ej. **`11:00`** o **`16:00`**). Si el seleccionado en el guion está ocupado, usa cualquier bloque verde de ese día.
4. **Recordatorio previo de cierre:** antes de entrar a defender, verifica que esté creado el **`tag hito3`** y registradas las aprobaciones del stakeholder en los tickets Jira (`AAI-25`, `AAI-90`, `AAI-94`, `AAI-102`).

---

## 1. Bloque 1 — Guion Memorizable de 10 Minutos (16 Láminas sin Slide de Secuencia)

> **Truco para memorizar en 1 minuto:** son tus mismas secciones de Sprint 1 y 2 (`Portada -> Meta/Backlog -> Por qué/Metas -> Diseño/ADRs -> 3 HUs -> Testing/Seguridad/Evidencias -> Git -> Riesgos/Deuda -> Retro -> Demo`). No leas las láminas: **1 idea corta por lámina** en lenguaje natural (~35 seg promedio cada una; **total Bloque 1 = `9:15`, queda `0:45` para arrancar la Demo en los `10:00`**).

| Lámina | Reloj | Tiempo | Qué decir fácil (en tus palabras) |
| :--- | :---: | :---: | :--- |
| **1. Portada** | `0:00–0:25` | `0:25` | *"Buenos días profesores y Benjamín. Presento el cierre del Sprint 3 e Hito 3 para InterChile Clima SpA: un bot en producción 24/7 en Render con **87/87 tests aprobados**, **91,58% de cobertura** y **169 ms** bajo carga."* |
| **2. Meta y Backlog (Jira)** | `0:25–1:05` | `0:40` | *"Partiendo como en Sprint 1 y 2 por Jira: comprometimos **34 Story Points** (`AAI-25`, `90`, `94`, `102`, `98`) en **16 subtareas**, con ramas propias y control de horas. Cumplimos las 4 metas: respuesta bajo 4 s, **100% arnés**, éxito sobre 99% en estrés `N=20` y **100%** en PDF."* |
| **3. Problema y Alcance MPV (`A1–A2`)** | `1:05–1:50` | `0:45` | *"¿Por qué este backlog? En InterChile más del 80% llega por WhatsApp y antes tardaban de 4 a 12 horas en responder y hasta 40 minutos en filtrar a mano; hoy respondemos en **~2,67 s**. Acotamos el MPV a **7 RF y 4 RNF**, dejando fuera SII, audios/videos y avisos cron 24h (`DT-04`)."* |
| **4. Objetivos Medidos (`A1`)** | `1:50–2:30` | `0:40` | *"Cada objetivo en `docs/objetivos.md` tiene línea base, meta y resultado validado con Benjamín: **`~2,67 s`** en triage, **100%** bloqueo anti-alucinación, PDF bajo **5 ms** (`$53.550` exactos) y **`91,58%`** de cobertura con cero topones de agenda."* |
| **5. Diseño y Arquitectura (`A7`)** | `2:30–3:10` | `0:40` | *"En Diseño optamos exclusivamente por **Camino A (UML)** declarado en `docs/arquitectura/`. Aquí vemos el despliegue real: WhatsApp entra por Meta con firma HMAC a Node/Express en Render, coordina Gemini 2.5 Flash, PostgreSQL en Supabase y el Dashboard, con coherencia 1:1 en `src/`."* |
| **6. ADRs Ponderados (`A7`)** | `3:10–3:55` | `0:45` | *"Justificamos 4 decisiones clave con matrices ponderadas del 1 al 5: precios y catálogo deterministas fuera de la IA (**4,80 vs 2,40**), PostgreSQL por sus bloqueos de agenda (**4,70 vs 3,30**), PDF nativo en RAM por los 512 MB de Render (**4,75 vs 2,35**), y monolito modular con panel QA separado."* |
| **7. HU `[INT-HU-05]` Cotizador + PDF (`A3`)** | `3:55–4:35` | `0:40` | *"Pasando a las Historias del Sprint 3 con criterios BDD: en `AAI-25`, si el cliente pide mantención de un Split válido calcula fuera de la IA **`$53.550 CLP`** con IVA y genera un PDF corporativo en `< 5 ms`. Si es proyecto complejo o marca desconocida, devuelve `null` sin inventar precios."* |
| **8. HUs `[INT-HU-19]` & `[INT-HU-22]` (`A3`)** | `4:35–5:15` | `0:40` | *"En `AAI-90` aplicamos el Plan `R-15`: Dashboard autónomo con ciclo de estados y control optimista `409`. Y en `AAI-94`, siguiendo el feedback de la Prof. Sarita, dejamos arriba solo 4 KPIs de negocio, abajo el panel QA ISO 25010 colapsable, y simplificamos toda la vista a 2 pestañas."* |
| **9. HU `[INT-HU-23]` Agenda (`A3`)** | `5:15–5:55` | `0:40` | *"En `AAI-102` el cliente agenda por lenguaje natural sin menú 1/2. Aplicando el feedback de la Review: bloqueamos madrugadas (`04:00 AM`) y fines de semana, las citas nacen `ingresada` para confirmar, y diferenciamos **Online (Meet)** de **Presencial (dirección obligatoria u Oficina InterChile)**."* |
| **10. Testing y Trazabilidad (`A4–A5`)** | `5:55–6:40` | `0:45` | *"Separamos **Verificación** (`91,58%` líneas y `100%` en cotizador, agenda y SLA) de **Validación** (`7/7` suites, **`87/87 PASS`**, estrés `N=20` y UAT `16/16`). Encontramos y corregimos 4 defectos reales (`D-01..04`) y cerramos los 6 eslabones bidireccionales con **0 brechas** en `docs/trazabilidad.md`."* |
| **11. Seguridad y Carga (`A6`)** | `6:40–7:20` | `0:40` | *"En ISO 25010, `npm audit fix` nos dejó con **0 hallazgos críticos ni altos** (2 moderados heredados mitigados) y **20/20** accesos sin token rechazados (`401/403`). En carga con 50 usuarios (`500` requests): **500/500 OK** y **`p95 = 169 ms`**. Declaramos honestamente que estas pruebas usan mocks locales y validamos el resto en vivo."* |
| **12. Evidencias Ejecutadas** | `7:20–7:45` | `0:25` | *"Aquí están las capturas directas: terminal Jest `87/87`, endpoints HTTPS respondiendo en Render, respuesta WhatsApp con `$53.550` y bloqueo transaccional `409` en Supabase."* |
| **13. Versionamiento y Calidad (`A8`)** | `7:45–8:20` | `0:35` | *"Como en Sprint 2, mantuvimos una rama exclusiva `feat/AAI-*` por historia hacia `develop` y `main`, CI/CD automático en Render, `CHANGELOG`, código desacoplado por módulo y DoD de 5 puntos, cuidando seguridad, tolerancia a fallos y mantenibilidad."* |
| **14. Riesgos y Deuda Técnica (`A9`)** | `8:20–8:55` | `0:35` | *"Cerramos los riesgos críticos incluso los materializados (`R-07` token Meta, `R-09` arnés), ejecutamos la contingencia `R-15` y controlamos topón `R-16`. Declaramos de forma honesta 4 ítems de deuda técnica (`DT-01..04`): activar Kronos 2.0 real, pasar RAM a BD, staging Meta y Express 5/cron."* |
| **15. Retrospectiva Sprint 3** | `8:55–9:25` | `0:30` | *"Cerramos el ciclo ágil destacando lo bien que funcionó el cotizador/PDF y la agenda en la nube, lo mucho que mejoró el producto al aplicar el feedback de Review y simplificación UI, y la ruta post-Hito 3 con `DT-01..04`."* |
| **16. Demo en Vivo & Muestreo (`Crit. 7`)** | `9:25–10:00` | `0:35` | *"Con eso paso directo al sistema vivo en Render y WhatsApp oficial (`+56 9 7235 2751`) para mostrar el flujo en limpio y quedar atento a los 3 requerimientos y el ADR que quieran auditar en GitHub."* |

---

## 2. Bloque 2 — Demo en Vivo en la Nube (~5–6 minutos)

> **Modo visual ideal:** Mitad izquierda **WhatsApp Web** (`+56 9 7235 2751`), mitad derecha **Dashboard en Render** (`https://bot-triage-interchile.onrender.com/dashboard`).

### Acto 1 · Lenguaje Natural + Cotizador CLP + Ficha PDF + Visita Técnica `409` (`RF-04`, `RF-05`)

1. **En WhatsApp:** enviar:
   ```text
   /reset
   ```
   *(Esperar confirmación de reinicio).*
2. **Enviar mensaje único en lenguaje natural** (destacando que no hay menú rígido "presione 1/2"):
   ```text
   Hola, soy Carlos González de Providencia, necesito mantención para mi equipo Split marca Daikin.
   ```
3. **Qué señalar en WhatsApp (`< 4 s`):**
   - El bot extrae solicitud, equipo y comuna en una interacción natural.
   - Entrega la estimación calculada determinísticamente por `cotizador.js`: **Neto `$45.000 CLP` + IVA 19% `$8.550 CLP` = Total estimado `$53.550 CLP`**.
4. **En Dashboard (clic en `↻ Actualizar`):**
   - Aparece arriba el ticket con **`Mantención · Split · Daikin`** y **`$53.550 CLP`**.
   - Clic en **`📄 PDF`** -> abre/descarga **`ficha-triage-<id>.pdf`** (`02 COTIZACIÓN BORRADOR REFERENCIAL`).
   - En ese mismo ticket, cambiar el estado a **`Agendado`** (al seleccionarlo aparecerá al instante el campo de fecha/hora, antes oculto para mantener limpia la tabla) y presionar **`Guardar`** sin fecha -> mostrar la validación controlada.
   - Luego elegir una fecha/hora (ej. **hoy `26-11-2026 15:00`**) -> **`Guardar`** -> pasa a **`agendado`** sin recargar la página.

---

### Acto 2 · Arnés Anti-Alucinación `[dato por confirmar]` + Panel Negocio vs. QA (`RF-03`, `RF-07`)

1. **En WhatsApp:** enviar:
   ```text
   /reset
   ```
2. **Enviar equipo y marca inexistentes:**
   ```text
   Urgente en Las Condes, soy Camila Rojas, falla crítica en equipo SuperTurboX990 marca InventadaPro, está apagado.
   ```
3. **Qué señalar en WhatsApp:**
   - El cliente recibe un trato cordial sin fricción, pero el arnés (`src/arneses.js`) interceptó los datos antes de responder/guardar.
   - **No inventa ningún monto CLP**: responde `"Valor sujeto a evaluación y visita técnica por ejecutivo comercial."`
4. **En Dashboard (clic en `↻ Actualizar`):**
   - Sube el contador **`#02 Urgencias / Prioridad Alta`**.
   - La fila muestra **`[dato por confirmar]`** y **`Por evaluar / Ref.`**.
   - Clic en **`📄 PDF`** -> descarga **`03 FICHA TÉCNICA DE LEVANTAMIENTO (SIN PRECIO CERRADO)`**.
5. **Mostrar separación solicitada en Review:**
   - Señalar que arriba están **solo los 4 KPIs comerciales** para gerencia/Benjamín.
   - Hacer clic en **`🔬 Auditoría QA (ISO 25010)`** -> se despliegan **QA-01** (`Latencia < 4.0s` medida en vivo), **QA-02** (`100% Arnés Kronos`) y **QA-03** (`100% Tasa de éxito PDF`).

---

### Acto 3 · Agenda Inteligente con Benjamín: Bloqueo `04:00 AM` + Reserva Real + 3 Estados (`RF-06`)

1. **En WhatsApp:** enviar:
   ```text
   /reset
   ```
2. **Caso Negativo (regla hábil Lun–Vie pedida por Prof. Sarita):** enviar:
   ```text
   Hola, soy Camila Rojas, quiero agendar una reunión online con Benjamín para el viernes 27 de noviembre a las 04:00 de la mañana.
   ```
   - **Qué señalar:** Gemini extrae `2026-11-27` y `04:00`, pero `src/agenda.js` (`validarReglaHorarioBenjamin`) **rechaza la hora** porque Benjamín atiende solo Lun–Vie (`09:00–12:00` y `14:00–18:00`, sin colación `13:00`) y sugiere los bloques libres más cercanos.
3. **Caso Feliz (sin `/reset`, usando memoria multi-turno `HU-02`):** responder:
   ```text
   Ah disculpa, entonces resérvala para el viernes 27 de noviembre a las 11:00 hrs en modalidad Online.
   ```
   *(Nota: usa otro bloque verde como `15:00` o `16:00` si en tu revisión previa viste el de las `11:00` ocupado).*
   - **Qué señalar:** Confirma reserva ingresada para evaluación humana.
4. **En Dashboard (`↻ Actualizar` y clic en la pestaña superior `📅 Agenda Benjamín` — sin scroll):**
   - Seleccionar fecha **`2026-11-27`** -> mostrar que el bloque reservado ya aparece marcado **`Ocup.`** en rojo (y si cambias a sábado **`2026-11-28`**, muestra la alerta de fin de semana).
   - **Mostrar diferenciación simple `Online` vs `Presencial`:**
     - En el switch superior **`[ 💻 Online | 📍 Presencial ]`**, con **`💻 Online`** seleccionado basta elegir día y hora (enlace Google Meet es opcional).
     - Al pulsar **`📍 Presencial`**, aparece el campo obligatorio **Dirección o Sede** con el botón rápido **`Usar Oficina InterChile`** (1 clic) o escritura directa de dirección en terreno.
   - En la tabla **`Reuniones Programadas`**, señalar la cita creada desde **`📱 WhatsApp`** en estado **`⏳ ingresada`** (mostrando su badge `💻 Online` + acceso `🔗 Google Meet` o `📍 Presencial` + `📌 Dirección`, además de los filtros `Todas / 💻 Online / 📍 Presencial`).
   - Presionar **`✓ Confirmar`** -> pasa a **`✓ confirmada`** -> presionar **`✔ Completar`** -> pasa a **`✔ completada`**.

---

## 3. Bloque 3 — Chuleta de Auditoría por Muestreo (`Criterio 7 · 15 pts`)

En la rúbrica, la comisión elige **3 requerimientos al azar** (normalmente 1 Funcional, 1 Seguridad, 1 Eficiencia) y **1 ADR**. Abre [`docs/trazabilidad.md`](./trazabilidad.md) y usa estas rutas directas:

### Rutas rápidas para los 3 requerimientos clave

1. **Funcional — `RF-04` (Cotizador CLP + PDF Corporativo):**
   - `OE-3` ([`docs/objetivos.md`](./objetivos.md)) -> `RF-04` ([`docs/requerimientos.md`](./requerimientos.md)) -> `UC-03, UC-08, Secuencia Flujo 1–2` ([`docs/arquitectura/README.md`](./arquitectura/README.md)) -> `AAI-25 / INT-HU-05` ([`docs/HISTORIAS_USUARIO_MPV_A3.md`](./HISTORIAS_USUARIO_MPV_A3.md) + Jira) -> `CP-HU05-01..09` ([`test/sprint3.test.js`](../test/sprint3.test.js)) -> [`docs/pruebas/jest-report-hito3.json`](./pruebas/jest-report-hito3.json) (`100%` líneas en [`src/cotizador.js`](../src/cotizador.js) y `98,46%` en [`src/pdfGenerator.js`](../src/pdfGenerator.js)) -> Rama `feat/AAI-25-HU-05-cotizacion-borrador-pdf` / commit `9acd69e` / tag `v3.0.0-sprint3`.
2. **Funcional / Concurrencia — `RF-06` (Agenda Benjamín):**
   - `OE-4` -> `RF-06` -> `UC-10, ER public.reuniones` -> `AAI-102` -> `CP-HU23-01..14` ([`test/hu23-reuniones-agenda.test.js`](../test/hu23-reuniones-agenda.test.js)) -> `14/14 PASS` y `100%` cobertura en [`src/agenda.js`](../src/agenda.js) -> Rama `feat/AAI-102-HU-23-agendamiento-reuniones-calendario` / merge `ec24b17` + reglas Review en `1212829`.
3. **Seguridad — `RNF-02` (HMAC-SHA256 + Bearer Token + `npm audit`):**
   - `Transversal` -> `RNF-02` (escenario 6 partes en [`docs/requerimientos.md`](./requerimientos.md)) -> `Componentes Capas 1–2` -> `HU-16, AAI-90` -> `CP-RNF-02` -> [`docs/calidad/npm-audit-hito3.json`](./calidad/npm-audit-hito3.json) (`0` críticos, `0` altos tras `npm audit fix`) + `20/20` ataques HTTP `401/403` bloqueados en [`docs/calidad/load-test-report.json`](./calidad/load-test-report.json) y [`docs/calidad/REPORTE_SEGURIDAD_Y_EFICIENCIA.md`](./calidad/REPORTE_SEGURIDAD_Y_EFICIENCIA.md).
4. **Eficiencia — `RNF-01` (Carga `N=50` y Latencia `< 4s`):**
   - `OE-1, OE-4` -> `RNF-01` -> `Diagrama Despliegue Fig6` -> `AAI-94, AAI-98` -> `CP-RNF-01` ([`docs/calidad/load-test-hito3.js`](./calidad/load-test-hito3.js) + `test/sprint3.test.js`) -> `500/500 OK`, `294,6 req/s`, `p95 = 169,06 ms` (`PDF p95 = 122,67 ms`) en [`docs/calidad/load-test-report.json`](./calidad/load-test-report.json) -> Rama `feat/AAI-98-TSK-03-concurrencia-informe-pruebas` (`3a117fc`).

### Demo de 30 segundos: *"Rompe a propósito este comportamiento: ¿la prueba lo detecta?"*

Si la comisión pide demostrar en vivo que un test realmente falla cuando el requisito se rompe:

1. Abrir [`src/arneses.js`](../src/arneses.js#L68) línea **68**:
   - Línea real: `fichaCorregida.equipo_marca = '[dato por confirmar]';`
   - Cambio temporal: `fichaCorregida.equipo_marca = ficha.equipo_marca;`
2. Ejecutar en terminal:
   ```powershell
   npx jest test/arneses.test.js --no-color
   ```
   -> Fallan de inmediato los tests de `CA-2` mostrando que esperaba `'[dato por confirmar]'` y recibió `'CoolBreeze Pro X9000'`.
3. Restaurar inmediatamente sin dejar cambios sucios:
   ```powershell
   git checkout -- src/arneses.js; npx jest test/arneses.test.js --no-color
   ```
   -> Vuelve a **`15/15 PASS`** en verde.

---

## 4. Plan B de Contingencia (Solo si falla Wi-Fi, Meta o Gemini supera timeout en sala)

- Si WhatsApp Web se desconecta o Meta tiene retraso de entrega: proyectar las capturas reales versionadas en [`docs/evidencias_png/`](./evidencias_png/) (`Evidencia_AAI_88_WhatsApp_Cotizacion_PDF.png`, `Evidencia_AAI_25_PDF_Corporativo_Real.jpg`, `Evidencia_AAI_104_Widget_Calendario_Reuniones.png`), abrir el Dashboard directo en Render y mostrar `POST /api/reuniones` + validación de horario hábil directo desde la UI web.
- Si piden repetir la prueba de carga o cobertura en vivo sin internet:
  ```powershell
  npx jest --coverage --no-color
  node docs/calidad/load-test-hito3.js
  ```
