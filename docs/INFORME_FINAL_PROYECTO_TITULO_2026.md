# Informe Final de Proyecto de Título — Agente Autónomo de Triage Comercial, Cotización PDF y Agenda Inteligente (InterChile Clima SpA)

**Universidad:** Universidad Andrés Bello  
**Facultad:** Facultad de Ingeniería  
**Escuela:** Escuela de Ingeniería en Computación e Informática  
**Asignatura:** Portafolio de Título — Entrega Final Integral (`Revisión Académica R1`)  
**Título del Proyecto:** Sistema Autónomo Conversacional de Pre-Diagnóstico Técnico, Triage Comercial, Cotización Referencial en PDF y Agendamiento Inteligente vía WhatsApp para InterChile Clima SpA  
**Versión Base Evaluada y Cortes Verificables:** `v3.3.2-final` (`12-12-2026`, `e3ee33b` en `main`) · Corte Sprint 3: `v3.1.0-sprint3-cierre` (`23-11-2026`) / `1212829` (`24-11-2026`) · Ajuste Post-Defensa: `a475bfa` (`13-12-2026`)  
**Autor:** Carlos Gabriel González Salgado  
**Profesora Metodológica:** Sarita González Catalán  
**Profesor Guía Técnico:** Matías Vargas Marín  
**Empresa Contraparte (Stakeholder Real):** InterChile Clima SpA — Benjamín Yáñez Lasalvia (Gerente Comercial y de Operaciones)  
**Repositorio Oficial GitHub:** `https://github.com/Afkllife2/bot-triage-interchile`  
**Servicio en Producción (24/7):** `https://bot-triage-interchile.onrender.com/dashboard`  
**Canal WhatsApp Oficial:** `+56 9 7235 2751`  
**Lugar y Fecha:** Santiago, Chile — Diciembre de 2026 *(Edición revisada R1: 15 de diciembre de 2026)*  

---

# CAPÍTULO I · FORMULACIÓN, DISEÑO Y PLANIFICACIÓN DEL PROYECTO

## 1. Introducción

La mensajería instantánea en dispositivos móviles se consolidó como el canal dominante de vinculación entre empresas de servicios técnicos y sus clientes. En Chile, la penetración de internet en hogares alcanza niveles históricos cercanos al 96,5% (Subsecretaría de Telecomunicaciones de Chile [SUBTEL], 2025), mientras que el uso cotidiano de plataformas de mensajería supera el 90% de los usuarios conectados (DataReportal, 2025). En el ámbito comercial, el estudio global *The State of Business Messaging* (`N = 11.056` consumidores en 22 mercados) reporta que el 73,3% de los clientes prefiere contactar comercios vía mensajería directa y el 75,1% espera agilidad equivalente a una conversación personal (Meta & Kantar, 2026).

En el rubro de climatización residencial, comercial e industrial (HVAC), esta inmediatez es crítica tanto para urgencias en clínicas, oficinas y cadenas comerciales como para programas preventivos. Conforme al estándar ANSI/ASHRAE/ACCA 180-2018 y a la guía *Operations & Maintenance Best Practices* del Departamento de Energía de Estados Unidos (ASHRAE, 2018; U.S. Department of Energy [DOE/FEMP], s. f.), responder de forma tardía o sin levantamiento técnico previo incrementa los costos correctivos en horas extraordinarias, traslados improductivos y detenciones operativas; en contraste, la planificación preventiva estructurada reduce entre un 8% y un 12% el gasto total de mantención y entre un 5% y un 20% el consumo energético. Asimismo, Oldroyd, McElheran y Elkington (2011) demostraron en *Harvard Business Review* que responder una solicitud comercial dentro de la primera hora multiplica por casi siete veces la probabilidad de calificación frente a esperas superiores a 60 minutos.

El presente **Informe Final de Proyecto de Título (Revisión Académica R1)** consolida la formulación, análisis causal, objetivos SMART con métricas unificadas, diseño formal (Kruchten, 1995; Object Management Group [OMG], 2017), estudio de factibilidades en cuatro pilares (técnica, económica, operacional/legal y social), gestión ágil incremental (Sprints 1, 2 y 3 con separación estricta entre el corte contractual de noviembre y la estabilización de diciembre), aseguramiento de calidad bajo **ISO/IEC 25010** y resultados delimitados según su alcance real de medición para **InterChile Clima SpA**.

---

## 2. Matriz de Evolución del Proyecto e Indicaciones Docentes

Durante el semestre anterior existía un prototipo académico teórico de verificación en la red social X (*Bot Verificador X*). A partir de la reorientación metodológica acordada con la docencia de la asignatura en agosto de 2026, el proyecto fue reformulado íntegramente sobre un problema empresarial real en **InterChile Clima SpA**. Con el fin de no atribuir mejoras tardías al cierre original del Sprint 3, la Tabla 1 distingue explícitamente cada sesión de revisión, su corte temporal y la evidencia asociada.

*Tabla 1: Matriz de evolución del proyecto y trazabilidad de indicaciones docentes y de contraparte por corte temporal.*

| Origen / Corte Temporal | Hallazgo o Indicación Recibida | Decisión Técnica y Metodológica Aplicada | Evidencia Trazable |
| --- | --- | --- | --- |
| Re-enfoque Inicial (`Ago 2026` · Prof. Sarita González) | Reemplazar problemática teórica previa por levantamiento real en empresa chilena con dolor comercial medible. | Entrevistas con Benjamín Yáñez Lasalvia (InterChile Clima SpA); creación del proyecto Jira `AAI`, análisis causal, KPIs y backlog de `97 SP`. | `docs/REGISTRO_CAMBIOS_PROFESORES.md` · Jira `AAI` |
| Review Sprint 1 (`08–09 Sep 2026` · Prof. Sarita & Prof. Madrid) | Cerrar el ciclo con respuesta al cliente en WhatsApp (*no caja negra*) y mitigar expiración `24 h` de tokens Meta. | Incorporación de `HU-NEW` (*Outbound* `+8 SP`), Acta S1 y migración planificada a *System User Token* permanente en S2. | `docs/ACTA_REVIEW_SPRINT_1.md` · Tag `v1.0.0-sprint1` (`09-09-2026`) |
| Review Sprint 2 (`18 y 22 Oct 2026` · Prof. Sarita, Prof. Matías Vargas & Benjamín) | Exigir cobertura automatizada (`jest --coverage`), contingencia ante posible atraso de ERP Kronos (`R-15`) y sumar línea de *Arriendo*. | Formalización del Plan `R-15` (Dashboard + Agenda propios), conmutación a *List Messages* Meta (7 líneas, `34 -> 39 SP`) y despliegue en Render SSL. | `docs/Acta_Sprint_Review_Sprint_2.md` · `af54cbe` / `backup/pre-ramas-6cd4a78` |
| Cierre Contractual Sprint 3 (`09–24 Nov 2026` · Prof. Sarita & Prof. Matías Vargas) | Aplicar `1` rama Git por HU, worklog por subtarea, informe de pruebas separado y aislar KPIs comerciales de métricas técnicas QA. | Reorganización de `/dashboard` en **4 KPIs comerciales** + panel colapsable **Auditoría QA** (`ADR-04`), agenda con reglas horarias (`1212829`) e informe QA. | `v3.1.0-sprint3-cierre` (`23-11`, `84/84`) · `1212829` (`24-11`, `87/87`) · `docs/INFORME_DE_PRUEBAS_SPRINT_3.md` |
| Estabilización Pre-Defensa (`25 Nov – 12 Dic 2026` · Benjamín Yáñez & Docencia) | Diálogo libre sin menús `1/2`, tarifario oficial `34` códigos (`D01–E02`) + Opción A, bandeja de 4 filtros + `+ Nuevo Ticket`, sucursal por folio, agenda `1–5h` + DnD, `DELETE` auditado y cierre `DT-02`. | Carga `src/cotizador.js` (`D01–E02`), tablas Postgres con `RLS` (`conversaciones_bot`, `webhook_mensajes_procesados`), sync WhatsApp-Tickets y `109/109 PASS`. | Ramas `develop`/`main` · Tag `v3.3.2-final` (`12-12-2026`, `e3ee33b`) |
| Post-Entrega y Revisión R1 (`13–15 Dic 2026` · Defensa Título & Rúbrica `R1`) | Validación de emergencia dominical en terreno con Benjamín (agenda L–D + selector de técnico en tickets operativos) y observaciones de evaluación `R1` (`R1_InformeFinal_Gonzalez57.pdf`). | Despliegue post-defensa (`a475bfa`), anonimización de capturas (`C14`), unificación SMART (`C3–C4`), factibilidad social (`C6`) y separación rigurosa de cortes y alcances (`C10–C13`). | Commit `a475bfa` (`13-12-2026`) · Informe R1 (`15-12-2026`) |

---

## 3. Fundamentación del Problema (`C1`)

### 3.1. Contexto Operacional del Negocio

**InterChile Clima SpA** (`https://interchileclima.cl/`) presta servicios de mantención preventiva, reparación de fallas de urgencia, instalación, suministro/cotización de equipos nuevos, proyectos comerciales complejos y arriendo de climatizadores residenciales, comerciales e industriales (*Split muro*, *Cassette*, *Piso-Cielo*, *Ducto*, *VRV/VRF*, *Fan coil*, *Rooftop*, *UMA* y *Chiller*). Su operación combina atención a clientes domiciliarios y contratos B2B críticos (clínicas médicas, oficinas y locales comerciales).

En el levantamiento efectuado con **Benjamín Yáñez Lasalvia** (Gerente Comercial y de Operaciones), se determinó que **más del 80% de las solicitudes comerciales y emergencias ingresan mediante WhatsApp**. Previo al proyecto, la empresa operaba sin un sistema de admisión (*intake*) automatizado: la recepción dependía exclusivamente de revisión manual de chats en horario laboral y de transcripción artesanal hacia planillas o el sistema de gestión en evolución (**ERP Kronos 2.0**).

### 3.2. Cuantificación de la Situación Actual (*AS-IS*), Línea Base Estimada y Muestra Fechada

Con estricto rigor metodológico (`C1`), se declara que **InterChile Clima SpA no disponía antes del proyecto de una planilla histórica ni registro transaccional fechado** que midiera tiempos de primera respuesta o tasa de completitud por mensaje (carencia documental que formaba parte del problema de falta de trazabilidad). En consecuencia, **los rangos previos de `4–12 h` y `15–40 min` constituyen una línea base referencial declarada por entrevista con la contraparte, y no una serie estadística histórica medida**.

Para establecer trazabilidad verificable sin reconstruir retrospectivamente datos inexistentes, la Tabla 2 separa explícitamente: **(a) la línea base referencial declarada por franja laboral/no laboral** (fuente, responsable y período habitual previo), y **(b) una muestra fechada inicial registrada en el sistema** (`N = 5` folios ingresados en `public.casos_triage` entre el `26-11-2026` y el `12-12-2026`), distinguiendo tiempo hasta **primera respuesta técnica** de tiempo hasta **ficha cotizable completa**. *(Se deja constancia expresa de que la latencia HTTP o del bot por turno medida en segundos no se compara aritméticamente como equivalente al ciclo humano completo de 15–40 minutos, dado que este último involucra múltiples turnos o visitas en casos complejos).*

*Tabla 2: Separación entre línea base AS-IS declarada por franja (Ago–Sep 2026) y muestra fechada registrada en sistema (26 Nov – 12 Dic 2026).*

| Categoría / Dimensión | Fuente, Responsable y Período | Franja / Segmento | Primera Respuesta | Tiempo / Condición hasta Ficha Cotizable | Naturaleza del Dato |
| --- | --- | --- | --- | --- | --- |
| **AS-IS · Horario Laboral** (`L–V 09:00–18:00`) | Entrevista a Benjamín Yáñez Lasalvia (`InterChile`) · Levantamiento Ago–Sep 2026 | Consultas diurnas estándar o comerciales | `15 – 60 min` estimados según disponibilidad del ejecutivo en terreno | `15 – 40 min` estimados de diálogo fragmentado manual para completar equipo, marca, comuna y servicio | **Referencia declarada** *(sin log histórico previo)* |
| **AS-IS · Horario No Laboral** (`L–V >18:00` y fines de semana) | Entrevista a Benjamín Yáñez Lasalvia (`InterChile`) · Levantamiento Ago–Sep 2026 | Urgencias nocturnas o fin de semana | `4 – 12 horas` estimadas hasta revisión matinal | `>= 12 horas` hasta levantar antecedentes, validar tarifa e ingresar seguimiento manual | **Referencia declarada** *(sin log histórico previo)* |
| **AS-IS · Volumen Estimado** | Declaración comercial InterChile & SUBTEL (`2025`) · Ago 2026 | Canal WhatsApp vs. otros canales | `> 80%` ingreso vía WhatsApp *(referencia operativa PYME estimada `~300` req/mes a validar)* | Sin cálculo estandarizado IVA `19%` ni calendario compartido bloqueado | **Parámetro estimado** *(por validar en operación)* |
| **Muestra Sistema · Folio `#1`** | PostgreSQL `casos_triage` · Carlos González / Validación Benjamín · `26-11-2026 13:29 UTC` | Horario laboral · WhatsApp | Respuesta automática en turno (`< 4,0 s` técnico según `metricsStore` / SLA) | Mantención Split Daikin (`Providencia`) con cálculo neto + IVA = `$53.550 CLP` generado tras cierre de turno | **Muestra fechada** *(piloto controlado)* |
| **Muestra Sistema · Folio `#4`** | PostgreSQL `casos_triage` · Carlos González · `26-11-2026 13:14 UTC` | Horario laboral · WhatsApp | Respuesta automática en turno (`< 4,0 s` técnico) | Falla técnica urgente con marca no catalogada sanitizada a `[dato por confirmar]` (`Por evaluar` sin monto cerrado) | **Muestra fechada** *(control anti-alucinación)* |
| **Muestra Sistema · Folio `#6`** | PostgreSQL `casos_triage` · Carlos González / Prueba viva Benjamín · `30-11-2026 18:00 UTC` | Borde fin jornada · WhatsApp (`Anexo A-6/A-7`) | Respuesta inmediata en el mismo minuto (`15:00 -> 15:00` en chat, promedio vivo `~2,67 s`) | Ficha completa `D01` (`Split muro Daikin · Providencia`: Neto `$60.000 + IVA $11.400 = $71.400 CLP` y `%PDF-1.4`) en `1` intercambio completo | **Muestra fechada** *(traza real WhatsApp + PDF)* |
| **Muestra Sistema · Folios `#7` y `#10`** | PostgreSQL `casos_triage` + `reuniones` · Validación Dashboard · `12-12-2026 11:03 y 13:56 UTC` | Horario laboral · WhatsApp (`#7`) y Manual `+ Nuevo Ticket` (`#10`) | Acuse inmediato (`#7`) / Alta directa en `< 1 min` (`#10`) | Proyectos Chiller y Split piso cielo clasificados como `Por evaluar` (Opción A `null`); `#10` con visita `2h` vinculada en Agenda `#R-7` | **Muestra fechada** *(casos no elegibles para tarifa fija)* |

---

## 4. Análisis Causal de la Problemática (`C2`)

### 4.1. Árbol de Problemas — Causas Organizacionales vs. Riesgo Tecnológico

Para evitar confundir falencias del proceso comercial de la empresa con riesgos propios de la tecnología elegida, el diagnóstico distingue explícitamente **tres causas organizacionales del proceso manual AS-IS** respecto de **un riesgo tecnológico inherente al uso de Inteligencia Artificial Generativa (`RT-01`)**. La Figura 1 ilustra esta separación estructural.

![Árbol de Problemas — Causas Organizacionales vs. Riesgo Tecnológico IA](diagramas_v32/diag_01_arbol_problemas_v32.png)

*Figura 1. Árbol de Problemas aplicado a InterChile Clima SpA, separando causas organizacionales del proceso manual (azul) y riesgo tecnológico de alucinación en LLM (naranja).*

### 4.2. Técnica de los 5 Porqués (Convergencia a Causa Raíz Organizacional)

1. **¿Por qué InterChile pierde oportunidades comerciales y sufre sobrecarga operativa?** Porque los ejecutivos demoran en responder fuera de horario laboral (estimado `4–12 h`) y dedican esfuerzo manual reiterativo (`15–40 min` estimados por caso) para depurar conversaciones informales.
2. **¿Por qué deben depurar manualmente cada conversación?** Porque las solicitudes entrantes llegan sin estructura mínima, omitiendo tipo de servicio, categoría de equipo, marca, comuna y nivel de urgencia.
3. **¿Por qué los clientes envían mensajes incompletos sin formato uniforme?** Porque no existe un flujo de admisión guiado y continuo `24/7` capaz de capturar, normalizar y confirmar los datos requeridos al primer contacto.
4. **¿Por qué el seguimiento, la estimación referencial y las visitas se desordenan?** Porque los antecedentes quedan aislados en chats del teléfono sin vinculación con el tarifario `CLP + IVA`, un registro único de solicitudes ni una agenda compartida libre de topones.
5. **Causa Raíz Organizacional (validada con la contraparte Benjamín Yáñez Lasalvia, independiente de la solución tecnológica):** **Ausencia de un proceso comercial y de admisión (*intake*) estandarizado, continuo y trazable en InterChile Clima SpA** —desde el primer contacto en WhatsApp hasta la consolidación de ficha técnica cotizable, cotización referencial y agendamiento de visitas/reuniones. *(Separadamente, si se selecciona IA generativa para soportar parte de este flujo, emerge el riesgo tecnológico secundario `RT-01` de alucinación en LLM [Ji et al., 2023; Huang et al., 2025], tratado como restricción de diseño).*

### 4.3. Matriz Causal con Frecuencia, Impacto, Prioridad y Validación

La Tabla 3 registra la magnitud cualitativa y prioridad de cada causa organizacional frente al riesgo tecnológico de la solución, documentando la validación explícita con la contraparte comercial.

*Tabla 3: Matriz causal — frecuencia, impacto, prioridad, validación empresarial y módulo de solución vinculado.*

| Código | Categoría | Descripción de la Causa / Riesgo | Frecuencia Observada (*AS-IS*) | Impacto Operacional y Comercial | Prioridad | Validación Contraparte | Módulo de Solución Vinculado |
| --- | --- | --- | --- | --- | :---: | --- | --- |
| **CA-01** | **Causa Organizacional** *(Proceso)* | Recepción dependiente de disponibilidad humana sin canal estandarizado `24/7`. | **Alta** *(diaria fuera de horario L–V y fines de semana)* | **Alto** (`4–12 h` estimadas sin respuesta nocturna y fuga potencial de emergencias B2B). | **1 · Crítica** | Confirmada con B. Yáñez (`Ago 2026`) | Webhook WhatsApp Cloud API + Render (`src/server.js`, `src/whatsapp.js`) |
| **CA-02** | **Causa Organizacional** *(Proceso)* | Admisión informal sin taxonomía ni captura secuencial de campos obligatorios. | **Muy Alta** *(estimada `> 80%` de mensajes iniciales ambiguos)* | **Alto** (`15–40 min` estimados de repreguntas y visitas a terreno sin diagnóstico base). | **1 · Crítica** | Confirmada con B. Yáñez (`Ago–Oct 2026`) | Motor multi-turno `Gemini + Zod` con historial PG (`src/brain.js`, `src/db.js`) |
| **CA-03** | **Causa Organizacional** *(Proceso)* | Desconexión entre chats, tarifario `CLP/IVA`, agenda comercial y ERP Kronos 2.0 en desarrollo. | **Media-Alta** *(cotizaciones y coordinaciones diarias/semanales)* | **Alto** (riesgo de errores tributarios manuales, demora documental y topones de agenda). | **2 · Alta** | Confirmada en Reviews S2–S3 (`Oct–Nov`) | `src/cotizador.js`, `src/pdfGenerator.js`, `src/agenda.js` y `public/dashboard.html` |
| **RT-01** | **Riesgo Tecnológico de la Solución** *(IA)* | Tendencia de los LLM a inventar marcas, repuestos o valores fuera de catálogo si operan sin control. | **Latente** *(potencial en cada inferencia LLM sin validación)* | **Crítico** (compromisos técnicos falsos o precios inexistentes frente al cliente). | **1 · Crítica** *(Mitigación de diseño)* | Restricción técnica validada en S2 (`test/arneses.test.js`) | Arnés determinista (`src/arneses.js` + `src/kronos.js`) y regla Opción A (`null`) |

---

## 5. Alcance, Objetivos SMART y Métricas del Proyecto (`C3`, `C4`, `C5`)

### 5.1. Objetivo General (`OG` — Resultado Empresarial)

Al cierre del Sprint 3 (**`24-11-2026`**), implementar y validar un Producto Mínimo Viable (PMV) de admisión, triage, cotización referencial en PDF y agenda comercial vía WhatsApp para **InterChile Clima SpA**, reduciendo en **`>= 70%`** el tiempo de primera respuesta frente a la línea base comparable y alcanzando **`>= 95%`** de fichas cotizables completas *(umbral unificado mediante control de cambios `CC-01`)*, con los controles de exactitud y agenda definidos en `OE-2` a `OE-4`. *Al no disponerse de una línea base histórica medida previamente en logs empresariales, se declara reducción estimada frente al rango reportado por la contraparte y no impacto longitudinal medido.*

### 5.2. Objetivos Específicos SMART (Separación Técnica vs. Negocio y Contribución Causal)

Conforme a la reformulación metodológica para preservar las metas originales sin declarar cumplimiento retroactivo injustificado, cada objetivo delimita explícitamente **universo, unidad, método de verificación, fecha de corte (`24-11-2026`), versión posterior de estabilización (`12-12-2026`) y contribución directa a las causas `CA-01`–`CA-03` y `RT-01`**:

- **OE-1 (`CA-01` y `CA-02` · Admisión `24/7` y Estructuración Multi-Turno):** Al cierre del Sprint 2 implementar la admisión criptográfica (`HMAC-SHA256`) con memoria multi-turno y al **`24-11-2026`** validar tiempo promedio técnico de respuesta WhatsApp **`< 4,0 s`**, reducción estimada **`>= 70%`** en primera respuesta frente a línea base comparable y **`>= 95%`** de fichas elegibles completas. *Protocolo y separación:* distingue indicador técnico (`latencia de turno bot < 4,0 s`) de indicador de negocio (`completitud estructural de fichas elegibles` con campos obligatorios `cliente_nombre`, `tipo_solicitud`, `equipo_tipo/marca`, `sucursal_comuna` y exclusión de proyectos complejos `Por evaluar`). *Contribución causal:* ataca `CA-01` (respuesta continua `24/7`) y `CA-02` (estructura en turno inicial).
- **OE-2 (`RT-01` · Mitigación Determinista Anti-Alucinaciones):** Al cierre del Sprint 2 implementar y al **`24-11-2026`** validar un arnés determinista (`src/arneses.js` + adaptador `src/kronos.js`) que intercepte y sanitice a `[dato por confirmar]` el **`100%` de entidades no catalogadas dentro del banco de pruebas definido (`15` casos automatizados + casos negativos controlados)**, sin modificar entidades válidas ni mutar los objetos base. *Alcance honesto:* acredita comportamiento sobre el banco de pruebas (`15/15`) y muestra en vivo, **sin demostrar ausencia universal de alucinaciones ni integración remota productiva con Kronos 2.0 (`DT-01`)**.
- **OE-3 (`CA-03` Financiera · Cotizador Determinista CLP y Ficha `%PDF-1.4`):** Al **`24-11-2026`** habilitar generación de cotizaciones referenciales con **`100%` de exactitud aritmética** (`Neto + IVA 19% = Total CLP` en catálogo vigente y retorno `null` fuera de catálogo mediante **Opción A**) y descarga de **`100%` de archivos `%PDF-1.4` de la muestra acordada en `< 3,0 s` extremo a extremo** *(ampliado posteriormente en estabilización `12-12-2026` al tarifario oficial completo de `34` códigos `D01–E02` mediante control de cambios `CC-03`)*. *Contribución causal:* elimina cálculos manuales propensos a error e imprecisión tributaria (`CA-03`).
- **OE-4 (`CA-03` Operativa y Contingencia `R-15` · Agenda `409` y Calidad):** Al **`24-11-2026`** habilitar agenda comercial y gestión autónoma de solicitudes en Dashboard sin dependencia del ERP Kronos productivo (`R-15`), garantizando **`0` dobles reservas** en pruebas concurrentes (`N = 20` ráfagas y bloqueo `SELECT ... FOR UPDATE`), **`>= 99%` de operaciones válidas exitosas** *(contabilizando rechazos esperados `HTTP 409 HORARIO_OCUPADO` aparte de fallas reales)*, **`>= 70%` de cobertura de líneas** en `Jest` y **`0` vulnerabilidades críticas o altas abiertas** en auditoría `npm audit` fechada. *Separación temporal:* distingue explícitamente las métricas del corte **`24-11-2026`** (`v3.1.0-sprint3-cierre` `84/84` y `1212829` `87/87`) respecto de la versión estabilizada **`12-12-2026`** (`v3.3.2-final`, `109/109`).

### 5.3. Control de Cambios y Definición Formal de Métricas (`C4`)

Para resolver la discrepancia documental previa (`>= 90%` en tabla de formulación frente a `>= 95%` en cierre) y dejar trazabilidad auditable de los ajustes de alcance desde el Sprint 1 hasta la estabilización final, la Tabla 4 formaliza los controles de cambio aprobados y la Tabla 5 unifica la definición matemática completa de cada indicador (**separando latencia HTTP, latencia bot en vivo y atención comercial humana**).

*Tabla 4: Control formal de cambios de metas, alcance y denominadores aprobados.*

| ID Control | Fecha | Elemento Modificado | Versión Anterior -> Versión Unificada | Solicitante / Aprobación | Respaldo Documental |
| --- | --- | --- | --- | --- | --- |
| **CC-01** | `24-11-2026` *(formalizado R1 `15-12`)* | Meta unificada de completitud de fichas elegibles (`OG`, `OE-1`, `KPI-04`) | Coexistencia `>= 90%` (tabla diseño) vs `>= 95%` (cierre) **-> Unificada en `>= 95%`** de fichas preventivas/estándar cerradas con campos obligatorios | Equipo / Validado en revisión metodológica (`C4`) | `docs/INFORME_FINAL_PROYECTO_TITULO_2026.md` (Secc. 5.1–5.3) |
| **CC-02** | `18-10-2026` *(Sprint 2)* | Cobertura de líneas comerciales y botones Meta (`AAI-70`) | `3` botones iniciales (`34 SP`) **-> `7` líneas incl. *Arriendo* con *List Messages* (`39 SP`)** | Benjamín Yáñez (InterChile) / Aprobado Review S2 | `docs/ACTA_REVIEW_SPRINT_2.md` · `Acta_Sprint_Review_Sprint_2.md` |
| **CC-03** | `24-11-2026` & `30-11..12-12` *(Estab.)* | Desacople QA UI (`AAI-94`) y expansión tarifario/agenda pre-defensa | KPIs técnicos en portada y tarifa base S3 **-> 4 KPIs negocio + panel QA colapsable (`ADR-04`), `34` códigos `D01–E02`, multi-hora `1–5h`, DnD y `RLS` (`DT-02`)** | Prof. Sarita (`AAI-94`) & Benjamín Yáñez / Implementado en `v3.3.2-final` | Commits `9ea54db`, `6bfccbc` .. `e3ee33b` (`CHANGELOG.md`) |

*Tabla 5: Matriz trazable Causa — OE — KPI — Fórmula — Denominador — Línea Base — Meta — Separación Técnica vs. Negocio.*

| Causa / OE | ID KPI & Naturaleza | Indicador | Fórmula Explícita | Universo / Denominador y Exclusiones | Línea Base (*AS-IS*) | Meta Unificada (`24-11`) | Método, Ventana y Versión |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **CA-01 · OE-1** | **KPI-01a** *(Técnico)* | Latencia media respuesta bot WhatsApp ($\bar{L}_{\text{WA}}$) | $\bar{L}_{\text{WA}} = \frac{\sum_{i=1}^{N} t_i}{N}$ | Turnos procesados por webhook `/webhooks/meta` hacia Gemini (`N=20` ráfaga QA o ventana viva `metricsStore`) | N/A *(no existía bot; `4–12 h` humano no se mezcla en unidad)* | **`< 4.000 ms` (`< 4,0 s`)** | `src/metricsStore.js` + `test/sprint3.test.js` (`v3.1` / `v3.3.2`) |
| **CA-01 · OE-1** | **KPI-01b** *(Técnico SLA)* | Cumplimiento SLA turnos bajo umbral ($\%_{\text{SLA}}$) | $\%_{\text{SLA}} = \frac{\#\{i : t_i < 4000\text{ ms}\}}{N_{\text{turnos}}} \times 100$ | Ventana móvil de hasta `200` turnos válidos en `metricsStore.js` (`GET /api/metricas`) | `0%` automatizado | **`>= 95%` turnos bajo `4,0 s`** | `metricsStore.js` + panel QA (`AAI-94`, corte `24-11` y `12-12`) |
| **CA-01 · OE-1** | **KPI-01c** *(Técnico API)* | Latencia percentil 95 API HTTP y PDF ($P_{95}$) | $P_{95}(t_{\text{HTTP}})$ sobre $N=500$ reqs *(informado separado de promedio)* | `50` usuarios virtuales × `10` rondas (`4` endpoints local loopback c/bordes simulados) | N/A *(no comparable con atención humana)* | **`p95 <= 2000 ms` API · `< 3000 ms` PDF** (`< 1%` error) | `load-test-hito3.js` (`25-11` / `load-test-report.json`) |
| **CA-01 · OE-1** | **KPI-02** *(Negocio)* | Reducción estimada de primera respuesta ($\Delta R_1$) | $\Delta R_1 = \frac{T_{\text{AS-IS}} - T_{\text{bot}}}{T_{\text{AS-IS}}} \times 100$ | Comparación frente a rango declarado `4–12 h` fuera de turno (`240–720 min`); sin promedio histórico en logs | `4–12 h` fuera de turno; `15–40 min` filtro humano | **`>= 70%` reducción estimada** | Muestra controlada + contraste referencial (`C1`) |
| **CA-02 · OE-1** | **KPI-03** *(Negocio)* | Completitud estructural de fichas elegibles ($\%_{\text{Comp}}$) | $\%_{\text{Comp}} = \frac{\text{Fichas elegibles completas}}{\text{Total fichas elegibles en ventana}} \times 100$ | **Denominador:** solicitudes de servicio catalogado estándar (`cliente_nombre`, `tipo_solicitud`, `equipo_tipo/marca`, `sucursal_comuna`). **Excluidas:** derivaciones de proyecto `Por evaluar` o falla no catalogada (`#4/#7/#10`) | Solicitudes informales ambiguas sin estructura | **`>= 95%`** *(unificado `CC-01`)* | Muestra curada `casos_triage` (`26-11..12-12`, $N=5$, `2/2` elegibles) |
| **CA-02 · OE-1** | **KPI-04** *(Negocio)* | Derivación humana y silencio IA ($\%_{\text{Sil}}$) | $\%_{\text{Sil}} = \frac{\text{Turnos post-handoff sin llamada LLM}}{\text{Total turnos tras } \text{requiere\_humano=true}} \times 100$ | Mensajes recibidos desde teléfonos con `estado = 'derivado'` | `100%` atención manual sin registro | **`100%` silencio post-handoff** | `test/interchile.test.js` + `Evidencia_Produccion_Numero_Oficial_Derivacion.png` |
| **RT-01 · OE-2** | **KPI-05** *(Técnico)* | Efectividad arnés en banco definido ($\%_{\text{Arnés}}$) | $\%_{\text{Arnés}} = \frac{\text{Entidades no catalogadas -> [dato por confirmar]}}{\text{Casos negativos del banco definido}} \times 100$ | **Banco definido:** `15` pruebas en `test/arneses.test.js` + casos vivos de verificación (catálogo local `Kronos`) | `0%` control algorítmico (Ji et al., 2023) | **`100%`** en banco sin mutar base | `test/arneses.test.js` (`v3.1` y `v3.3.2`) + `logs/alucinaciones.log` |
| **CA-03 · OE-3** | **KPI-06** *(Negocio / Fin.)* | Exactitud tarifaria CLP + IVA (`19%`) y descarga PDF | Exactitud booleana frente a matriz tarifaria oficial (`D01–E02`) y tiempo $t_{\text{PDF}} < 3,0\text{ s}$ | **Exactitud:** `34` códigos preventivos + casos `null` Opción A. **Descarga:** carga HTTP PDF (`N=125`) + descarga viva en muestra (`Folio #6`) | Cálculo manual propenso a error | **`100%` exactitud y `< 3,0 s` PDF en muestra** | `test/sprint3.test.js`, `load-test-report.json`, `real_ficha_ticket_6.pdf` |
| **CA-03 · OE-4** | **KPI-07** *(Técnico)* | Concurrencia sin doble reserva (`409`) | $\%_{\text{Éxito}} = \frac{\text{Ops válidas } (200/201 + 409\text{ esperados})}{N_{\text{operaciones}}} \times 100$ | Ráfaga WhatsApp `N=20` y colisiones simuladas de agenda/visita (`SQLSTATE 23505 / FOR UPDATE`), **reportando `409` esperados aparte de fallas (`5xx`)** | Riesgo manual de doble reserva | **`0` topones · `>= 99%` éxito (`N=20`)** | `test/sprint3.test.js` + `test/hu23-reuniones-agenda.test.js` + `test/db-contrato.test.js` |
| **CA-03 · OE-4** | **KPI-08** *(Calidad SW)* | Cobertura automatizada y seguridad `npm audit` | $\%_{\text{Lines}} = \frac{\text{Líneas cubiertas en Jest}}{\text{Líneas ejecutables en } \text{src/}} \times 100$ | Todos los módulos `src/*.js` ejecutados con bordes externos simulados + auditoría dependencias `npm audit` | `0%` cobertura / sin auditoría inicial | **`>= 70%` líneas · `0` críticas/altas** | `npx jest --coverage` (`23-11`, `24-11`, `12-12`) + `npm-audit-hito3.json` |

### 5.4. Propuesta de Solución (*Escenario TO-BE*)

El escenario *TO-BE* reemplaza el flujo manual fragmentado por un proceso automatizado continuo `24/7` que separa **comprensión conversacional** (LLM) de **reglas deterministas y control transaccional** (código auditable y PostgreSQL). El modelado comparativo completo entre ambos flujos operacionales bajo notación BPMN 2.0 se presenta en la **Figura 2** (Sección 8), evidenciando carriles, compuertas de decisión, derivación humana de excepción y contingencia ante el desfase del ERP Kronos (`R-15`).

### 5.5. Alternativas de Solución Evaluadas y Justificación de Exclusiones (`C5`)

Para sustentar objetivamente la selección arquitectónica más allá de una comparación descriptiva, la Tabla 6 aplica una matriz homogénea de **cinco criterios ponderados** (`1` = deficiente a `5` = óptimo): **Cobertura de causas `CA-01..03` (`30%`)** (peso mayor por responder directamente al dolor empresarial identificado), **Seguridad y control anti-alucinación `RT-01` (`25%`)**, **Costo total de implantación y operación PYME (`15%`)**, **Baja dependencia externa de terceros/ERP (`15%`)** y **Esfuerzo viable dentro del horizonte de `97 SP` (`15%`)**.

*Tabla 6: Evaluación comparada ponderada y homogénea de alternativas de solución (escala 1–5).*

| Alternativa Evaluada | Cobertura Causas (`30%`) | Seguridad y Control `RT-01` (`25%`) | Costo Total Inv. + Op. (`15%`) | Baja Dep. Externa / ERP (`15%`) | Esfuerzo Viable `97 SP` (`15%`) | Puntaje Ponderado | Decisión / Justificación |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | --- |
| **1. Atención Manual en WhatsApp Business** | `1` *(no escala 24/7 ni agenda)* | `3` *(humana, pero sin auditoría)* | `2` *(alto costo hora hombre)* | `5` *(cero software extra)* | `5` *(sin desarrollo)* | **`2,60 / 5,00`** | **Descartada:** Mantiene `CA-01`, `CA-02` y `CA-03` intactas (`4–12 h` nocturnas y topones). |
| **2. Chatbot Rígido de Árbol/Botones Fijos** | `2` *(fricción en fallas complejas)* | `5` *(sin texto generativo libre)* | `4` *(muy bajo costo)* | `4` *(depende de API Meta `3` botones)* | `4` *(implementación rápida)* | **`3,65 / 5,00`** | **Descartada como núcleo único:** Falla en lenguaje coloquial y tope de `3` *Reply Buttons* Meta (`R-09`). |
| **3. LLM Generativo Directo sin Arnés ni ERP Desacoplado** | `4` *(fluido, pero riesgoso en precios)* | `1` *(alta alucinación e inconsistencia IVA)* | `3` *(similar en tokens, alto riesgo comercial)* | `2` *(si se acopla directo a ERP bloquea entregas)* | `4` *(rápido inicialmente, costoso depurar)* | **`2,80 / 5,00`** | **Descartada por riesgo:** Expone a promesas técnicas falsas (`RT-01`) y errores CLP/IVA. |
| **4. Arquitectura Híbrida Determinista + LLM Zod + Adaptador Desacoplado** | **`5`** *(cubre `CA-01..03` con fallback)* | **`5`** *(arnés `100%` banco, `HMAC`, `Bearer`, `409`)* | **`4`** *(aporte académico + `USD 0–17/mes` infra)* | **`4`** *(contrato `KRON2-152` + Dashboard `R-15`)* | **`4`** *(ejecutable en 3 Sprints `97 SP`)* | **`4,55 / 5,00`** | **SELECCIONADA:** Equilibra comprensión natural, determinismo financiero y autonomía ante demoras del ERP Kronos. |

**Justificación explícita de exclusión del acoplamiento obligatorio a ERP Kronos productivo (`R-15`):** Durante el Sprint 2 se confirmó que el servidor remoto del ERP Kronos 2.0 permanecía en desarrollo paralelo fuera del control del proyecto. Exigir sincronización en línea obligatoria contra un endpoint aún no desplegado habría bloqueado la validación operativa en los Sprints 2 y 3. Por ello se excluyó dicha dependencia rígida, manteniendo el adaptador `src/kronos.js` y el contrato `KRON2-152` implementados para conexión futura (`DT-01`) mientras el Dashboard Web asume la operación autónoma.

### 5.6. Alcances, Compatibilidad y Exclusiones Actualizadas (`v3.3.2-final`)

- **Alcance Incluido y Desplegado:** Backend Node.js/Express `24/7` en Render SSL; Webhook Meta Cloud API `v21.0` (`+56 9 7235 2751`) con firma `HMAC-SHA256` y deduplicación persistente `wamid`; diálogo libre multi-turno e interactivo (`Reply Buttons` / `List Messages` para `7` líneas incluido *Arriendo*) con historial en PostgreSQL (`RLS`); arnés anti-alucinación conectado al adaptador Kronos; cotizador determinista de **34 tarifas preventivas (`D01–E02`)** con IVA `19%` y regla **Opción A (`null`)**; generador nativo `%PDF-1.4`; Dashboard Web corporativo autenticado por `Bearer TRIAGE_API_TOKEN` con bandeja simplificada de `4` filtros (`Pendientes`, `Agendados`, `Resueltos`, `Todos`), alta manual **`+ Nuevo Ticket`** con sucursal por folio, calendario semanal unificado Benjamín L–V (`1h–5h`, *Online* vs *Presencial*, reprogramación **Drag & Drop** `FOR UPDATE 409`) y panel colapsable **Auditoría QA (ISO 25010)**. *(Nota post-entrega `13-12-2026`: añadido calendario L–D y asignación técnica en `a475bfa`)*.
- **Capacidades Parciales Declaradas con Transparencia:** (1) Conexión remota en vivo al servidor ERP Kronos 2.0 (`src/kronos.js` implementa el cliente HTTP y contrato `KRON2-152`, operando con respaldo local verificado mientras el tercero habilita el endpoint productivo: deuda `DT-01`); (2) Imágenes enviadas por WhatsApp (el webhook captura `type = 'image'`, registra `tiene_fotos = true` y responde guiando al cliente por texto sin ejecutar visión OCR computacional sobre placas).
- **Exclusiones Explícitas:** Emisión tributaria de boletas/facturas electrónicas ante el SII, pasarelas de pago online dentro del chat, transcripción automática de notas de voz/audio y envío programado de recordatorios `24 h` vía HSM cron (`DT-04`).

---

## 6. Estudio de Factibilidades — Cuatro Pilares Integrales (`C6`)

### 6.1. Factibilidad Técnica

El proyecto es técnicamente viable sobre infraestructura madura, documentando explícitamente límites de capa gratuita, condiciones de prueba y contingencias activas en la Tabla 7.

*Tabla 7: Factibilidad técnica detallada — límites, concurrencia y planes de contingencia por componente.*

| Componente / Plataforma | Rol en Arquitectura | Límite Técnico Declarado | Concurrencia y Validación Ejecutada | Plan de Contingencia Activo |
| --- | --- | --- | --- | --- |
| **Node.js `>= 18` + Express `^4.22.2`** | Orquestación Webhook y API REST | Hilo único E/S no bloqueante; dependencia `qs` en línea `4.x` (`2` hallazgos moderados mitigados). | **`500/500 OK` (`294,6 req/s`, `p95 = 169,06 ms`)** bajo `N=50` usuarios concurrentes simulados (`load-test-report.json`). | Manejador global sin caída (`HTTP 200` a Meta) y registro en `logs/error.log`. |
| **Render Web Service (`512 MB` RAM)** | Hosting PaaS HTTPS/SSL | Plan Free entra en suspensión tras `~15 min` sin tráfico (*cold start*) y posee `512 MB` RAM tope. | Ensamblador PDF nativo `%PDF-1.4` consume `< 60 KB` en `< 5 ms` evitando `> 300 MB` RAM de Chromium. | Verificación `/healthz` previa o paso a plan Starter (`USD 7/mes`) en operación continua. |
| **Meta Cloud API `v21.0`** | Mensajería WhatsApp oficial | Ventana gratuita de atención `24 h` iniciada por usuario; tope de `3` *Reply Buttons*. | Token permanente (*System User*, `R-07`); conmutación a *List Messages* hasta `10` opciones (`R-09`). | Fallback automático a texto plano si falla formato interactivo. |
| **Google Gemini 2.5 Flash (LangChain + Zod)** | Comprensión semántica JSON | Cuota API externa y variabilidad de latencia (`~2–3 s` por inferencia). | `20/20` solicitudes simultáneas resueltas sin mezcla de sesión en `test/sprint3.test.js`; timeout estricto `12 s`. | Degradación empática manteniendo `HTTP 200` y sanitización posterior con `src/arneses.js`. |
| **Supabase PostgreSQL 15 (`AWS us-east-2`)** | Persistencia transaccional ACID | Plan gratuito se pausa tras **7 días sin tráfico**; límites de conexiones simultáneas de pool. | `5` tablas operativas con Pooler SSL (`6543`), bloqueo `FOR UPDATE` e índice `uq_reuniones_slot_activo`. | Migraciones SQL reproducibles (`supabase/migrations/`) + alerta previa `R-08`. |
| **ERP Kronos 2.0** | Sistema interno de catálogo y tickets | Retraso de despliegue del servidor productivo del tercero (`R-15` / `DT-01`). | Adaptador HTTP `src/kronos.js` cubierto al **`88,88%`** (`5 s` timeout) + contrato cursor `KRON2-152`. | **Plan `R-15`:** operación comercial autónoma en `/dashboard` con respaldo local de catálogo. |

### 6.2. Factibilidad Económica (Costos Consolidados, Escalabilidad y Supuestos Paramétricos)

Las Tablas 8 y 9 consolidan **inversión inicial imputada, capacitación, hardening/QA, cumplimiento legal, operación cloud, soporte mensual y escalamiento**, identificando fuente, fecha y responsable de cada partida, y **separando explícitamente los beneficios técnicos medidos respecto de parámetros hipotéticos que deben validarse antes de proyectar retorno financiero real**.

*Tabla 8: Estructura consolidada de costos de inversión, capacitación, calidad, operación, soporte y escalamiento.*

| Concepto | Categoría | Cantidad / Unidad | Precio Unitario | Costo Total Estimado | Fuente / Referencia | Fecha | Periodicidad | Responsable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ingeniería, análisis, código (`S1–S3`) y documentación (`120 h` totales incl. `17h 15m` worklogs código S3) | Inversión inicial *(aporte académico)* | `120 h` ref. | `$12.000 CLP/h` *(ref. junior)* | **`$1.440.000 CLP`** *(sin desembolso directo PYME)* | Jira `AAI`, Sprints `1–3` & Git | Ago–Dic 2026 | Única (Proyecto) | Desarrollador (C. González) |
| Capacitación y transferencia a contraparte (`uso Dashboard, Agenda y /reset`) | Inversión / Adopción | `4 h` sesiones | `$12.000 CLP/h` *(valorizado)* | **`$48.000 CLP`** *(incluido en proyecto)* | Sesiones revisión con Benjamín Yáñez | Nov–Dic 2026 | Única (Traspaso) | Desarrollador / InterChile |
| Aseguramiento QA, concurrencia y hardening seguridad (`npm audit fix`, `RLS`) | Calidad y Seguridad | `12 h` ref. *(incl. en `120 h`)* | Valorizado interno | Incluido en aporte de proyecto *(infra `USD 0`)* | `REPORTE_SEGURIDAD_Y_EFICIENCIA.md` | Nov–Dic 2026 | Única + Continua | Desarrollador |
| Despliegue Backend PaaS (Render Web Service `512 MB`) | Operación Cloud | `1` instancia | `USD 0` (Free) / `USD 7` (Starter 24/7) | **`USD 0 – 7/mes`** (`$0–$6.800 CLP`) | Render Pricing (`render.yaml`) | Dic 2026 | Mensual | InterChile / Ops |
| Base de Datos PostgreSQL (Supabase `AWS us-east-2`) | Operación Cloud | `1` proyecto | `USD 0` (Free) / `USD 25` (Pro) | **`USD 0 – 25/mes`** *(Pro al escalar)* | Supabase Pricing | Dic 2026 | Mensual | InterChile / Ops |
| Inferencia LLM (`Gemini 2.5 Flash`) | Operación Cloud *(variable)* | Supuesto `~300` conv/mes | Pago por token API | **`USD 1 – 10/mes`** *(sujeto a tráfico real)* | Google AI Gemini Pricing | Dic 2026 | Mensual | InterChile |
| WhatsApp Cloud API `v21.0` | Operación Cloud | Ventana `24 h` cliente | `USD 0` (`free_customer_service`) | **`USD 0/mes`** *(salvo plantillas HSM `DT-04`)* | Meta Business Pricing | Dic 2026 | Mensual | InterChile |
| Soporte técnico, actualización tarifario `D01–E02` y monitoreo `/healthz` | Soporte y Mantención | `2 h/mes` estimadas | `$15.000 CLP/h` *(ref.)* | **`$30.000 CLP/mes`** *(post-traspaso)* | Levantamiento InterChile | Dic 2026 | Mensual | Encargado / Soporte |
| Adecuación legal ARCO (`DT-03`), upgrade `Express 5` e integración remota Kronos (`DT-01`) | Escalamiento / Cumplimiento | `16–24 h` estimadas | Por definir con contraparte | **Por cotizar** *(pendiente validación InterChile)* | Matriz `DT-01`, `DT-03` y Tabla 10 | Post-Proyecto | Única (Fase 2) | InterChile / TI Kronos |

**Costo operativo mensual recurrente estimado:** En fase piloto gratuita cuesta **`USD 1–10/mes`** (consumo API Gemini); en **operación continua recomendada (`Render Starter + Gemini`, sin pausa por inactividad)** se estima entre **`USD 8 y USD 17/mes` en infraestructura** (escalando a **`USD 33–42/mes`** al contratar Supabase Pro para tráfico intensivo sin auto-pausa) más **`$30.000 CLP/mes`** imputados a soporte y mantención de catálogo.

*Tabla 9: Separación de beneficios técnicos verificados frente a parámetros hipotéticos por validar con InterChile.*

| Tipo de Beneficio | Indicador / Fórmula | Resultado Declarado | Naturaleza y Condición de Validez |
| --- | --- | --- | --- |
| **Beneficio Técnico Medido en Prueba Controlada** | Latencia viva bot (`~2,67 s`), exactitud aritmética (`D01–E02` + IVA `19%`), `0` colisiones `409` (`N=20` y `18/18` agenda) y ensamblado PDF (`< 5 ms`, `p95 = 122,67 ms` carga `N=50`). | **Verificado en ambiente de prueba y piloto controlado (`v3.3.2-final`)**. | **Medido técnicamente**, limitado a muestra y condiciones de prueba (`C10`). |
| **Capacidad Operativa Liberada (Parámetro Hipotético Ilustrativo)** | $\text{Capacidad} = \frac{300 \text{ solicitudes/mes} \times 8 \text{ min ahorrados}}{60} \times \$8.000\text{ CLP/h}$ *(supuesto ilustrativo sujeto a confirmar volumen mensual real y minutos efectivos ahorrados por caso)*. | **`40 h/mes` teóricas = `$320.000 CLP/mes` de capacidad comercial potencialmente reasignable**. | **Parámetro hipotético NO auditado en operación real:** Se requiere medir `300 solicitudes/mes` y el ahorro real de `8 min/caso` con InterChile durante una ventana piloto acordada antes de declarar ROI financiero o reducción de costos. |

### 6.3. Factibilidad Operacional

La solución presenta baja fricción de adopción operacional en **InterChile Clima SpA**:
1. **Continuidad con procesos existentes:** Los clientes utilizan su WhatsApp habitual (`+56 9 7235 2751`) sin instalar software adicional, mientras Benjamín Yáñez opera desde cualquier navegador web en `/dashboard` con estética alineada a `interchileclima.cl`.
2. **Protocolo de derivación humana y excepciones (`HU-06`):** Cuando el cliente solicita ejecutivo, adjunta fotos complejas o acumula `3` turnos ambiguos, el bot transiciona el caso a `estado = 'derivado'`, entrega correo y teléfono corporativos (`Benjamin@interchileclima.cl` / `+56 9 9440 2632`) y silencia futuras respuestas automáticas de IA.
3. **Capacitación y soporte:** Se ejecutó transferencia práctica (`~4 h` con el gerente comercial) sobre filtros, descarga `PDF`, pestaña `Agenda Benjamín` y ciclo `ingresada -> confirmada -> completada`, manteniendo manual técnico de credenciales (`docs/TOKEN_RENOVACION.md`) y comando `/reset`.

### 6.4. Factibilidad Legal y Normativa

La Tabla 10 evalúa las disposiciones normativas aplicables identificando obligación, control implementado, evidencia en repositorio y brecha declarada antes de operación comercial masiva.

*Tabla 10: Matriz de factibilidad legal y normativa (disposición, obligación, control, evidencia y brecha).*

| Disposición / Marco Aplicable | Obligación Principal | Control Técnico Implementado | Evidencia Verificable en Repo | Alcance / Brecha Declarada |
| --- | --- | --- | --- | --- |
| **Ley N° 19.628** (Vida Privada) y reforma **Ley N° 21.719** (Datos Personales, Chile) | Tratar datos de contacto (nombre, teléfono, comuna, dirección) solo para finalidad informada, resguardando confidencialidad y minimización. | Recolección acotada a triage; exclusión de `.env` y `logs/` en Git; cifrado TLS; **Row-Level Security (`RLS`)** habilitado en `conversaciones_bot` y `webhook_mensajes_procesados`; TTL `15 min` de dedupe `wamid` y `/reset`; anonimización de capturas (`C14`). | `src/db.js` (`ENABLE ROW LEVEL SECURITY`) · `.gitignore` · `supabase/migrations/` | **Parcial / Prototipo:** Falta publicar política de privacidad formal de InterChile y procedimiento administrativo de borrado ARCO sobre registros históricos (`DT-03`). |
| **Ley N° 19.496** (Derechos del Consumidor, Chile) | Entregar información veraz de precios totales con impuestos incluidos y evitar ofertas engañosas. | Desglose explícito de **Neto + IVA (19%) = Total CLP** en WhatsApp, Dashboard y `%PDF-1.4`; aviso *"Estimación referencial del bot · no es presupuesto oficial"*; **Opción A (`null`)** prohibiendo montos inventados en proyectos. | `src/cotizador.js` · `src/pdfGenerator.js` · `real_ficha_ticket_6.pdf` | **Controlado en alcance referencial:** Se declara que la ficha es orientativa y requiere visita/presupuesto formal de Benjamín Yáñez. |
| **Términos WhatsApp Business Platform (Meta) y Google Gemini API** | Evitar *spam*, autenticar webhooks y no enviar credenciales privadas al LLM. | Responde solo mensajes entrantes del cliente dentro de ventana `24 h` (`free_customer_service`); `HMAC-SHA256` obligatorio; Zod solo procesa texto conversacional sin secretos. | `src/server.js` (`timingSafeEqual`) · `src/brain.js` | **Controlado para mensajería entrante:** Eventuales recordatorios salientes `24 h` (`DT-04`) requerirán plantillas HSM aprobadas por Meta. |
| **Seguridad de Acceso y Licencias Open Source** | Evitar exposición de endpoints privados y respetar licencias OSS. | Autenticación aislada `Bearer TRIAGE_API_TOKEN` (`401/503`); `0` vulnerabilidades críticas/altas en `npm audit`; licencia `MIT`. | `docs/calidad/npm-audit-hito3.json` · `LICENSE` | **`0` críticas/altas:** Quedan `2` moderadas transitivas en `qs/express 4.x` (`DT-03`), mitigadas por validación escalar. |

### 6.5. Factibilidad Social e Institucional (`C6`)

En coherencia con el cuarto eje institucional y social de la pauta UNAB, se evaluó el impacto humano de la solución sobre usuarios finales, personal interno, privacidad y accesibilidad:
1. **Impacto en clientes y usuarios externos:** Beneficia a hogares y clientes B2B (clínicas médicas y comercios locales) al entregar respuesta estructurada e inmediata en horario nocturno o fines de semana (`CA-01`), evitando incertidumbre ante emergencias térmicas y transparentando desde el inicio cuándo un valor es referencial o requiere evaluación presencial (`Opción A`).
2. **Impacto en el personal de InterChile Clima SpA (sin desplazamiento laboral):** La herramienta actúa como **asistente de admisión y ordenamiento**, sin sustituir el juicio del gerente comercial ni la labor en terreno de los técnicos climatizadores. Reduce la fricción de transcribir chats incompletos y ordena la agenda de visitas, manteniendo en Benjamín Yáñez la confirmación de citas y aprobación final de cotizaciones.
3. **Privacidad y resguardo de antecedentes:** Además de TLS y `RLS` en PostgreSQL, se implementó anonimización de números telefónicos y direcciones domiciliarias en capturas documentales (`Anexos A-7` y `A-8`), resguardando el acceso administrativo al panel mediante `TRIAGE_API_TOKEN` privado y dejando declarada la necesidad de formalizar el procedimiento ARCO antes de operación masiva (`DT-03`).
4. **Accesibilidad e inclusividad del canal:** Al operar sobre WhatsApp —aplicación de uso transversal en Chile (`> 90%`)— con diálogo en lenguaje natural tolerante a errores tipográficos y sin requerir descarga de aplicaciones ni navegación por menús numéricos complejos (`1/2`), facilita el acceso a usuarios no expertos e incluye salida inmediata hacia atención humana (`HU-06`). **Brecha declarada:** no transcribe mensajes de voz ni ejecuta OCR automático sobre fotografías (`DT-04`), por lo cual guía al cliente mediante preguntas de texto simples cuando adjunta multimedia.

### 6.6. Conclusión Integrada de Viabilidad (`C6`)

Se concluye que el PMV desarrollado es **técnica, operacional y socialmente viable en su alcance actual**, mientras su **viabilidad económica y productiva de largo plazo queda condicionada explícitamente a**: **(1)** la habilitación e integración efectiva con el servidor productivo del **ERP Kronos 2.0 (`DT-01`)** bajo supervisión de TI de InterChile; **(2)** la validación empírica en operación sostenida del volumen real de solicitudes mensuales (`~300/mes`), consumo efectivo de tokens Gemini y contratación de planes continuos (`Render Starter` / `Supabase Pro`); y **(3)** la formalización de la política de privacidad y procedimiento de borrado **ARCO conforme a la Ley N° 21.719 (`DT-03`)**.

---

## 7. Metodología de Desarrollo, Control y Materiales (`C7`)

### 7.1. Adaptación de Scrum Unipersonal, Roles y Eventos

Se ejecutó **Scrum adaptado a un desarrollador unipersonal con contraparte empresarial real**, manteniendo una **cadencia fija de iteraciones técnicas de 2 semanas por Sprint** en Jira Software (`Proyecto AAI`). *(Nota metodológica: el calendario entre el Sprint 1 y el Sprint 2 contempló una pausa por receso académico de Fiestas Patrias y re-enfoque documental hacia el 22 de octubre, conservando las 2 semanas de ejecución de desarrollo activo por iteración).*

- **Roles definidos:** **Carlos González Salgado** (*Developer / QA Automation / Scrum Execution*); **Benjamín Yáñez Lasalvia** (*Stakeholder Empresarial Real / Validador Comercial en InterChile*); **Prof. Sarita González Catalán** (*Product Owner Metodológica y Revisión de Hitos*); **Prof. Matías Vargas Marín** (*Guía Técnico / Arquitectura*).
- **Eventos por Sprint:** *Sprint Planning* (objetivo cuantitativo, descomposición en HUs con criterios BDD *Dado/Cuando/Entonces* y subtareas en horas), *Seguimiento Continuo* (actualización de estados en Jira con worklog real y evidencia adjunta por subtarea), *Sprint Review* (demo funcional en vivo ante docentes y/o Benjamín con acta escrita de hallazgos) y *Retrospectiva* (análisis causal de proceso con acciones verificables en la siguiente iteración, como la dinámica *Barco a Vela* al cierre del Sprint 2).

### 7.2. Ingeniería, Git Flow y Separación de Ambientes

El código y los artefactos se administran bajo **Git Flow estricto** en GitHub (`https://github.com/Afkllife2/bot-triage-interchile`), integrando ramas por Historia de Usuario (`feat/AAI-*`), revisiones mediante Pull Request (incluyendo **PR `#5`** del colaborador `Benjafyl` para el contrato paginado `KRON2-152`) hacia `develop` y liberaciones etiquetadas hacia `main`. La **Figura 10** (Sección 11.3, Plan de Gestión de la Configuración) ilustra la topología de ramas y la separación estricta entre los tres ambientes de ejecución: **Desarrollo Local**, **QA Automatizado (`Jest` + carga HTTP)** y **Producción Cloud (`Render + Supabase`)**.

### 7.3. Product Backlog Consolidado del Proyecto (`Jira AAI` — `97 SP`)

La Tabla 11 presenta el consolidado completo del backlog activo del proyecto modificado (`97 Story Points` distribuidos en `3` Sprints), declarando con transparencia el estado final de cierre en Jira (`29 SP` comerciales visibles en el contenedor Sprint 3 + `AAI-94` en estado `Listo` aislada como **Auditoría QA** tras la retroalimentación de Review).

*Tabla 11: Product Backlog consolidado de Sprints 1, 2 y 3 en Jira Cloud (97 Story Points).*

| Key Jira | Código | Historia de Usuario / Tarea Técnica | Sprint | SP | Rama GitHub Asociada | Estado Final |
| --- | --- | --- | --- | :---: | --- | --- |
| `AAI-5` | `INT-HU-01` | Clasificación automática de motivo principal HVAC | S1 | 8 | `develop` / `v1.0.0-sprint1` | **Listo** |
| `AAI-23` | `INT-HU-03` | Priorización automática (`Alta`/`Normal`) en urgencias | S1 | 5 | `develop` / `v1.0.0-sprint1` | **Listo** |
| `AAI-8` / `33` | `INT-HU-04 / NEW` | Ficha en Supabase + Mensajería *Outbound* WhatsApp | S1 | 8 | `develop` / `v1.0.0-sprint1` | **Listo** |
| `AAI-58` | `INT-HT-ADM` | Vistas 4+1 iniciales, riesgos y matriz de trazabilidad | S1 | 3 | `develop` / `v1.0.0-sprint1` | **Listo** |
| `AAI-6` | `INT-HU-02` | Diagnóstico multi-turno LangChain + Zod + historial | S2 | 8 | `feat/HU-02-memoria-conversacional` | **Listo** |
| `AAI-26` | `INT-HU-06` | Derivación empática a Benjamín y silencio post-handoff | S2 | 5 | `feat/HU-06-y-HU-20-derivacion-botones` | **Listo** |
| `AAI-34` | `INT-HU-14` | Dashboard Web administrativo en tiempo real | S2 | 5 | `AAI-34-INT-HU-14-Dashboard-Web-...` | **Listo** |
| `AAI-55` | `INT-HU-18/21` | Catálogo Kronos y Arnés determinista anti-alucinación | S2 | 8 | `feat/HU-18-y-HU-21-arneses-kronos` | **Listo** |
| `AAI-70` | `INT-HU-20` | Botones y Listas interactivas Meta (7 líneas incl. *Arriendo*) | S2 | 5 | `feat/HU-06-y-HU-20-derivacion-botones` | **Listo** |
| `AAI-72` | `INT-TSK-02` | Render 24/7 SSL, System User Token (`AAI-57`) y `+56 9 7235 2751` | S2 | 8 | `feat/HU-16-y-TSK-02-...` | **Listo** |
| `AAI-25` | `INT-HU-05` | Cotizador CLP (34 ítems `D01–E02`, Opción A) y `%PDF-1.4` | S3 | 8 | `feat/AAI-25-HU-05-cotizacion-borrador-pdf` | **Listo** |
| `AAI-90` | `INT-HU-19` | Estados `409`, visitas técnicas, PDF y cursor `KRON2-152` | S3 | 8 | `feat/AAI-90-HU-19-agendamiento-estados-dashboard` | **Listo** |
| `AAI-94` | `INT-HU-22` | Métricas SLA `< 4s` y separación Negocio vs. Panel **Auditoría QA** | S3 *(QA)* | 5 | `feat/AAI-94-HU-22-metricas-calidad-sla` | **Listo** *(aislada QA)* |
| `AAI-102` | `INT-HU-23` | Agenda Benjamín L–V, *Online/Presencial*, widget y bloqueo `409` | S3 | 8 | `feat/AAI-102-HU-23-agendamiento-reuniones-calendario` | **Listo** |
| `AAI-98` | `INT-TSK-03` | Estrés `N=20`, carga `N=50`, diagrama E2E e informe pruebas | S3 | 5 | `feat/AAI-98-TSK-03-concurrencia-informe-pruebas` | **Listo** |

---

## 8. Propuesta de Solución y Contexto Sistémico

La Figura 2 formaliza mediante notación **BPMN 2.0** la transformación operacional desde el flujo manual fragmentado (*AS-IS*) hacia el proceso automatizado continuo `24/7` (*TO-BE*), destacando carriles de responsabilidad, derivación humana silenciosa e integración desacoplada con **Kronos 2.0** (`R-15`).

![Modelo Operacional BPMN 2.0 — Flujo AS-IS vs. Escenario TO-BE](diagramas_v32/diag_02_bpmn_as_is_to_be_v32.png)

*Figura 2. Modelado operacional BPMN 2.0 comparando el flujo manual AS-IS y el flujo automatizado TO-BE con derivación humana e integración desacoplada.*

Técnicamente, el sistema actúa como un **orquestador conversacional y capa transaccional de admisión** entre los clientes de WhatsApp (`+56 9 7235 2751`) y los procesos administrativos de InterChile Clima SpA (Dashboard Comercial, Agenda y futuro ERP Kronos 2.0). La Figura 3 delimita los límites del sistema, sus cinco actores externos y los protocolos de comunicación autenticada empleados en producción.

![Diagrama de Contexto del Sistema (Fronteras y Protocolos Externos)](diagramas_v32/diag_03_contexto_sistema_v32.png)

*Figura 3. Diagrama de Contexto del sistema Bot Triage InterChile Clima SpA, delimitando actores externos, firmas HMAC/Bearer y contingencia ERP Kronos.*

---

## 9. Arquitectura de Alto Nivel y Decisiones de Diseño (ADRs)

El sistema implementa una arquitectura de **Monolito Modular en Capas con Adaptadores Desacoplados** desplegada en Render Cloud. Para un proyecto con un desarrollador principal y un contenedor cloud económico (`512 MB` RAM), evitar microservicios distribuidos suprime latencia de red interna y complejidad operacional, mientras mantiene aislamiento estricto de responsabilidades por módulo para sustituir proveedores (p. ej., catálogo local por endpoint remoto de Kronos 2.0) sin alterar reglas de dominio.

Las decisiones arquitectónicas críticas quedaron documentadas mediante **Registros de Decisiones Arquitectónicas (ADRs)** en `docs/arquitectura/adr/`:

- **ADR-01 · Cálculo CLP y Arnés Determinista Fuera del LLM (`src/cotizador.js`, `src/arneses.js`):** El modelo `gemini-2.5-flash` únicamente clasifica intención, equipo y modalidad; toda validación de marcas y todo cálculo monetario (`D01–E02`, IVA 19%, Opción A `null`) corren en código puro auditable al `100%`.
- **ADR-02 · Persistencia Transaccional PostgreSQL con RLS (`src/db.js`, Supabase):** Elegido sobre NoSQL por integridad referencial `clientes -> casos_triage/reuniones`, paginación keyset `updated_at+id` con microsegundos (`KRON2-152`), concurrencia optimista `HTTP 409`, locks pesimistas `FOR UPDATE` e índice parcial `uq_reuniones_slot_activo`. Post-Sprint 3 se cerraron `conversaciones_bot` y `webhook_mensajes_procesados` en PostgreSQL con **Row-Level Security (`RLS`)** habilitado (cerrando `DT-02`).
- **ADR-03 · Generador Binario Nativo `%PDF-1.4` en Memoria (`src/pdfGenerator.js`):** Descartó Puppeteer/Chromium (`> 300 MB` RAM) construyendo en `< 5 ms` y `< 60 KB` el binario PDF corporativo validado con Benjamín Yáñez (`p95 = 122,67 ms` bajo `N=50` carga HTTP).
- **ADR-04 · Autenticación Aislada y Separación Negocio vs. QA (`src/server.js`, `public/dashboard.html`):** Protege `/api/*` con `TRIAGE_API_TOKEN` aislado (`crypto.timingSafeEqual`, `503` si reutiliza claves externas) y separa en `/dashboard` **4 KPIs de Negocio** de los indicadores técnicos en **`Auditoría QA (ISO/IEC 25010)`** (`#btn-toggle-qa`).

---

## 10. Diseño Arquitectónico Formal — Modelo 4+1 de Kruchten & OMG UML 2.5.1 (`C8`)

Siguiendo el marco arquitectónico **4+1 View Model** propuesto por **Kruchten (1995)** y la notación estándar **OMG Unified Modeling Language (UML) 2.5.1 (2017)**, se modelaron formalmente las cinco vistas complementarias del sistema mediante diagramas versionados (`docs/diagramas_v32/`), manteniendo correspondencia exacta 1:1 con el código desplegado.

### 10.1. Vista Lógica (Componentes y Modelo de Datos)

La Vista Lógica organiza el software en **10 componentes cohesivos** (`src/server.js`, `src/brain.js`, `src/whatsapp.js`, `src/arneses.js`, `src/kronos.js`, `src/cotizador.js`, `src/pdfGenerator.js`, `src/agenda.js`, `src/metricsStore.js`, `src/db.js` y la SPA `public/dashboard.html`) distribuidos en 4 capas funcionales, tal como detalla la Figura 4.

![Vista Lógica de Componentes UML 2.5.1 (Kruchten 4+1)](diagramas_v32/diag_05_componentes_4plus1_v32.png)

*Figura 4. Vista Lógica de Componentes UML 2.5.1 mostrando las cuatro capas implementadas, contratos de seguridad y porcentajes reales de cobertura unitaria.*

La estructura de datos relacional y de dominio (Figura 5) consolidada mediante migraciones SQL versionadas (`supabase/migrations/`) comprende **5 tablas operativas en PostgreSQL**: `public.clientes`, `public.casos_triage`, `public.reuniones`, `public.conversaciones_bot` (`RLS` activo) y `public.webhook_mensajes_procesados` (`RLS` activo).

![Vista Lógica de Datos — Modelo Entidad-Relación y Contratos Zod](diagramas_v32/diag_06_modelo_datos_er_v32.png)

*Figura 5. Modelo Entidad-Relación y contratos de dominio FichaTriage (Zod) / CotizacionBorrador implementados en PostgreSQL (Supabase).*

### 10.2. Vista de Procesos / Comportamiento e Interacción

Para evidenciar el comportamiento dinámico en tiempo de ejecución y las transiciones de estado exigidas en la arquitectura formal, la Figura 6 presenta el **Diagrama de Secuencia UML 2.5.1 extremo a extremo** (recepción con validación `HMAC-SHA256`, deduplicación `wamid`, clasificación Zod, arnés Kronos, cálculo o Opción A `null`, reserva `FOR UPDATE`, Dashboard y Auditoría QA con fragmentos `alt` negativos), mientras que la Figura 7 modela la **Máquina de Estados UML 2.5.1** tanto para las solicitudes (`casos_triage`) como para las reuniones comerciales con Benjamín (`reuniones`).

![Diagrama de Secuencia UML 2.5.1 — Vista de Procesos e Interacción](diagramas_v32/diag_07_secuencia_e2e_uml_v32.png)

*Figura 6. Diagrama de Secuencia UML 2.5.1 end-to-end integrando flujos WhatsApp Inbound, bifurcaciones de seguridad/error (401/403, dedupe, 409) y gestión comercial web.*

![Diagramas de Máquina de Estados UML 2.5.1 — Solicitudes y Reuniones](diagramas_v32/diag_08_maquina_estados_uml_v32.png)

*Figura 7. Diagramas de Máquina de Estados UML 2.5.1 para public.casos_triage y public.reuniones con guardas transaccionales anti-topones.*

### 10.3. Vista Física y Vista de Despliegue

La Figura 8 describe la topología física en producción 24/7 (`v3.3.2-final`), donde **Render Web Service** aloja el runtime Node.js + Express + SPA estática conectado vía TLS hacia **Meta Cloud API v21.0**, **Google Cloud Gemini 2.5 Flash**, **Supabase Managed PostgreSQL** (región `AWS us-east-2` con Pooler SSL puerto `6543` y `RLS`) y el enlace desacoplado hacia **ERP Kronos 2.0** (`Contingencia R-15`). Esto representa la maduración desde el Sprint 1, donde las pruebas iniciales dependían de túneles locales temporales `cloudflared`.

![Vista Física y de Despliegue Cloud — Producción 24/7](diagramas_v32/diag_09_despliegue_cloud_v32.png)

*Figura 8. Diagrama de Despliegue UML 2.5.1 de producción 24/7 en Render, Supabase (AWS us-east-2), Meta Cloud API y Google Cloud AI.*

### 10.4. Vista de Escenarios y Casos de Uso (`+1`)

La Figura 9 formaliza los **10 Casos de Uso (`UC-01` a `UC-10`)** con relaciones `<<include>>` (p. ej. validación de catálogo en triage y emisión PDF en cotización) y `<<extend>>` (derivación silenciosa a ejecutivo humano), trazando los cuatro actores hacia las HUs del proyecto:
- **Escenario E-1 (Triage y Tarifa Catalogada `D01`):** Cliente solicita mantención *Split muro Daikin* en Providencia -> Gemini extrae estructura -> Arnés valida marca -> `cotizador.js` calcula Neto `$60.000 + IVA $11.400 = $71.400 CLP` -> Persiste en Postgres -> Responde WhatsApp (`~2,67 s`) y habilita Ficha `%PDF-1.4`.
- **Escenario E-2 (Alucinación Interceptada / Opción A):** Marca inventada o *Proyecto Comercial* -> Arnés convierte a `[dato por confirmar]` (`logs/alucinaciones.log`) -> Cotizador retorna `null` -> Se emite *Ficha Técnica de Levantamiento* sin monto cerrado.
- **Escenario E-3 (Handoff Silencioso `HU-06`):** Cliente pide ejecutivo -> `estado = 'derivado'`, `requiere_humano = true` -> Entrega datos de Benjamín y silencia IA en turnos posteriores.
- **Escenario E-4 (Concurrencia `409` en Agenda/Visitas):** Dos clientes intentan tomar el mismo bloque de Benjamín -> `SELECT ... FOR UPDATE` + `uq_reuniones_slot_activo` (`SQLSTATE 23505`) bloquean la segunda escritura con `HTTP 409 HORARIO_OCUPADO` y sugieren 3 horarios próximos.

![Diagrama de Casos de Uso UML 2.5.1 (Actores, Inclusiones y Extensiones)](diagramas_v32/diag_04_casos_uso_uml_v32.png)

*Figura 9. Diagrama de Casos de Uso UML 2.5.1 (UC-01 a UC-10) cubriendo RF-01 a RF-07 e integrando el calendario AAI-102 y panel ISO 25010.*

### 10.5. Vista de Desarrollo

El código fuente sigue estructura modular limpia: `src/` (lógica desacoplada), `test/` (9 suites Jest + Supertest), `supabase/migrations/` (7 archivos SQL incrementales de esquema `20260824` a `20261212`), `public/` (activos del Dashboard corporativo), `logs/` (auditoría de errores y alucinaciones excluidos de Git) y `docs/` (artefactos de trazabilidad, reportes JSON de carga/auditoría y actas).

---

## 11. Planes de Gestión del Proyecto — Cinco Planes Completos (`C9`)

### 11.1. Plan de Planificación

El ciclo se estructuró en tres Sprints de ejecución activa en **Jira Software (`Proyecto AAI`)** acumulando `97 SP` (`24 + 39 + 34 SP`), seguidos de una ventana de estabilización comercial y UX pre-defensa (`25 nov – 12 dic 2026`). En el Sprint 3 se definieron `16` subtareas técnicas (`AAI-86` a `AAI-105`) vinculadas directamente a criterios BDD con `48,0 h` estimadas iniciales y **`17h 15m` efectivas registradas en worklog**, estableciendo un *Sprint Goal* cuantitativo de cuatro indicadores verificables (`SLA < 4,0 s`, `100% arnés`, `N=20 > 99%`, `100% PDF`).

### 11.2. Plan de Pruebas y Aseguramiento de Calidad (`ISO/IEC 25010`)

Se estableció una estrategia de **4 niveles** ejecutada antes de cada merge relevante hacia `develop` y `main`, distinguiendo explícitamente **Verificación** (cobertura de lógica unitaria en Jest) de **Validación y Calidad** (integración HTTP, concurrencia y aceptación con contraparte):
1. **Unitarias aisladas:** Validación determinista de `arneses.js`, `cotizador.js`, `pdfGenerator.js`, `agenda.js`, `metricsStore.js` y normalizadores `db.js` con umbral objetivo **`>= 70%` líneas** (resultado alcanzado: **`90,38%`** global).
2. **Integración (`Supertest`):** Contratos Express (`HMAC-SHA256`, `Bearer TRIAGE_API_TOKEN`, `400/401/403/404/409/500/503`, HTML del Dashboard) simulando bordes externos con registro expreso de limitaciones.
3. **Carga HTTP y Estrés (`load-test-hito3.js` + `sprint3.test.js`):** Ráfaga concurrente `N=20` usuarios WhatsApp y `N=50` usuarios HTTP concurrentes × `10` rondas (`500` requests + `20` sondas de intrusión).
4. **Aceptación Real en Vivo (UAT):** Verificación extremo a extremo sobre `https://bot-triage-interchile.onrender.com` + WhatsApp `+56 9 7235 2751` junto a Benjamín Yáñez y docentes.

### 11.3. Plan de Gestión de la Configuración y Control de Cambios

Todo código y documentación vive bajo **Git Flow** (`main`, `develop`, ramas `feat/AAI-*`), protegido mediante `.gitignore` sobre secretos (`.env`, `logs/`, `scripts/` locales), tags semánticos (`v1.0.0-sprint1` .. `v3.3.2-final`) y un flujo formal de **5 etapas de control de cambios**: (1) Hallazgo en Review / Benjamín -> (2) Evaluación técnica/ADR -> (3) Formalización en Jira con criterios BDD -> (4) Rama dedicada + Jest `100% PASS` -> (5) Evidencia adjunta + cierre en acta. La **Figura 10** formaliza el flujo de ramas y el aislamiento estricto entre ambientes de ejecución.

![Flujo de Gestión de Configuración (Git Flow) y Separación de Ambientes](diagramas_v32/diag_10_gitflow_ambientes_v32.png)

*Figura 10. Estrategia Git Flow por Historia de Usuario (feat/AAI-*) y aislamiento de ambientes de Desarrollo, QA Automatizado y Producción 24/7.*

### 11.4. Plan de Monitoreo y Control

Combina control de proyecto (subtareas Jira con tiempo estimado vs. real, commits enlazados y evidencias adjuntas) y observabilidad operativa en producción mediante el endpoint `GET /healthz`, `GET /api/metricas` (latencia media, cumplimiento SLA `< 4,0 s`, tasa de arnés y PDFs) y bitácoras aisladas `logs/alucinaciones.log` y `logs/error.log` sin exposición de credenciales.

### 11.5. Plan de Gestión de Riesgos y Tratamiento Explícito de `R-15` (`R-01` a `R-19`)

La matriz viva (Tabla 12) evolucionó a lo largo de los tres Sprints controlando **19 riesgos** (escala $P \times I \in [1, 9]$), explicitando **disparador, responsable, fecha de cierre/control, evidencia y riesgo residual** (`C9`). Destaca la gestión activa del riesgo crítico **`R-15` (Atraso del ERP Kronos 2.0 fuera de los plazos académicos)**, cuyo tratamiento incluyó: (a) **Mitigación arquitectónica** mediante contrato REST desacoplado (`KRON2-152` Bearer + paginación por cursor `updated_at+id` con microsegundos y adaptador `src/kronos.js`), y (b) **Contingencia operativa autónoma ejecutada**, construyendo dentro del propio Dashboard (`/dashboard`) el flujo completo de estados `409`, agendamiento de visitas, descarga `%PDF-1.4` y calendario comercial de Benjamín (`AAI-90`, `AAI-102`).

*Tabla 12: Matriz consolidada de gestión de riesgos (R-01 a R-19), disparador, responsable, evidencia y riesgo residual.*

| ID | Riesgo | Disparador / Condición | $P \times I$ | Estrategia de Mitigación / Contingencia Ejecutada | Responsable y Fecha | Evidencia y Riesgo Residual (`v3.3.2-final`) |
| --- | --- | --- | :---: | --- | --- | --- |
| **R-01** | Bloqueo anti-spam Meta | Envío saliente fuera de ventana `24 h` sin plantilla HSM | 6 (Medio) | Respuesta exclusiva a mensajes entrantes dentro de ventana `24 h` (`free_customer_service`). | Carlos G. (`S1–S3`) | `src/whatsapp.js` (`0` bloqueos) · **Residual Bajo** (`DT-04` si se agregan recordatorios HSM) |
| **R-02 / R-16** | Alucinación IA de marcas, repuestos o precios CLP | Entidad o monto retornado por LLM no existe en catálogo ni matriz tarifaria | 6–9 (Alto) | Esquema `Zod` + arnés `src/arneses.js` (`[dato por confirmar]`) + `src/cotizador.js` puro (`null` Opción A). | Carlos G. (`S2–S3`) | `test/arneses.test.js` (`15/15`), `test/sprint3.test.js` · **Residual Controlado** *(sujeto a catálogo productivo)* |
| **R-03** | Fallo transitorio PostgreSQL | Caída o timeout del Pooler SSL al ejecutar consulta | 3 (Bajo) | Transacciones `BEGIN/COMMIT/ROLLBACK` y registro seguro en `logs/error.log` devolviendo `HTTP 200` a Meta. | Carlos G. (`S2`) | `src/db.js`, `test/integracion.test.js` · **Residual Bajo** *(latencia temporal en reconexión)* |
| **R-04** | Rechazo a bot / frustración cliente | Solicitud explícita de humano o `3` turnos ambiguos | 4 (Medio) | Diálogo libre natural y derivación silenciosa `HU-06` con datos de Benjamín. | Carlos G. (`S2–S3`) | `Evidencia_Produccion_Numero_Oficial_Derivacion.png` · **Residual Bajo** *(supervisión manual pendiente)* |
| **R-05** | Cambios de alcance del cliente | Solicitud de nueva línea o campo en Review (`Arriendo`, `D01–E02`) | 6 (Medio) | Control formal de cambios (`CC-01..03`) y actualización incremental en backlog `AAI`. | Benjamín / Carlos (`Oct–Dic`) | `Acta_Sprint_Review_Sprint_2.md`, `CHANGELOG.md` · **Residual Medio** *(evolución post-entrega)* |
| **R-06** | Error de esquema IA -> SQL | Valor enum vacío (`''`) o campo incompatible rechazado por Gemini/PG | 4 (Medio) | Validación Zod + normalización defensiva (corrigió defecto `D-01` enum vacío `c7167be`). | Carlos G. (`24-11`) | Commit `c7167be` · **Residual Bajo** *(cubierto por pruebas contrato)* |
| **R-07 / R-11** | Token Meta `24 h` y túneles `cloudflared` | Expiración diaria `OAuthException 190` o caída de URL local `ngrok` | 9 (Crítico) | *System User Token* permanente (`docs/TOKEN_RENOVACION.md`) + hosting estable Render SSL. | Carlos G. (`19-10` S2) | `AAI-72/AAI-57`, Render 24/7 · **Residual Bajo** *(renovar token si expira política Meta)* |
| **R-08** | Pausa automática Supabase Free por `7` días inactivo | Ventana `> 7` días sin tráfico hacia DB gratuita (`incidente 08-12`) | 9 (Crítico) | Restaurado en `2 min` pre-defensa; protocolo de chequeo `/healthz` previo y plan Supabase Pro en escalamiento. | Carlos G. (`08-12`) | `CHANGELOG.md` (`v3.2.0`) · **Residual Medio** *(en Free Tier; nulo si migra a Supabase Pro)* |
| **R-09** | Tope de `3` botones en Meta ante `7` líneas | Superar `3` botones al agregar `Arriendo` en `AAI-70` | 6 (Medio) | Conmutación automática a *List Messages* (`src/whatsapp.js`) con fallback de texto. | Carlos G. (`19-10` S2) | Commit `f964cf3`, `test/integracion.test.js` · **Residual Nulo** |
| **R-10** | Pérdida de historial multi-turno en RAM (`DT-02`) | Reinicio o suspensión del contenedor Render borra `Map` en memoria | 4 (Medio) | Migración post-S3 a `public.conversaciones_bot` y `webhook_mensajes_procesados` con `RLS`. | Carlos G. (`30-11` / `12-12`) | `test/memoria-persistente.test.js` (`DT-02` cerrada) · **Residual Bajo** *(requiere BD activa)* |
| **R-12** | Catálogo remoto Kronos aún en espera (`DT-01`) | Variable `KRONOS_API_BASE_URL` ausente o servicio remoto caído (`> 5 s`) | 4 (Medio) | Adaptador `src/kronos.js` (`5 s` timeout) con bandera `catalogo_verificado: false` y respaldo local. | Carlos / TI Kronos (`S2–S3`) | `src/kronos.js` (`88,88%` cob.) · **Residual Medio (`DT-01` abierta)** |
| **R-13** | Exposición de credenciales / secretos | Filtración de tokens en `.env`, repo público o reutilización de credenciales | 6 (Medio) | `.env` en `.gitignore`, `TRIAGE_API_TOKEN` aislado (`503` si colisiona), `0` secretos en HTML, `npm audit fix`. | Carlos G. (`25-11`) | `npm-audit-hito3.json` (`0` crít/altas) · **Residual Bajo (`2` moderadas `qs` -> `DT-03`)** |
| **R-14** | Latencia alta (`> 4 s`) de LLM | Tiempo inferencia modelo anterior `8–50 s` amenazando SLA/timeout Meta | 6 (Medio) | Elección de `gemini-2.5-flash` (`~2,67 s` prom. vivo) + `conTimeout(12000)` + alertas SLA en `metricsStore`. | Carlos G. (`19-10` / `23-11`) | `src/metricsStore.js` (`100%` cob.) · **Residual Bajo-Medio** *(depende de SLA proveedor Google)* |
| **R-15** | **Atraso externo del ERP Kronos 2.0** | ERP externo sin API productiva disponible al cierre S2–S3 | **9 (Crítico)** | Contrato `KRON2-152` desacoplado + **operación comercial autónoma** en Dashboard y Agenda Benjamín. | Carlos / B. Yáñez (`22-10`–`24-11`) | `v3.1.0-sprint3-cierre`, `public/dashboard.html` · **Residual Medio (`DT-01` integración final)** |
| **R-17** | Colapso RAM (`512 MB`) al generar PDF | Instancia Chromium/Puppeteer excede memoria del contenedor Render Free | 6 (Medio) | Ensamblador binario `%PDF-1.4` en memoria (`< 5 ms`, `p95=122,67 ms`) descartando Chromium. | Carlos G. (`12-11` S3) | `src/pdfGenerator.js` (`98,01%` cob.) · **Residual Nulo** |
| **R-18 / R-19** | Condiciones de carrera (`PATCH`) y topones citas | Solicitudes simultáneas al mismo folio o bloque horario de Benjamín | 4–6 (Medio) | Optimista `expected_updated_at` (`409`), `SELECT FOR UPDATE` (1–5h + DnD + `DELETE` auditado) e índice `uq_reuniones_slot_activo`. | Carlos G. (`22-11` / `12-12`) | `test/db-contrato.test.js`, `test/hu23-reuniones-agenda.test.js` · **Residual Bajo** *(validado en pruebas; monitorear en producción)* |

---

## 12. Métodos, Materiales, Cronograma y Mitigación Técnica

### 12.1. Cronograma y Hoja de Ruta Real (`97 SP`)

La Figura 11 ilustra la evolución incremental desde agosto de 2026, separando las iteraciones activas del tablero Jira (`S1`, `S2` con receso intermedio y `S3`) respecto de la ventana de estabilización comercial pre-defensa (`25 nov – 12 dic 2026`). *(Nota de lectura: los planes por iteración presentados a continuación describen la estrategia ejecutada por sprint; los resultados medidos por corte de versión se desglosan explícitamente en el Capítulo II y III).*

![Hoja de Ruta Incremental — 3 Sprints Homogéneos y Estabilización Final](diagramas_v32/diag_11_roadmap_sprints_v32.png)

*Figura 11. Hoja de Ruta del proyecto mostrando los 3 Sprints de ejecución en Jira (97 SP) y la etapa de estabilización comercial post-review.*

### 12.2. Síntesis de Herramientas y Mitigación del Riesgo Técnico Principal

- **Stack Justificado:** Node.js `>= 18` + Express `^4.22.2` (E/S asíncrona), `@langchain/google-genai` `gemini-2.5-flash` + `Zod ^4.6.7`, `pg ^8.11.5` hacia PostgreSQL 15 en Supabase (`AWS us-east-2` con `RLS`), ensamblador nativo `%PDF-1.4`, WhatsApp Business Cloud API `v21.0`, Render Web Service SSL, Jest `^29.7.0` + Supertest `^7.0.0`, GitHub (`Git Flow`) y Jira Cloud (`AAI`).
- **Mitigación comparada del riesgo cognitivo (Alucinación IA):** Frente a alternativas descartadas (*solo Prompt Engineering*, no auditable; o *bloqueo rígido* ante marcas no catalogadas, que frustra emergencias), se implementó el patrón **Arnés Determinista + Cotizador Puro** (`src/arneses.js` + `src/cotizador.js`), alcanzando **`15/15` casos del banco definidos sanitizados a `[dato por confirmar]`** y retorno obligatorio `null` en proyectos sin tarifa fija (**quedando pendiente validar catálogo productivo real de Kronos 2.0 y nuevos casos**).

---

# CAPÍTULO II · EJECUCIÓN ITERATIVA POR SPRINTS CON CORTES TEMPORALES Y EVIDENCIA

De acuerdo con la estructura metodológica evaluada, los tres Sprints se desarrollan con formato homogéneo de seis artefactos auditables (*Planificación, Diseño y ejecución, Pruebas y DoD, Review y liberación, Retrospectiva y cambio, Cierre*), manteniendo **separación estricta entre el cierre contractual de cada iteración, las mediciones por tag histórico y la ventana posterior de estabilización pre-defensa (`25 nov – 12 dic 2026`, `v3.3.2-final`)**.

---

## 13.1. Iteración 1 — Sprint 1: MVP Intake Conversacional, Firma HMAC y Persistencia Base (`24 SP`)

### 1) Planificación (`Sprint 1`)
- **Periodo y Cadencia:** `24 de agosto al 06 de septiembre de 2026` (**2 semanas**).
- **Meta SMART del Sprint 1:** *Al **`08-09-2026`** demostrar el flujo de admisión extremo a extremo por WhatsApp en ambiente local expuesto por túnel seguro (`cloudflared`), con recepción autenticada (`HMAC-SHA256`), persistencia relacional en Supabase y confirmación automática al usuario; aprobar el **`100%` de Criterios de Aceptación (CA)** comprometidos y registrar aceptación y versión etiquetada.* (**Nota:** en esta iteración no se atribuye ni mide aún disponibilidad `24/7` en la nube).
- **Descomposición, Cambio de Alcance y Criterios (`S1.1`):** Se comprometieron inicialmente **`16 SP`** (`AAI-5 [INT-HU-01]` `8 SP`, `AAI-23 [INT-HU-03]` `5 SP`, `AAI-58 [INT-HT-ADM]` `3 SP`), incorporando por control de cambios en ejecución la historia de persistencia y mensajería saliente **`AAI-8 + AAI-33 [HU-NEW]` (`+8 SP` agregados)** para totalizar **`24 SP`** (`Tabla 11`). Cada HU contó con criterios BDD (*Dado / Cuando / Entonces*) positivos y negativos (`docs/RUBRICA_SPRINT_1_EVIDENCIA.md`). *(Los Story Points miden tamaño/complejidad relativa, no horas ni calidad).*

### 2) Diseño, Seguimiento y Ejecución (`Sprint 1`)
- **Secuencia de Recepción y Vistas 4+1 (`docs/DISENO_4_MAS_1.md`):** Flujo secuencial `Meta Cloud API -> Webhook /webhooks/meta -> Verificación HMAC-SHA256 -> Brain Gemini JSON -> Supabase PostgreSQL -> Outbound WhatsApp` y esquema base `supabase/migrations/20260824000000_initial_schema.sql` (`clientes` + `casos_triage`).
- **Trazabilidad de Estados y Cambio Autorizado (`S1.2`):** Se mantuvieron transiciones incrementales en Jira (`Por hacer -> En curso -> Listo` documentadas en `docs/BITACORA_DESARROLLO.md`); la incorporación de `AAI-33 / HU-NEW` se formalizó tras verificar en pruebas preliminares (`04-09-2026`) que emitir solo `HTTP 200` sin respuesta saliente por Graph API convertía al sistema en una caja negra sin retroalimentación al usuario (`Observación 1` de `docs/ACTA_REVIEW_SPRINT_1.md`).

### 3) Pruebas Desagregadas, Defectos y *DoD* (`Sprint 1`)

Se aplicó la *DoD* de `5` condiciones (`código local/túnel operativo, CA BDD cubiertos, validación manual en vivo, push a develop y tarjeta Jira Listo`). Para corregir la agregación excesiva señalada en `S1.3`, la Tabla 13 desagrega individualmente cada CA evaluado en Sprint 1 (distinguiendo lo probado manualmente con cURL/WhatsApp el `04–08 sep` respecto de su automatización posterior en Sprint 2), junto con los **defectos reales detectados (`D-S1-01`, `D-S1-02`) y su repetición hasta aprobación**.

*Tabla 13: Matriz desagregada de pruebas por CA, defectos reales y DoD — Sprint 1 (corte 08–09 sep 2026).*

| HU / Ticket | CA Desagregado | Tipo / Método Real en S1 | Caso y Dato de Verificación | Defecto Detectado y Repetición (*Retest*) | Resultado y DoD |
| --- | --- | --- | --- | --- | --- |
| **`AAI-5` (`HU-01`)** | **CA-1a:** Verificación `GET /webhooks/meta` (`hub.verify_token`) | Prueba manual HTTP/Meta (`30-08`) · luego `CI-01/02` (`S2`) | `hub.mode=subscribe` correcto vs token inválido (`403`) | `D-S1-01` (`30-08`): túnel `ngrok` inestable cortaba URL; migrado a `cloudflared` y re-verificado `200 OK` | **PASS** · Cumple DoD (`08-09`) |
| **`AAI-5` (`HU-01`)** | **CA-1b:** Rechazo criptográfico `POST` sin firma o `HMAC` inválida | Verificación `x-hub-signature-256` en `src/server.js` (`v1.0`) · automatizada en S2 (`CI-03/04`) | Payload sin header o firma adulterada (`401/403`) | En S1 se inspeccionó rechazo y firma válida vía túnel `cloudflared`; automatización `Supertest` formalizada en `CI-03/04` (`S2`) | **PASS** · Cumple DoD (`08-09`) |
| **`AAI-5` (`HU-01`)** | **CA-2:** Clasificación JSON de motivo HVAC en español | Caja negra WhatsApp (`04 y 08-09`) | *"Cassette botando agua"* y *"mantención preventiva"* | Sin defecto en `gemini-2.5-flash`; validado JSON estricto | **PASS** · Cumple DoD (`08-09`) |
| **`AAI-23` (`HU-03`)** | **CA-1:** Asignación de prioridad `'Alta'` ante urgencias comerciales | Caja negra WhatsApp (`08-09` · `ACTA_REVIEW_SPRINT_1.md`) | *"local comercial con equipo botando agua"* (`'Alta'`) vs domicilio (`'Normal'`) | Ejecución directa sin desvío funcional (`< 5 s` percibidos) | **PASS** · Cumple DoD (`08-09`) |
| **`AAI-8` (`HU-04`)** | **CA-1:** Prevención de cliente duplicado por teléfono (`SELECT` previo) | Verificación SQL Supabase (`src/db.js` `v1.0.0-sprint1`) | 2 envíos del mismo teléfono -> `1` fila `clientes` + `2` casos vinculados por FK `cliente_id` | Validación directa en tablas Postgres tras ejecución en vivo | **PASS** · Cumple DoD (`08-09`) |
| **`AAI-33` (`HU-NEW`)** | **CA-1 / CA-2:** Inserción `casos_triage` y envío *Outbound* WhatsApp | End-to-End WhatsApp real (`04 y 08-09`) | Respuesta empática enviada vía `src/whatsapp.js` Graph API | `D-S1-02` (`04-09`): `OAuthException 190` (token `24 h`), `GraphMethodException 100` (typo ID `0069`) y `400 Bad Request` en plantilla; corregidos e iterado retest E2E (`< 5 s` PASS) | **PASS** · Cumple DoD (`08-09`) |
| **`AAI-58` (`HT-ADM`)** | **CA-1:** Vistas `4+1`, riesgos v1 y matriz trazabilidad | Revisión documental Hito 1 (`08-09`) | `DISENO_4_MAS_1.md`, `MATRIZ_RIESGOS_V1.md`, `TRAZABILIDAD_PRUEBAS.md` | Entregables validados sin bloqueantes | **PASS** · Cumple DoD (`08-09`) |

### 4) Review y Liberación (`Sprint 1` — Distinción Demostración vs. Release `S1.4`)
- **Demostración en Vivo (`08 de septiembre de 2026`):** Carlos González Salgado, **Prof. Sarita González Catalán** y **Prof. Madrid** (`docs/ACTA_REVIEW_SPRINT_1.md`). El incremento end-to-end operó en **máquina local expuesta mediante túnel temporal `cloudflared`** y fue **ACEPTADO** en sus `6` historias (`HU-01`, `HU-03`, `HU-04`, `HU-07`, `HU-08`, `HU-NEW`).
- **Etiqueta Git Posterior (`09 de septiembre de 2026`):** Al día siguiente de la aprobación se formalizó la versión estable **`v1.0.0-sprint1`** (`commit 9203557 / f09599f`, `https://github.com/Afkllife2/bot-triage-interchile/releases/tag/v1.0.0-sprint1`), marcando claramente la frontera entre la **demo en túnel temporal del `08-09`** y la **futura operación `24/7` delegada al Sprint 2**.

### 5) Retrospectiva, Matriz de Continuidad de Riesgos y Cierre (`Sprint 1` `S1.5`)
- **Meta Alcanzada:** **Sí (`24 / 24 SP Done` en alcance revisado: `16 SP` base + `8 SP` `HU-NEW`)**, sujeto a ambiente local/túnel sin disponibilidad `24/7`.
- **Matriz de Continuidad hacia Sprint 2:** La Tabla 14 traza los dos riesgos críticos abiertos en Sprint 1 hasta su cierre medido en Sprint 2.

*Tabla 14: Matriz de continuidad de riesgos e impedimentos transferidos desde Sprint 1 a Sprint 2.*

| ID Riesgo | Causa / Hallazgo en Sprint 1 | Acción Ejecutada en Sprint 2 | Fecha y Evidencia de Cierre | Riesgo Residual |
| --- | --- | --- | --- | --- |
| **`R-11`** *(Túnel local)* | Túneles efímeros (`ngrok` -> `cloudflared`) inadecuados para operación `24/7`. | Despliegue en **Render Web Service SSL (`AAI-72`)** con endpoint `/healthz`. | `19-10-2026` (`934ba8f`, `Acta_Sprint_Review_Sprint_2.md`) | **Bajo** *(plan Free tiene auto-suspensión `15 min` -> `R-08`/Starter)* |
| **`R-07`** *(Token 24 h)* | Expiración `OAuthException 190` cada `24 h` interrumpía Graph API (`04-09`). | Configuración de **System User Token permanente (`AAI-57`)** y guía operativa. | `19-10-2026` (`fc2067d`, `docs/TOKEN_RENOVACION.md`) | **Bajo** *(sujeto a rotación por política Meta)* |

---

## 13.2. Iteración 2 — Sprint 2: Diálogo Multi-Turno, Arneses Kronos, Dashboard y Nube 24/7 (`39 SP`)

### 1) Planificación y Capacidad (`Sprint 2`)
- **Periodo y Capacidad Real vs. Receso (`S2.1–S2.2`):** Ventana calendaria del `24 de septiembre al 22 de octubre de 2026`, compuesta por **dos semanas netas de desarrollo activo** (`24 sep – 02 oct` y `12 – 22 oct`), descontando el receso académico intermedio y cierre de validación en Review (`18 y 22 oct`), alcanzando `63 SP` acumulados.
- **Meta SMART del Sprint 2:** *Al **`22-10-2026`** desplegar en Render el flujo multi-turno (`10` turnos / `60 min` expiración) con `7` líneas de servicio, derivación silenciosa, y Dashboard Web operativo; aprobar el `100%` de CA de las `6` HUs comprometidas, verificar silencio posterior a derivación y sanitizar el **`100%` del banco de entidades no catalogadas definido para S2 (`17` unitarias + `24` casos `CP-S2` + `15` `CI`)** contra catálogo local de respaldo (sin exigir aún ERP Kronos productivo en vivo). Registrar versión y aceptación.*

### 2) Diseño, Control de Alcance y Ejecución (`Sprint 2`)
- **Control Formal de Cambio (`34 -> 39 SP` · `CC-02`):** Partiendo de **`34 SP`** iniciales, tras la demostración y validación en vivo con **Benjamín Yáñez Lasalvia el `18-10-2026`** (`docs/ACTA_REVIEW_SPRINT_2.md`), se aprobó incorporar la 7.ª línea comercial (**Arriendo de equipos**) en el esquema Zod y en el menú interactivo Meta (`AAI-70`, `+5 SP`, `commit f964cf3`), elevando el cierre comprometido a **`39 / 39 SP` (`100%`)**.
- **Arquitectura Modular v2 (`docs/ARQUITECTURA_V2.md`):** Comprensión multi-turno en `src/brain.js` (`LangChain + Gemini 2.5 Flash`, timeout `12 s`), derivación con silencio (`src/server.js`, `clientesDerivados` / `requiere_humano = true`), arnés determinista inmutable contra catálogo local (`src/arneses.js` + `src/kronos.js`, `[dato por confirmar]` en `logs/alucinaciones.log`), *List Messages* Meta ante tope de `3` botones (`src/whatsapp.js`) y Dashboard Web en tiempo real (`AAI-34`).

### 3) Pruebas con Casos Negativos y *DoD* (`Sprint 2`)

Se ejecutaron **`24` pruebas funcionales (`CP-S2-01..24` en `docs/PLAN_DE_PRUEBAS_SPRINT2.md`)**, **`17` pruebas unitarias de arnés/reglas** y **`15` pruebas de integración `Supertest` (`CI-01..15`)** totalizando **`34/34` Jest PASS (`8,18 s`, `0` *open handles*)** al `19-10-2026`. Como declara explícitamente el propio plan S2, la suite automatizada valida rutas Express, `arneses.js` y `kronos.js` **simulando bordes Meta/Gemini/Supabase**, mientras el catálogo utilizado es **respaldo local controlado de Kronos** (separado de ERP productivo real). La Tabla 15 conserva los datos individuales, casos negativos y evidencias de cada HU.

*Tabla 15: Matriz de pruebas individuales con casos positivos/negativos y DoD — Sprint 2 (corte 18–22 oct 2026).*

| HU / Ticket | CA | Diagrama | Caso de Prueba, Datos y Resultado Negativo | Resultado y Versión | DoD | Review |
| --- | --- | --- | --- | --- | :---: | --- |
| **`AAI-6` (`HU-02`)** Memoria | `CA-1..4` | `Diagrama_Flujo_HU02` | `CP-S2-01..04, 23, 24`: *"soy Carlos, Reñaca" -> "split samsung no enfría"* conserva datos (`IDs 48–51`). **Negativo (`CA-2`):** `3` mensajes vagos consecutivos disparan derivación sin bucle; expiración tras `60 min` (`obtenerContexto`). | **PASS** (`Anexo A-4`, `19-10`) | Cumple | Aprobado `18/22-10` |
| **`AAI-55` (`HU-18/21`)** Arnés | `CA-1..4` | `Diagrama_Flujo_HU18_21` | `CP-S2-05..08`, `CI-11..12`: válido `Split Samsung` pasa intacto. **Negativo:** marca falsa `CoolBreeze Pro X9000`, modelo `Samsung SuperFrio X99` y repuesto `NanoCore Z47` -> `[dato por confirmar]` sin mutar objeto base (respaldo catálogo local, sin ERP en vivo). | **PASS** (`17/17` unit., `19-10`) | Cumple | Aprobado `18/22-10` |
| **`AAI-26` (`HU-06`)** Handoff | `CA-1..4` | `Diagrama_Flujo_HU06` | `CP-S2-09..12`, `CI-09`: *"quiero hablar con una persona"* -> `estado='derivado'`, entrega contacto de Benjamín. **Negativo (`CA-3`):** turno siguiente no invoca a Gemini (silencio IA verificado). | **PASS** (`Anexo A-4b`, `19-10`) | Cumple | Aprobado `18/22-10` |
| **`AAI-70` (`HU-20`)** Menús | `CA-1..3` | `Diagrama_Flujo_HU20` | `CP-S2-17..19`, `CI-06..08`: conmuta `7` opciones a *List Message* (`Arriendo`). **Negativo/Fallback (`CA-3`):** cliente ignora menú y envía texto plano -> fluye sin error. | **PASS** (`f964cf3`, `19-10`) | Cumple | Aprobado `18/22-10` |
| **`AAI-34` / `AAI-72`** Dash + Infra | `CA-1..4` | Fig. 4 / Fig. 8 | `CP-S2-13..16, 20..22`, `CI-13..15`: `47+` tickets reales en Render (`+56 9 7235 2751`). **Negativo (`HU-16`):** timeout Gemini (`8–12 s`) o error simulado Supabase (`CI-14` -> `500` controlado en API, rollback + `200 OK` a Meta). | **PASS** (`34/34` Jest, `af54cbe` `20-10`) | Cumple | Aprobado `22-10` |

### 4) Review y Liberación (`Sprint 2` — Identificación Exacta de Versión `S2.4`)
- **Dos Sesiones Documentadas:** Revisión comercial en vivo el **`18-10-2026`** junto a Benjamín Yáñez (`docs/ACTA_REVIEW_SPRINT_2.md`, aprobación de flujo + pedido de *Arriendo* y contacto directo) y cierre formal metodológico el **`22-10-2026`** con Prof. Sarita González y Prof. Matías Vargas (`docs/Acta_Sprint_Review_Sprint_2.md`, exigencia de `jest --coverage` y plan explícito **`R-15`**).
- **Trazabilidad Exacta de Versión en GitHub:** El cierre técnico consolidado de las ramas S2 (`19-10-2026`) quedó respaldado bajo la etiqueta **`backup/pre-ramas-6cd4a78`** (`commit 6cd4a78` seguido de `f964cf3`/`f7b70f9`), mientras que el despliegue en Render evaluado y aceptado el **`22-10-2026`** incorporó además los ajustes de precalificación Opción A, `12 s` timeout y comando `/reset` hasta el commit **`af54cbe` (`20-10-2026`)**. *Nota transparente (`S2.4`): aunque el acta nominal citó `v2.0.0-sprint2`, en el repositorio Git el tag formal conservado para ese hito corresponde al snapshot `backup/pre-ramas-6cd4a78` (`19-10`) + commit `af54cbe` (`20-10`) sin etiqueta separada el `22-10`.*

### 5) Retrospectiva y Trazabilidad de Compromisos hacia Sprint 3 (`Sprint 2` `S2.5`)
- **Dinámica Barco a Vela (Hohmann, 2006 · `Anexo A-3`, `RETROSPECTIVA_SPRINT_2.md`):** Compromisos `CM-01` (`1 rama feat/AAI-* por HU + worklogs y PNG en sub-tareas AAI-86..105`), `CM-02` (`npx jest --coverage` + `INFORME_DE_PRUEBAS_SPRINT_3.md` en `AAI-98`), `CM-03` (Dashboard + Agenda `409` en `AAI-90`/`AAI-102` frente al **riesgo residual externo `R-15` / `DT-01` de Kronos 2.0**) y `CM-04` (riesgos vivos + bibliografía APA). Todos fueron verificados al inicio/cierre del Sprint 3.

---

## 13.3. Iteración 3 — Sprint 3 (`09–24 Nov`) y Estabilización Pre-Defensa (`25 Nov – 12 Dic`, `v3.3.2-final`)

### 1) Planificación y Metas Unificadas (`Sprint 3` `S3.1`)
- **Periodo del Sprint Contractual:** **`09 al 24 de noviembre de 2026`** (`34 SP` en Jira: `29 SP` comerciales en contenedor S3 + `5 SP` `AAI-94` aislada en `Listo` como **Auditoría QA** tras Review). **Ventana separada de estabilización comercial pre-defensa:** **`25 de noviembre al 12 de diciembre de 2026`** (`v3.2.0-defensa` -> `v3.3.2-final`).
- **Meta SMART Contractual al `24-11-2026`:** *Liberar cotizador de tabla tarifaria CLP + IVA (`19%`) y agenda sin doble reserva, validar **`100%` exactitud aritmética**, descarga de PDF **`< 3,0 s`** en muestra definida, **`>= 99%`** de éxito bajo concurrencia **`N = 20`**, latencia media bot WhatsApp **`< 4,0 s`** y cobertura **`>= 70%`** de líneas en `Jest`. Registrar resultados por versión y aceptación; medir nuevamente en diciembre tras estabilización sin sustituir el corte original de noviembre.*
- **Unificación Previa y Ambiente (`S3.1`):** Las metas declaradas en `AGENTS.md`, `DOCUMENTO_SPRINT_PLANNING_SPRINT_3.md` y la Sección `5.3` se consolidan sobre `Tabla 4` y `Tabla 5` (denominador `N=20` HTTP/webhook para ráfaga de estrés, muestra curada `N=5` para fichas vivas, simulación controlada de bordes externos en `Jest`/`load-test` y producción Render para smoke en vivo).

### 2) Diseño, Separación Temporal de Cortes y Control de Horas (`S3.2`)

Para cumplir estrictamente la separación cronológica exigida en `S3.2`:
- **Alcance Efectivamente Entregado al Corte Contractual (`24-11-2026` — `v3.1.0-sprint3-cierre` + `1212829`):**
  1. `AAI-25 [INT-HU-05]` (`8 SP`): Cotizador determinista base (`src/cotizador.js`), excepción `null` en proyectos complejos y ensamblador binario nativo `%PDF-1.4` (`src/pdfGenerator.js`).
  2. `AAI-90 [INT-HU-19]` + **`KRON2-152`** (`8 SP`): Estados operativos (`en_proceso`, `derivado`, `agendado`, `resuelto`), fechas de visita, auth aislada `Bearer TRIAGE_API_TOKEN`, concurrencia optimista `expected_updated_at` (`409`), paginación keyset `updated_at+id` (`PR #5 f911dcb` de `Benjafyl`) y prevención de choque horario en visitas (`1212829`).
  3. `AAI-94 [INT-HU-22]` (`5 SP` QA): `src/metricsStore.js` + `GET /api/metricas` y separación visual en portada de **4 KPIs Comerciales** vs botón colapsable **`Auditoría QA (ISO 25010)`** (`9ea54db`, **`ADR-04`**).
  4. `AAI-102 [INT-HU-23]` (`8 SP`): `public.reuniones` con `uq_reuniones_slot_activo`, `SELECT FOR UPDATE` (`HTTP 409 HORARIO_OCUPADO` + `3` sugerencias cercanas), ciclo `ingresada -> confirmada -> completada` y reglas L–V `09:00–12:00 / 14:00–18:00` (`1212829`).
  5. `AAI-98 [INT-TSK-03]` (`5 SP`): Estrés `N=20`, diagramas UML y reporte separado `docs/INFORME_DE_PRUEBAS_SPRINT_3.md`.
- **Evolución en Ventana de Estabilización Pre-Defensa (`25 Nov – 12 Dic 2026` -> `v3.3.2-final`):**
  - Seguridad y carga (`25 nov`, `fdcb7ff`): Remediación `npm audit fix` a `0` críticas/`0` altas + benchmark `N=50` `load-test-hito3.js`.
  - Expansión tarifaria y cierre `DT-02` (`30 nov – 08 dic`, `6bfccbc`, `v3.2.0-defensa`): Carga oficial de **`34` códigos preventivos (`D01–E02`)**, política estricta **Opción A (`null`)** en proyectos/`Rooftop > 50 TR`, abandono de menús `1/2`, y migración a PostgreSQL con **`RLS`** de `conversaciones_bot` + `webhook_mensajes_procesados` (`DT-02` cerrada).
  - Refinamiento UX y trazabilidad (`12 dic`, `v3.3.0..v3.3.2-final`): Bandeja simplificada en **4 filtros (`Pendientes`, `Agendados`, `Resueltos`, `Todos`)** + **`+ Nuevo Ticket`**, sucursal independiente por folio en `casos_triage` (`8dcb4d3`), E.164 universal (`f7b7469`), unificación Agenda-Tickets multi-hora `1h–5h` (`20ccda3`, `ef1db56`), **Drag & Drop `FOR UPDATE 409`** (`dd39e6a`), y **`DELETE /api/reuniones/:id`** auditado (`4f4d79e`).
- **Actualización Post-Entrega en Defensa (`13 dic 2026`, `a475bfa`, separada de `v3.3.2-final`):** Tras validación en vivo con Benjamín Yáñez sobre emergencias de fin de semana (caso Mall Temuco domingo), se habilitó calendario Lunes–Domingo y selector de técnico asignado exclusivamente en tickets operativos (`mantención`, `falla`, `instalación`).
- **Explicación Transparente de Control Horario (`48,0 h` Estimadas vs. `17h 15m` Worklog Jira · `S3.2`):** Las `16` subtareas técnicas (`AAI-86` a `AAI-105`) acumularon `48,0 h` de estimación inicial y **`17h 15m` de *worklog* imputado formalmente en Jira** (`Anexo A-1`). La diferencia (`~30h 45m`) **no corresponde a omisión de trabajo ni a reducción oculta de alcance**, sino a tiempo real dedicado fuera del registro por subtarea en Jira a: (1) redacción documental y modelado UML/archivos de cierre, (2) depuración en vivo contra Render/Supabase/Meta, y (3) la ventana de estabilización UX con Benjamín (`25 nov – 12 dic`). No se inventan ni imputan worklogs retroactivos; se deja registrada esta brecha de registro horario como mejora de disciplina futura.

### 3) Pruebas por Versión, Entorno y *DoD* (`S3.3`)

Para no confundir resultados de noviembre con la versión final de diciembre ni equiparar simulaciones con tráfico real, la Tabla 16 distingue **corte/tag exacto, entorno/bordes simulados y métricas observadas**, mientras la Tabla 17 consolida la matriz `HU -> CA -> Prueba -> Corte -> DoD`.

*Tabla 16: Evolución verificada de pruebas automatizadas y carga por versión (cortes Noviembre, Diciembre y Post-Entrega).*

| Corte / Versión Git | Fecha | Suites / Tests Jest | Cobertura Global (`% Lines`) | Qué Cambió y Qué Entorno / Bordes Se Evaluaron | Evidencia Verificable |
| --- | :---: | :---: | :---: | --- | --- |
| **`v3.1.0-sprint3-cierre`** (`c4de8f2`) | `23-11-2026` *(cap. `24-11 01:58`)* | **`7/7` suites · `84/84` PASS** | **`91,20%`** (`90,11%` Stmts) | Cierre base S3 (`AAI-25/90/94/98/102`, `N=20` concurrencia WA). *Entorno:* Jest + Supertest ejecutando lógica real de Express/JS con mocks de Gemini, Meta y Pool PG. | `Evidencia_AAI_99_Concurrencia_N20_Jest.png` · Git show `v3.1.0` |
| **Post-Review S3 (`1212829` + `fdcb7ff`)** | `24–25-11-2026` | **`7/7` suites · `87/87` PASS** | **`91,58%`** | Incorpora estados `ingresada->confirmada->completada`, bloqueo `04:00 AM`, colisión visita `409`, `npm audit fix` (`0` crít/altas) y **carga HTTP `N=50`** (`500/500`, `p95=169,06 ms`, loopback con bordes simulados). | `REPORTE_SEGURIDAD_Y_EFICIENCIA.md` · `load-test-report.json` |
| **`v3.2.0-defensa`** (`120990d`) | `08-12-2026` | **`9/9` suites · `98/98` PASS** | **`90,61%`** | Añade `D01–E02` (`34` ítems), Opción A y persistencia `RLS` (`test/memoria-persistente.test.js`, `test/fortalecimiento.test.js`). Bordes externos simulados en Jest. | `real_jest_98_pass.png` · `CHANGELOG.md` |
| **`v3.3.2-final`** (`e3ee33b` — Versión base informe) | `12-12-2026` | **`9/9` suites · `109/109` PASS** (`7,678 s`) | **`90,38%`** (`100%` `metricsStore`, `98,01%` `pdfGenerator`, `97,59%` `arneses`, `95,85%` `agenda`) | Incluye `+ Nuevo Ticket`, sucursal por folio, multi-hora `1–5h`, DnD `409`, E.164 y `DELETE /api/reuniones/:id` auditado + smoke vivo Render/WA (`~2,67 s` prom., `Folio #6`). | `real_jest_109_pass.png` (`Anexo A-9b`) · `Anexos A-6..A-8` |
| **Post-Entrega (`a475bfa`)** *(Informativo)* | `13-12-2026` | `9/9` suites · `114/114` PASS | — *(revalidado en repo)* | Agenda L–D y selector técnico operativo (`5` unitarias nuevas tras feedback en vivo de Benjamín antes de defensa `14-12`). No se atribuye al Sprint 3. | Commit `a475bfa` (`main`/`develop`) |

*Tabla 17: Matriz de trazabilidad de pruebas, concurrencia, DoD y corte — Sprint 3 y consolidación v3.3.2-final.*

| HU / Ticket | CA | Diagrama | Caso de Prueba | Esperado vs. Obtenido | Resultado | DoD | Corte Aprobado |
| --- | --- | --- | --- | --- | :---: | :---: | --- |
| **`AAI-25` (`INT-HU-05`)** Cotizador & `%PDF-1.4` | `CA-1..4` | Fig. 4, Fig. 6 | `CP-HU05-01..09`, `CP-NEG-03` (`sprint3.test.js`) | *Esp.:* Tarifa CLP + `19%` IVA, `null` en Opción A / `[dato por confirmar]` y PDF `< 3s`. *Obt.:* `34` códigos exactos en Dic (`Folio #6 = $71.400`), ensamblado `< 5 ms`, carga PDF `p95=122,67 ms`. | **PASS** | Cumple (`Listo`) | `24-11` *(base)* · `12-12` *(D01–E02)* |
| **`AAI-90` (`INT-HU-19`)** Estados, Visitas & `KRON2-152` | `CA-1..4` | Fig. 6, Fig. 7 | `CP-HU19-01..06`, `POST /api/tickets`, `db-contrato` | *Esp.:* Auth `Bearer` (`401/503`), cursor keyset, `409` versión/visita, alta manual + sucursal por folio. *Obt.:* `14/14` `db-contrato` y `16/16` `integracion` PASS (`Anexo A-8`). | **PASS** | Cumple (`Listo`) | `24-11` *(estados)* · `12-12` *(UX/manual)* |
| **`AAI-94` (`INT-HU-22`)** Métricas SLA & QA | `CA-1..4` | Fig. 4, Fig. 6 | `CP-HU22-01..10` (`hu22-metricas-sla.test.js`) | *Esp.:* SLA `< 4s`, alerta `> 4000 ms` sin cortar chat, y separar `4` KPIs Negocio de `#btn-toggle-qa`. *Obt.:* `10/10 PASS` (`100%` cob. `metricsStore.js`, `Anexo A-8d`). | **PASS** | Cumple (`Listo` QA) | `24-11-2026` *(separado post-Review)* |
| **`AAI-102` (`INT-HU-23`)** Agenda Benjamín `409` | `CA-1..4` | Fig. 5, Fig. 6, Fig. 7 | `CP-HU23-01..18`, rango `1–5h`, DnD, `DELETE` | *Esp.:* Reglas hábiles L–V (rechazo `04:00 AM` `400`), `1–5h`, `FOR UPDATE` (`409` + 3 sugerencias) y bloqueo `DELETE` activas (`400`). *Obt.:* `18/18 PASS` (`95,85%` `agenda.js`). | **PASS** | Cumple (`Listo`) | `24-11` *(reglas)* · `12-12` *(multi-h/DnD)* |
| **`AAI-98` (`INT-TSK-03`)** Estrés `N=20`, Carga, Regresión | `CA-1..4` | Fig. 4..8 | `N=20` WA (`sprint3`), `N=50` carga HTTP + `9/9` | *Esp.:* `20/20` HTTP 200 sin cruce, `p95 <= 2s`, `0` crít/altas `npm audit`, cobertura `>= 70%`. *Obt.:* `20/20`, `p95=169,06 ms`, `84/84` (`23-11`) -> `109/109` (`12-12`). | **PASS** | Cumple (`Listo`) | `24-11` y `12-12-2026` |

### 4) Control de Aceptación por Versión (`24-11` vs. `12-12`) (`S3.4`)

La Tabla 18 formaliza el acta comparada por Historia de Usuario diferenciando qué estaba aceptado el **`24-11-2026`** y qué extensiones se validaron en la entrega pre-defensa del **`12-12-2026`**.

*Tabla 18: Acta de aceptación comparada y control de cambios por versión (24-11-2026 vs. 12-12-2026).*

| HU | Funcionalidad Aceptada al `24-11-2026` (`v3.1.0 / 1212829`) | Pendiente / Observación de Review (`24-11`) | Ajuste Aceptado al `12-12-2026` (`v3.3.2-final`) | Estado Final |
| --- | --- | --- | --- | :---: |
| **`AAI-25`** (`HU-05`) | Cotizador base CLP + IVA, excepción `null` y `%PDF-1.4` descargable. | Ampliar catálogo a todas las partidas preventivas oficiales y suprimir menú numérico. | Carga completa `34` códigos `D01–E02`, Opción A en proyectos/`Rooftop > 50 TR` y diseño PDF aprobado (`#6`). | **Aceptado** |
| **`AAI-90`** (`HU-19`) | Estados `409`, visitas con bloqueo, `BEARER` aislado, `KRON2-152` cursor. | Simplificar filtros operativos, admitir registro telefónico manual y dirección por folio. | Bandeja de `4` filtros + **`+ Nuevo Ticket`**, `sucursal_comuna`/`direccion` por ticket y sync `caso_id`. | **Aceptado** |
| **`AAI-94`** (`HU-22`) | Telemetría `metricsStore` y desacople visual KPIs Negocio vs **Panel QA** (`ADR-04`). | Confirmar que el panel técnico no confunda al gerente comercial en portada. | Validado en Render con `#btn-toggle-qa` colapsado por defecto (`Anexo A-8d`). | **Aceptado** |
| **`AAI-102`** (`HU-23`) | Agenda WhatsApp/Dashboard con estados `ingresada->confirmada->completada` y reglas hábiles. | Permitir bloques continuos `> 1h`, mover citas en grilla y limpiar citas canceladas/pasadas. | Bloques `1h–5h` con `rowspan`, **Drag & Drop `FOR UPDATE 409`** y `DELETE /api/reuniones/:id` auditado. | **Aceptado** |
| **`AAI-98`** (`TSK-03`) | Estrés `N=20`, diagrama E2E y `INFORME_DE_PRUEBAS_SPRINT_3.md` (`84/84 -> 87/87`). | Añadir carga HTTP `N=50`, remediación `npm audit` y persistencia Postgres `RLS` (`DT-02`). | `500/500 OK` carga, `0` crít/altas `npm audit`, cierre `DT-02` (`RLS`) y `109/109 PASS` (`90,38%`). | **Aceptado** |

### 5) Retrospectiva Final, Balance y Deuda Técnica (`S3.5`)
- **Cumplimiento de Compromisos S2:** Se ejecutaron `CM-01` a `CM-04` (ramas dedicadas `feat/AAI-*`, capturas por avance, cobertura `--coverage`, contingencia `R-15` e informe QA separado), quedando pendiente mejorar la imputación integral de *worklogs* documentales para cerrar la brecha frente a horas estimadas (`S3.2`).
- **Balance de Backlog (`S3.5`):** **`97 / 97 SP`** del PMV aceptados (`24` S1 + `39` S2 + `29` tablero S3 + `5` `AAI-94` QA). Las brechas no bloqueantes para el PMV quedan inventariadas formalmente al cierre de problemas abiertos en la `Tabla 21`.

---

# CAPÍTULO III · RESULTADOS, VALIDACIÓN INTEGRAL Y CIERRE

## 14. Estado Final del Producto Mínimo Viable (`C11`)

Al cierre de evaluación (`v3.3.2-final`, `12-12-2026`), el PMV opera desplegado en producción HTTPS/SSL bajo `https://bot-triage-interchile.onrender.com/dashboard` (`/healthz` -> `200 OK`) y el número oficial WhatsApp Business **`+56 9 7235 2751`** (`https://github.com/Afkllife2/bot-triage-interchile/releases/tag/v3.3.2-final`). Incorpora **10 módulos de aplicación** (`src/*.js` + `public/dashboard.html`) y **5 tablas en PostgreSQL** (`clientes`, `casos_triage`, `reuniones`, `conversaciones_bot [RLS]`, `webhook_mensajes_procesados [RLS]` vía `7` migraciones SQL). **Soporte e instalación:** reproducible vía `npm ci`, `.env.example`, migraciones SQL y guía `docs/TOKEN_RENOVACION.md`, bajo responsabilidad operativa post-traspaso de **InterChile Clima SpA (Benjamín Yáñez / soporte externo)**; la activación remota de **Kronos 2.0** queda condicionada a **`DT-01`**.

*Tabla 19: Matriz trazable de estado final del PMV por HU, funcionalidad, versión verificable y validación (`C11`).*

| HU / Bloque | Funcionalidad Entregada | Versión Verificable | Validación y Estado Real |
| --- | --- | :---: | --- |
| `AAI-5/8/23/33` (`HU-01..04, NEW`) | Webhook Meta `HMAC-SHA256`, triage inicial, cliente único sin duplicado y respuesta *Outbound*. | `v1.0.0-sprint1` (`09-09`) | **Completo en producción** (automatizado luego en `test/integracion.test.js`). |
| `AAI-6/26/70/72` (`HU-02/06/20`) | Diálogo multi-turno (`10` turnos/`60 min`), `7` líneas incl. *Arriendo*, handoff silencioso, Render SSL y cierre `DT-02` (`RLS`). | `6cd4a78 / af54cbe` (`S2`) + `v3.2.0` (`RLS`) | **Completo en producción** (`test/memoria-persistente.test.js` + `Anexo A-4`). |
| `AAI-55` (`HU-18/21`) | Arnés anti-alucinación (`src/arneses.js`) + adaptador HTTP `src/kronos.js` (`5 s` timeout). | `6cd4a78` (`S2`) + `v3.3.2` | **Parcial respecto a ERP externo (`DT-01`):** `15/15` en banco local; endpoint remoto Kronos pendiente de TI tercero. |
| `AAI-25` (`HU-05`) | Cotizador determinista (`34` ítems `D01–E02`, IVA `19%`, Opción A `null`) y `%PDF-1.4` nativo (`< 5 ms`). | `v3.1.0` -> `v3.3.2-final` | **Completo en alcance de prueba/piloto** (`real_ficha_ticket_6.pdf`, `Anexo A-7`). |
| `AAI-34/90/94/102` (`R-15`) | Dashboard corporativo (`4` filtros + `+ Nuevo Ticket`), sucursal por folio, Agenda L–V `1–5h` + DnD + `DELETE` y panel **Auditoría QA (`ISO 25010`)**. | `v3.1.0` (`23-11`) -> `v3.3.2-final` (`12-12`) | **Completo en Contingencia R-15** (`109/109 PASS`; nota post-entrega `a475bfa` L–D y técnicos añadida `13-12`). |
| Multimodales / Externos (`DT-03/04`) | Imágenes en WhatsApp (`tiene_fotos = true` sin OCR), audios, DTE SII, pasarela de pago y recordatorios HSM `24 h`. | Frontera MPV declarada | **Parcial (fotos) / Excluidos** desde `docs/requerimientos.md`. |

---

## 15. Validación Integral y Protocolo E2E Real + UAT con Contraparte (`C12`)

### 15.1. Separación de Pruebas Simuladas / Carga vs. Flujo E2E Real

Con estricto apego a `C12`, se distingue entre:
1. **Pruebas Automatizadas y Carga Sintética en Servidor Express (`Jest + Supertest` + `load-test-hito3.js`):** Verifican lógica interna, contratos HTTP (`400/401/403/404/409/500/503`), concurrencia optimista/pesimista y serialización `%PDF-1.4` (`N=20` ráfaga WA `20/20` en `sprint3.test.js`; `N=50` carga HTTP `500/500 OK`, `p95 = 169,06 ms`, `p95 PDF = 122,67 ms`, `20/20` bloqueos intrusión en `load-test-report.json`; `109/109 PASS`, `90,38%` líneas en `v3.3.2-final`), **declarando expresamente que los bordes externos Meta, Gemini y PostgreSQL remoto están simulados/mockeados en dichas corridas de carga/unitarias**.
2. **Protocolo E2E Real en Nube y Validación con Contraparte (`Render + Meta Cloud API + Supabase`):** Validado extremo a extremo junto a **Benjamín Yáñez Lasalvia** sobre el canal `+56 9 7235 2751` y `/dashboard` (`26-11` al `12-12-2026`, más validación adicional en vivo el `13-12-2026`). La Tabla 20 detalla los escenarios reales cubiertos, denominadores, evidencia y restricciones honestas.

*Tabla 20: Protocolo E2E real en producción y registro UAT con contraparte (denominadores, fechas, evidencias y restricciones).*

| Escenario E2E Real / UAT | Fecha | Muestra / Caso Concreto | Resultado Observado | Evidencia y Validación Contraparte | Restricción Declarada |
| --- | :---: | --- | --- | --- | --- |
| **1. Caso Normal Preventivo (`D01`) + PDF** | `30-11` / `12-12` | Folio `#6` (*Split muro Daikin · Providencia*) + Folio `#1` (*Split Daikin*) | `2/2` fichas elegibles completas; cálculo `$71.400` y `$53.550` CLP; descarga PDF viva `ficha-triage-6.pdf` (`54,5 KB`). | `Anexos A-6, A-7, A-8b/d` · Aprobado B. Yáñez | Muestra piloto (`N=2` elegibles); no representa volumen mensual masivo. |
| **2. Caso Urgente / Fuera de Catálogo (Arnés)** | `26-11-2026` | Folio `#4` (*Falla crítica, equipo apagado, marca desconocida*) | Prioridad `Urgente`, equipo sanitizado a `[dato por confirmar]` (`Por evaluar`), sin precio inventado. | `Anexo A-8a/b` (`Pendientes`) | Valida el caso en vivo y `15/15` banco `Jest`; no prueba todo universo productivo. |
| **3. Caso Proyecto / Opción A (`null`)** | `12-12-2026` | Folio `#7` (*Proyecto Chiller*) + Folio `#10` (*Split piso cielo Villa Alemana*) | Retorna `null` (sin monto cerrado); `#10` creado vía `+ Nuevo Ticket` con sucursal propia y visita `#R-7` (`2h`). | `Anexos A-8a/b/c` · Aprobado B. Yáñez | Alta manual y proyecto validados con casos curados. |
| **4. Handoff Silencioso y Flujos de Falla** | `18-10` / `08-12` | Derivación proyecto Mall Portal Temuco + incidente real `R-08` pausa Supabase Free | Bot entregó correo/teléfono de Benjamín y detuvo LLM; pausa Supabase restaurada en `2 min` vía protocolo `/healthz`. | `Anexo A-4b` · Acta Review S2 | Incidente `R-08` confirma necesidad de Supabase Pro al escalar (`DT-04`). |
| **5. Concurrencia Agenda y Colisiones** | `22-11` / `12-12` | `7` reuniones activas en grilla semanal + DnD + `DELETE` auditado | Cero dobles reservas en UI/BD durante UAT; intentos de solapamiento bloqueados con `HTTP 409`. | `Anexo A-8c` · `test/hu23-reuniones-agenda.test.js` | Cargas simultáneas `N=20` y `N=50` corrieron con bordes mockeados, no con `50` usuarios humanos en vivo. |

**Nota de transparencia UAT (`C12` · `Prioridad 3`):** En la operación piloto acotada (`N = 5` folios curados en PostgreSQL al `12-12-2026`), las fichas preventivas elegibles registran `2/2 (100%)` de completitud estructural; sin embargo, **queda pendiente acordar y medir formalmente con InterChile una ventana continua representativa de operación comercial real (p. ej., 30 días o `N >= 50` solicitudes productivas)** para obtener un SLA longitudinal en producción firmado al cierre piloto.

### 15.2. Inventario de Deuda Técnica y Riesgos Residuales (`Problemas Abiertos`)

Separando con precisión las funcionalidades aceptadas del PMV respecto de brechas abiertas para evolución posterior, la Tabla 21 consolida las cuatro deudas técnicas inventariadas (`DT-01` a `DT-04`) con su responsable, plazo y condición objetiva de cierre (`Prioridad 4`).

*Tabla 21: Inventario de deuda técnica y riesgos residuales (DT-01 a DT-04) — responsable, plazo y criterio de cierre.*

| ID Deuda | Alcance Pendiente (No Aceptado como Cerrado) | Responsable | Plazo Estimado | Criterio Objetivo de Cierre |
| --- | --- | --- | --- | --- |
| **`DT-01`** *(Crítica Fase 2)* | Conexión productiva remota bidireccional hacia servidor **ERP Kronos 2.0** (hoy opera con respaldo local verificado y adaptador `src/kronos.js`). | TI Kronos 2.0 + Soporte InterChile | Al habilitar servidor productivo Kronos | Configurar `KRONOS_API_BASE_URL` / token, obtener `catalogo_verificado: true` desde endpoint remoto real y pasar regresión E2E `100%`. |
| **`DT-02`** *(Cerrada)* | Persistencia distribuida de historial y dedupe `wamid` en Supabase con **`RLS`** (antes en RAM). | Carlos González | **Cerrada (`08-12-2026`)** | Verificada en `test/memoria-persistente.test.js` y `supabase/migrations/` (`conversaciones_bot`, `webhook_mensajes_procesados`). |
| **`DT-03`** | Upgrade mayor `express@4.22.2 -> 5.x` (`2` moderadas en `qs`), pipeline *staging* Meta real y procedimiento administrativo ARCO Ley N° 21.719. | Encargado TI / Legal InterChile | Previo a escalamiento comercial (`Q1 2027`) | `npm audit` en `0` hallazgos globales, staging automatizado y política ARCO publicada/operativa. |
| **`DT-04`** | Plantillas HSM recordatorio `24 h`, transcripción audio/OCR placas y migración a planes pagos sin pausa (`Render Starter` + `Supabase Pro`). | Soporte InterChile | Según volumen tráfico (`> 300 req/mes`) | Contratación planes continuos (`0` *cold start* / auto-pausa) y aprobación plantillas HSM en Meta. |

---

## 16. Cumplimiento Cuantitativo de Objetivos Específicos SMART (`C10`)

En cumplimiento estricto de los criterios **`C10`** y **`Prioridad 1–2`**, la Tabla 22 contrasta cada objetivo SMART frente a **ambos cortes históricos (`24-11` y `12-12`)**, explicando desviaciones, límites muestrales y clasificando el resultado únicamente bajo las categorías **`Cumplido en prueba controlada`**, **`Parcial`** o **`No medido`**.

*Tabla 22: Evaluación integral de cumplimiento SMART por indicador (corte 24-11 vs. cierre 12-12, límites y estado).*

| OE / Causa | Indicador (`Tabla 5`) | Meta Unificada | Resultado Corte `24-11` (`v3.1 / 1212829`) | Resultado Cierre `12-12` (`v3.3.2`) | Fuente, Muestra y Límite | Desviación / Alcance | Estado Formal (`C10`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **OE-1** (`CA-01`) | **KPI-01a/b:** Latencia bot WhatsApp y `% SLA < 4s` | Prom. `< 4,0 s` · `>= 95%` SLA | **`100%` bajo umbral** en `N=20` ráfaga (`9,02 s` total suite `84` tests) | **`~2,67 s` prom. vivo** (`metricsStore`) y `100%` en `N=20` | `metricsStore.js`, `sprint3.test.js` (`Anexo A-8d`) | Válido en prueba/piloto; falta ventana estadística comercial `>= 30` días. | **Cumplido en prueba controlada** |
| **OE-1** (`CA-01`) | **KPI-02:** Reducción real primera respuesta vs. histórico | `>= 70%` vs. línea base comparable | Estimación referencial frente a `4–12 h` | Sin serie histórica previa ni log longitudinal productivo | Entrevistas `AS-IS` vs `Folio #6` (`C1`) | No existe línea base histórica medida previamente en InterChile; no generalizable. | **No medido** *(impacto longitudinal)* / **Estimado en piloto** |
| **OE-1** (`CA-02`) | **KPI-03:** Completitud de fichas elegibles | `>= 95%` *(unificado `CC-01`)* | Implementado esquema Zod en `casos_triage` | **`2/2 (100%)`** preventivas elegibles (`#1, #6`) sobre `N=5` folios curados | `casos_triage` (`#4/#7/#10` excluidos por regla `Por evaluar`) | Muestra útil elegible muy reducida (`N=2`), insuficiente para inferencia estadística. | **Parcial** *(muestra curada acotada)* |
| **OE-2** (`RT-01`) | **KPI-05:** Sanitización arnés anti-alucinación | `100%` en banco definido | `100%` (`test/arneses.test.js` en suite `84/84`) | **`15/15 (100%)`** banco Jest + caso vivo `#4` | `test/arneses.test.js`, `logs/alucinaciones.log` (`Anexo A-5`) | Catálogo local definido; **no** acredita ausencia universal ni endpoint remoto Kronos (`DT-01`). | **Cumplido en prueba controlada** *(local)* / **Parcial** *(ERP remoto)* |
| **OE-3** (`CA-03`) | **KPI-06a:** Exactitud tarifaria CLP + IVA (`19%`) | `100%` código vigente + `null` | Exactitud base + `null` verificada en `sprint3.test.js` | **`34/34` códigos (`D01–E02`)** en Jest + vivo `#6 $71.400` y `#1 $53.550` | `src/cotizador.js`, `test/sprint3.test.js` | Ampliación a `34` códigos ejecutada tras `24-11` (`CC-03`). | **Cumplido en prueba controlada** |
| **OE-3** (`CA-03`) | **KPI-06b:** Descarga `%PDF-1.4` `< 3,0 s` extremo a extremo | `100%` en `< 3,0 s` | Ensamblado `< 5 ms`, descarga `/api/tickets/94/pdf` (`84/84`) | `p95 = 122,67 ms` (`N=125` carga sintética) + vivo `54,5 KB` (`#6`) | `load-test-report.json`, `real_ficha_ticket_6.pdf` | `p95` proviene de carga local con BD simulada; descarga viva validada solo en muestra puntual (`#6`). | **Cumplido en prueba / Parcial en muestra real** |
| **OE-4** (`CA-03 / R-15`) | **KPI-07:** Agenda sin doble reserva y éxito `N=20` | `0` topones · `>= 99%` éxito (`N=20`) | `20/20 (100%)` en `sprint3`, `14/14` `hu23`, colisiones `409` | `18/18` agenda (`1–5h` + DnD + `DELETE`), `20/20` ráfaga, `0` topones UAT | `test/hu23-reuniones-agenda.test.js`, `test/db-contrato.test.js` | Condicionado a entorno de prueba con mocks PG en carga; ERP Kronos 2.0 en `DT-01`. | **Cumplido en prueba controlada** *(condicional a versión y entorno)* |
| **OE-4** (`Calidad`) | **KPI-08:** Cobertura `Jest` y seguridad `npm audit` | `>= 70%` líneas · `0` crít/altas | **`91,20%`** (`23-11`) -> **`91,58%`** (`24/25-11`, `0` crít/altas) | **`90,38%` líneas** (`109/109 PASS`), **`20/20`** auth denegados, `0` crít/altas | `real_jest_109_pass.png`, `npm-audit-hito3.json` | Quedan `2` moderadas en `qs/express 4.x` (`DT-03`); cobertura no equivale por sí sola a mantenibilidad probada. | **Cumplido en prueba controlada** |

---

## 17. Conclusiones por Causa, Resultado, Límite y Aprendizaje (`C13`)

### 17.1. Conclusiones Asociadas a Objetivos, Calidad y Evidencia

Las siguientes conclusiones responden estrictamente a la evidencia verificada en cada corte (`v3.1.0-sprint3-cierre` y `v3.3.2-final`), evitando generalizaciones o absolutos que excedan las muestras evaluadas:

1. **Sobre `OE-1` (Causas `CA-01` y `CA-02` · Admisión `24/7` y Triage):**
   - *Resultado:* Se implementó y validó la recepción `HMAC-SHA256`, memoria multi-turno en PostgreSQL (`DT-02` cerrada) y latencia promedio técnica de **`~2,67 s`** (`< 4,0 s`), logrando `2/2 (100%)` de completitud en fichas preventivas catalogadas (`#1, #6`) dentro de la muestra `N=5` y `100%` de silencio post-handoff en pruebas de derivación.
   - *Límite:* Al carecer InterChile de registros históricos previos y haber evaluado una muestra viva acotada (`N=5`, solo `2` elegibles para tarifa), el impacto comercial longitudinal a largo plazo (`>= 70%` de reducción sostenida y SLA mensual real) queda **pendiente de medición en operación productiva continua** (`No medido`).
   - *Aprendizaje:* Definir y registrar una muestra basal fechada con la contraparte antes del despliegue es indispensable para contrastar impactos reales sin depender de estimaciones cualitativas.
2. **Sobre `OE-2` (Riesgo Tecnológico `RT-01` · Arnés Anti-Alucinaciones):**
   - *Resultado:* Separar el LLM de la validación contra catálogo en `src/arneses.js` permitió que **`15/15` casos del banco definido en `test/arneses.test.js` fueran sanitizados a `[dato por confirmar]` sin mutar los objetos base** (validado también en vivo con el folio `#4`).
   - *Límite:* **Queda pendiente validar el catálogo productivo completo de Kronos 2.0 y nuevos casos reales en campo (`DT-01`)**; en consecuencia, la cobertura de este banco de pruebas controla las desviaciones conocidas en prueba, pero **no** demuestra ausencia universal absoluta de alucinaciones ante entradas inéditas.
   - *Aprendizaje:* En aplicaciones empresariales con IA generativa, el determinismo auditable en código y la trazabilidad explícita de incertidumbres (`[dato por confirmar]`) superan en confiabilidad a los ajustes puramente lingüísticos de *prompts*.
3. **Sobre `OE-3` (Causa `CA-03` Financiera · Cotizador `CLP + IVA` y `%PDF-1.4`):**
   - *Resultado:* Desacoplar las reglas aritméticas en `src/cotizador.js` (`34` ítems `D01–E02`, IVA `19%`, regla **Opción A `null`**) junto al generador binario nativo `%PDF-1.4` (`< 5 ms` unitario, `p95 = 122,67 ms` bajo carga simulada `N=125`) validó `100%` de exactitud sobre el tarifario definido y emisión funcional viva en el folio `#6` (`$71.400 CLP`, `54,5 KB`).
   - *Límite:* La expansión completa de `34` códigos corresponde a la estabilización de diciembre (`v3.3.2-final`) posterior al corte de noviembre, y la velocidad bajo carga (`p95 = 122,67 ms`) proviene de pruebas con persistencia simulada; la validación viva en Render se probó sobre una muestra puntual y requiere seguimiento en tráfico real.
   - *Aprendizaje:* Generar PDF nativo en memoria (`< 60 KB`) evita colapsos de RAM (`R-17`) en instancias cloud económicas (`512 MB`) donde motores como Chromium resultan inviables.
4. **Sobre `OE-4` (Causa `CA-03` Operativa, Contingencia `R-15` y Calidad):**
   - *Resultado:* Frente al atraso externo de Kronos 2.0 (`R-15`), el Dashboard autenticado con agenda transaccional (`SELECT ... FOR UPDATE`, índice `uq_reuniones_slot_activo`, bloques `1h–5h`, DnD y `DELETE` auditado) permitió operar el calendario sin dobles reservas en prueba (`18/18` agenda, `20/20` ráfaga `N=20`, `500/500 OK` carga simulada) y alcanzar **`84/84` (`91,20%`) el `23-11` -> `109/109` (`90,38%`) el `12-12`** con `0` vulnerabilidades críticas o altas (`npm audit`).
   - *Límite:* La **cobertura de líneas en `Jest` (`90,38%`) acredita ejecución de rutas bajo entorno controlado con mocks, pero no demuestra por sí sola mantenibilidad prolongada ni estabilidad productiva sin monitoreo real**; asimismo, la integración productiva con el servidor ERP Kronos 2.0 permanece abierta (`DT-01`).
   - *Aprendizaje:* Diseñar adaptadores desacoplados con operación autónoma de contingencia (`R-15`) y separar indicadores comerciales de auditoría QA (`ADR-04`) protege la entrega de valor frente a dependencias de terceros.

### 17.2. Trabajos Futuros Priorizados (`DT-01`, `DT-03`, `DT-04`)

1. **`DT-01` — Enlace Productivo Bidireccional con ERP Kronos 2.0:** Activar `KRONOS_API_BASE_URL` y `KRONOS_CATALOGO_TOKEN` en Render apenas TI de InterChile habilite el servidor definitivo, validando `100%` de respuestas remotas en `src/kronos.js` sin alterar contratos de dominio.
2. **`DT-03` — Medición Longitudinal UAT, Ley N° 21.719 y `Express 5.x`:** Ejecutar campaña acordada de `>= 30` días / `N >= 50` solicitudes reales firmada con contraparte, publicar política formal de privacidad y procedimiento ARCO, y migrar de `express@4.22.2` a `5.x` para suprimir los `2` hallazgos moderados transitivos en `qs`.
3. **`DT-04` — Escalabilidad Multimodal e Infraestructura Continua:** Incorporar recordatorios `24 h` con plantillas HSM aprobadas en Meta, OCR acotado de placas y transcripción de audios de terreno, evaluando pasar a **Render Starter (`USD 7/mes`)** y **Supabase Pro (`USD 25/mes`)** para evitar auto-pausa e inactividad (`R-08`).

---

## 18. Bibliografía

ASHRAE. (2018). *ANSI/ASHRAE/ACCA Standard 180-2018: Standard Practice for Inspection and Maintenance of Commercial Building HVAC Systems*. American Society of Heating, Refrigerating and Air-Conditioning Engineers.

Atlassian. (2026). *Jira Software Cloud REST API v3 Documentation*. Atlassian Developer. https://developer.atlassian.com/cloud/jira/platform/rest/v3/

Biblioteca del Congreso Nacional de Chile [BCN]. (1997). *Ley N° 19.496 que establece normas sobre protección de los derechos de los consumidores* (y sus modificaciones vigentes). Gobierno de Chile. https://www.bcn.cl/leychile/navegar?idNorma=61438

Biblioteca del Congreso Nacional de Chile [BCN]. (1999 / 2024). *Ley N° 19.628 sobre Protección de la Vida Privada y Ley N° 21.719 que regula la protección y el tratamiento de los datos personales*. Gobierno de Chile. https://www.bcn.cl/leychile/navegar?idNorma=141599

DataReportal. (2025). *Digital 2025: Chile*. We Are Social & Meltwater. https://datareportal.com/reports/digital-2025-chile

Express.js. (2026). *Express: Fast, unopinionated, minimalist web framework for Node.js (v4.22.2)*. OpenJS Foundation. https://expressjs.com/

Google AI. (2026). *Gemini API Documentation: Structured Outputs & Gemini 2.5 Flash Reference*. Google Cloud. https://ai.google.dev/gemini-api/docs

Hohmann, L. (2006). *Innovation Games: Creating Breakthrough Products Through Collaborative Play* (Sailboat Retrospective Framework). Addison-Wesley Professional.

Huang, L., Yu, W., Ma, W.-T., Zhong, W., Feng, Z.-Y., Wang, H., Chen, Q., Peng, W., Feng, X.-C., Qin, B., & Liu, T. (2025). A Survey on Hallucination in Large Language Models: Principles, Taxonomy, Challenges, and Open Questions. *ACM Transactions on Information Systems (TOIS)*, 43, 1–55.

International Organization for Standardization [ISO]. (2011 / rev.). *ISO/IEC 25010: Systems and software engineering — Systems and software Quality Requirements and Evaluation (SQuaRE) — System and software quality models*. ISO.

Jest. (2026). *Jest: Delightful JavaScript Testing & Coverage Framework*. OpenJS Foundation. https://jestjs.io/

Ji, Z., Lee, N., Frieske, R., Yu, T., Su, D., Xu, Y., Ishii, E., Bang, Y., Madotto, A., & Fung, P. (2023). Survey of Hallucination in Natural Language Generation. *ACM Computing Surveys*, 55(12), Artículo 3571730. https://doi.org/10.1145/3571730

Kruchten, P. (1995). The 4+1 View Model of Architecture. *IEEE Software*, 12(6), 42–50. https://doi.org/10.1109/52.469759

Meta & Kantar. (2026). *The State of Business Messaging* [Estudio global sobre mensajería comercial en 22 mercados, N = 11.056 consumidores]. Meta Business.

Meta Platforms. (2026). *WhatsApp Business Cloud API v21.0: Interactive Messages & Webhooks Security Reference*. Meta for Developers. https://developers.facebook.com/docs/whatsapp/cloud-api/

Object Management Group [OMG]. (2017). *OMG Unified Modeling Language (OMG UML), Version 2.5.1*. Object Management Group. https://www.omg.org/spec/UML/2.5.1/

Oldroyd, J. B., McElheran, K., & Elkington, D. (2011). The Short Life of Online Sales Leads. *Harvard Business Review*, marzo de 2011.

PostgreSQL Global Development Group. (2026). *PostgreSQL 15 Documentation: Transaction Isolation, Row-Level Security & Partial Indexes*. https://www.postgresql.org/docs/15/

Subsecretaría de Telecomunicaciones de Chile [SUBTEL]. (2025). *Duodécima Encuesta sobre Acceso, Usos y Usuarios de Internet en Chile*. Gobierno de Chile. https://www.subtel.gob.cl

U.S. Department of Energy [DOE/FEMP]. (s. f.). *Operations & Maintenance Best Practices: A Guide to Achieving Operational Efficiency (Release 3.0)*. Federal Energy Management Program. https://www.energy.gov

---

## 19. Anexos — Evidencia Verificada de Gestión, Operación y Pruebas (`A-1` a `A-10`)

*Nota de privacidad y resguardo (`C14`): Todas las evidencias operativas expuestas en este documento anonimizan números telefónicos personales (`+56 9 XXXX-XXXX` / `569XXXX1272`) y direcciones domiciliarias específicas en capturas públicas, conservando íntegras las trazas técnicas bajo acceso restringido en el panel administrativo autenticado por `TRIAGE_API_TOKEN`.*

### Anexo A-1 — Gestión Real en Tablero Jira Software (`Sprint 3 - Hito 3`, Subtareas y Worklogs)
Consolidado de capturas reales del tablero Jira `AAI`: 4 historias comerciales en bloque Sprint 3 (`29 SP Listo`, `0` en curso/pendientes) junto al detalle de subtareas `100%` completadas con horas reales imputadas (`17h 15m` worklog en código sobre `48,0 h` estimadas; brecha documental explicada en Secc. `13.3`) y capturas adjuntas en `AAI-90`, `AAI-98` y `AAI-102` (constando `AAI-94` en `Listo` aislada como **Auditoría QA**).

![Anexo A-1: Consolidado real Jira Software Sprint 3](defensa_evidencias/real_jira_cierre_mosaico.png)

*Anexo A-1: Tablero Jira AAI y avance real de subtareas cerradas del Sprint 3 con evidencias adjuntas.*

### Anexo A-2 — Trazabilidad Git Real en GitHub y Consola Local (`v3.3.2-final`)
Evidencia directa del grafo de commits semánticos, ramas activas (`main`, `develop`, `feat/AAI-*` y `PR #5` de `KRON2-152`) y consola PowerShell local al cierre (`2026-12-12`).

![Anexo A-2a: Historial real de commits en GitHub](defensa_evidencias/real_github_commits.png)

*Anexo A-2a: Registro verificable de commits en https://github.com/Afkllife2/bot-triage-interchile.*

![Anexo A-2b: Grafo Git local y tags formales](defensa_evidencias/real_git_log.png)

*Anexo A-2b: Ejecución real en PowerShell mostrando grafo de ramas y etiquetas de release.*

### Anexo A-3 — Retrospectiva Visual Sprint 2 (*Barco a Vela* — Compromisos `CM-01` a `CM-04`)
Mapa visual utilizado en la retrospectiva del Sprint 2 (Hohmann, 2006) que dio origen a las acciones verificadas en el Sprint 3.

![Anexo A-3: Retrospectiva Sprint 2 Técnica del Barco a Vela](diagramas_png/Retrospectiva_Sprint2_Barco_a_Vela.png)

*Anexo A-3: Análisis de vientos a favor, anclas, rocas y acciones de mejora continua ejecutadas en Sprint 3.*

### Anexo A-4 — Evidencia Conversacional Sprint 2 (Memoria Multi-Turno `HU-02`, Listas `HU-20` y Handoff `HU-06`)
Capturas en WhatsApp sandbox y canal oficial (`+56 9 7235 2751`) acreditando retención de contexto sin repreguntar, menús interactivos y derivación silenciosa hacia Benjamín Yáñez.

![Anexo A-4a: Conversación multi-turno WhatsApp con memoria](evidencias_png/Evidencia_HU02_Memoria_Multiturno_WhatsApp.png)

*Anexo A-4a: Prueba de retención de contexto multi-turno y escalamiento de urgencia en WhatsApp.*

![Anexo A-4b: Derivación a ejecutivo humano en producción](evidencias_png/Evidencia_Produccion_Numero_Oficial_Derivacion.png)

*Anexo A-4b: Derivación a ejecutivo comercial y silenciamiento de IA (HU-06).*

### Anexo A-5 — Evidencia del Arnés Anti-Alucinaciones Kronos (`HU-21`)
Ejecución en Jest validando `test/arneses.test.js` (`15/15` casos del banco definido) con intercepción de marcas/repuestos ficticios hacia `[dato por confirmar]` e inmutabilidad del objeto original.

![Anexo A-5: Suite automatizada del Arnés Anti-Alucinación](defensa_evidencias/real_arneses_kronos_hu21.png)

*Anexo A-5: Ejecución real en consola Windows PowerShell de npx jest test/arneses.test.js --coverage --verbose --runInBand (15/15 PASS).*

### Anexo A-6 — Conversación Real en WhatsApp Oficial con Tarifario `D01` (`Folio #6 · $71.400 CLP`)
Captura del canal `+56 9 7235 2751` demostrando diálogo natural sin menús `1/2`, identificación de equipo *Split muro marca Daikin* en Providencia y cálculo referencial oficial (`$60.000 + $11.400 IVA = $71.400 CLP`).

![Anexo A-6: Captura real WhatsApp Folio #6 tarifa D01](defensa_evidencias/real_whatsapp_folio6.jpg)

*Anexo A-6: Atención autónoma en WhatsApp oficial aplicando tarifario D01 ($71.400 CLP c/IVA) y aviso de estimación referencial.*

### Anexo A-7 — Ficha Técnica Corporativa `%PDF-1.4` Anonimizada Descargada en Vivo (`Folio #6`)
Documento `%PDF-1.4` generado en memoria y descargado directamente desde producción (`GET /api/tickets/6/pdf` en Render SSL) con membrete oficial InterChile Clima SpA, desglose referencial `D01` y **teléfono del cliente anonimizado (`569XXXX1272`)**.

![Anexo A-7: Ficha Técnica %PDF-1.4 viva Folio #6 anonimizada](defensa_evidencias/real_ficha_ticket_6_p1_anon.png)

*Anexo A-7: Primera página del PDF generado para Folio #6 (Neto $60.000 + IVA $11.400 = $71.400 CLP) con contacto personal anonimizado.*

### Anexo A-8 — Portal Web Operativo Render SSL (Anonimizado): Tickets Simplificados, Agenda Multi-hora (`1–4h`) y Auditoría QA (`ISO 25010`)
Capturas de `https://bot-triage-interchile.onrender.com/dashboard` (`2026-12-12`, con teléfonos y direcciones particulares anonimizadas en pantalla conforme a `C14`) mostrando los **4 KPIs comerciales** superiores, bandeja operativa simplificada (`Pendientes` / `Todos` + **`+ Nuevo Ticket`**), calendario semanal **`Agenda Benjamín`** con bloque multi-hora `#10 Edificio Apoquindo (14:00–16:00 · 2h)` y Drag & Drop, y el panel colapsable **Auditoría Técnica ISO/IEC 25010** con descarga en vivo de `ficha-triage-6.pdf` (`54,5 KB`).

![Anexo A-8a: Bandeja Operativa Pendientes y + Nuevo Ticket en Render (Anonimizada)](defensa_evidencias/real_dashboard_tickets_pendientes_anon.png)

*Anexo A-8a: Bandeja operativa Pendientes (2) en Render SSL con prioridad Urgente (#4), Por evaluar (#7), chip WhatsApp anonimizado y botón + Nuevo Ticket.*

![Anexo A-8b: Vista Completa Todos (5) con Tarifas CLP y Sucursal Propia (Anonimizada)](defensa_evidencias/real_dashboard_tickets_anon.png)

*Anexo A-8b: Vista Todos (5) mostrando Folio #10 (Villa Alemana · dirección y teléfonos anonimizados), #6 ($71.400 CLP), #1 ($53.550 CLP) y botones PDF.*

![Anexo A-8c: Agenda Semanal de Benjamín Yáñez en Render (Semana 14–18 Dic)](defensa_evidencias/real_dashboard_agenda.png)

*Anexo A-8c: Calendario unificado Lun–Vie (39/45 bloques libres) con cita multi-hora #10 Edificio Apoquindo (rowspan 2h) y soporte Drag & Drop 409.*

![Anexo A-8d: Separación Negocio vs Panel Auditoría QA ISO 25010 y Descarga PDF Viva (Anonimizada)](defensa_evidencias/real_dashboard_qa_iso_anon.png)

*Anexo A-8d: Panel colapsable de Auditoría Técnica ISO/IEC 25010 junto a la descarga verificada ficha-triage-6.pdf (datos de cliente anonimizados).*

### Anexo A-9 — Suites Integrales Jest `--coverage` por Corte Temporal (`24-11` vs. `12-12`)
Comparativa directa de evidencias reales en consola Windows PowerShell: corte de cierre Sprint 3 **`v3.1.0-sprint3-cierre`** (`2026-11-24 01:58:12 -03:00`, `7/7 suites · 84/84 PASS · 91,20% líneas`) y consolidación pre-defensa **`v3.3.2-final`** (`2026-12-12 21:06:57 -03:00`, `9/9 suites · 109/109 PASS · 90,38% líneas`).

![Anexo A-9a: Ejecución real Jest corte Sprint 3 Noviembre 84/84 PASS](evidencias_png/Evidencia_AAI_99_Concurrencia_N20_Jest.png)

*Anexo A-9a: Salida real de Jest del corte Sprint 3 (`7/7` suites, `84/84` PASS, `91,20%` líneas, timestamp `2026-11-24 01:58:12`).*

![Anexo A-9b: Ejecución real Jest consolidación final Diciembre 109/109 PASS](defensa_evidencias/real_jest_109_pass.png)

*Anexo A-9b: Salida real de `npx jest --coverage --verbose=false --runInBand --silent` en versión `v3.3.2-final` (`9/9` suites, `109/109` PASS, `90,38%` líneas, timestamp `2026-12-12 21:06:57`).*

### Anexo A-10 — Etiquetas de Liberación y *Release Notes* en GitHub (`v1.0.0` .. `v3.3.2-final`)
Evidencia directa en GitHub de los tags semánticos históricos hasta la liberación final `v3.3.2-final` y registro `CHANGELOG.md`.

![Anexo A-10a: Tags formales en GitHub Releases](defensa_evidencias/real_github_tags.png)

*Anexo A-10a: Historial de tags de liberación en repositorio público GitHub.*

![Anexo A-10b: CHANGELOG.md publicado en GitHub](defensa_evidencias/real_github_changelog.png)

*Anexo A-10b: Registro de cambios (CHANGELOG.md) en repositorio GitHub.*
