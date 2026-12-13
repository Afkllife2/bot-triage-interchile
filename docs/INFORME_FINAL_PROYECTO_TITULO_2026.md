# Informe Final de Proyecto de Título — Agente Autónomo de Triage Comercial, Cotización PDF y Agenda Inteligente (InterChile Clima SpA)

**Universidad:** Universidad Andrés Bello  
**Facultad:** Facultad de Ingeniería  
**Escuela:** Escuela de Ingeniería en Computación e Informática  
**Asignatura:** Portafolio de Título — Entrega Final Integral  
**Título del Proyecto:** Sistema Autónomo Conversacional de Pre-Diagnóstico Técnico, Triage Comercial, Cotización Referencial en PDF y Agendamiento Inteligente vía WhatsApp para InterChile Clima SpA  
**Versión Verificable del Software:** `v3.3.2-final` (`main` · Rama de integración `develop`)  
**Autor:** Carlos Gabriel González Salgado  
**Profesora Metodológica:** Sarita González Catalán  
**Profesor Guía Técnico:** Matías Vargas Marín  
**Empresa Contraparte (Stakeholder Real):** InterChile Clima SpA — Benjamín Yáñez Lasalvia (Gerente Comercial y de Operaciones)  
**Repositorio Oficial GitHub:** `https://github.com/Afkllife2/bot-triage-interchile`  
**Servicio en Producción (24/7):** `https://bot-triage-interchile.onrender.com/dashboard`  
**Canal WhatsApp Oficial:** `+56 9 7235 2751`  
**Lugar y Fecha:** Santiago, Chile — Diciembre de 2026  

---

# CAPÍTULO I · FORMULACIÓN, DISEÑO Y PLANIFICACIÓN DEL PROYECTO

## 1. Introducción

La mensajería instantánea en dispositivos móviles se consolidó como el canal dominante de vinculación entre empresas de servicios técnicos y sus clientes. En Chile, la penetración de internet en hogares alcanza niveles históricos cercanos al 96,5% (Subsecretaría de Telecomunicaciones de Chile [SUBTEL], 2025), mientras que el uso cotidiano de plataformas de mensajería supera el 90% de los usuarios conectados (DataReportal, 2025). En el ámbito comercial, el estudio global *The State of Business Messaging* (`N = 11.056` consumidores en 22 mercados) reporta que el 73,3% de los clientes prefiere contactar comercios vía mensajería directa y el 75,1% espera agilidad equivalente a una conversación personal (Meta & Kantar, 2026).

En el rubro de climatización residencial, comercial e industrial (HVAC), esta inmediatez es crítica tanto para urgencias en clínicas, oficinas y cadenas comerciales como para programas preventivos. Conforme al estándar ANSI/ASHRAE/ACCA 180-2018 y a la guía *Operations & Maintenance Best Practices* del Departamento de Energía de Estados Unidos (ASHRAE, 2018; U.S. Department of Energy [DOE/FEMP], s. f.), responder de forma tardía o sin levantamiento técnico previo incrementa los costos correctivos en horas extraordinarias, traslados improductivos y detenciones operativas; en contraste, la planificación preventiva estructurada reduce entre un 8% y un 12% el gasto total de mantención y entre un 5% y un 20% el consumo energético. Asimismo, Oldroyd, McElheran y Elkington (2011) demostraron en *Harvard Business Review* que responder una solicitud comercial dentro de la primera hora multiplica por casi siete veces la probabilidad de calificación frente a esperas superiores a 60 minutos.

El presente **Informe Final de Proyecto de Título** consolida el ciclo completo de formulación, arquitectura formal (Kruchten, 1995; Object Management Group [OMG], 2017), estudio de factibilidades en cuatro dimensiones, gestión ágil incremental (Sprints 1, 2 y 3 hasta la versión `v3.3.2-final`), aseguramiento de calidad bajo **ISO/IEC 25010** y resultados verificados del **Agente Autónomo de Triage Comercial, Cotización Referencial PDF y Agenda Inteligente** desarrollado junto a la empresa real **InterChile Clima SpA** y su gerente comercial **Benjamín Yáñez Lasalvia**.

---

## 2. Matriz de Evolución del Proyecto e Indicaciones Docentes

Durante el semestre anterior existía un prototipo académico teórico de verificación en la red social X (*Bot Verificador X*). A partir de la reorientación metodológica acordada con la docencia de la asignatura en agosto de 2026, el proyecto fue reformulado íntegramente sobre un problema empresarial real en **InterChile Clima SpA**. En consecuencia, la Tabla 1 resume la evolución trazable de indicaciones docentes y retroalimentación de la contraparte desde el inicio hasta el cierre del Sprint 3.

*Tabla 1: Matriz de evolución del proyecto y trazabilidad de indicaciones docentes y de contraparte.*

| Origen / Sesión | Hallazgo o Indicación Recibida | Decisión Técnica y Metodológica Aplicada | Evidencia Trazable |
| --- | --- | --- | --- |
| Re-enfoque Inicial (Ago 2026 · Prof. Sarita González) | Reemplazar problemática teórica previa por levantamiento real en empresa chilena con dolor comercial medible. | Entrevistas con Benjamín Yáñez Lasalvia (InterChile Clima SpA); creación del proyecto Jira `AAI`, árbol causal, KPIs y backlog de 97 SP. | `docs/REGISTRO_CAMBIOS_PROFESORES.md` · Jira Proyecto `AAI` |
| Review Sprint 1 (08 Sep 2026 · Prof. Sarita & Prof. Madrid) | Cerrar el ciclo con respuesta al cliente en WhatsApp (*no caja negra*) y mitigar expiración de tokens de 24 horas en Meta. | Incorporación en ejecución de `HU-NEW` (mensajería *Outbound*), Acta S1 y migración a *System User Token* permanente en S2. | `docs/ACTA_REVIEW_SPRINT_1.md` · `src/whatsapp.js` · Tag `v1.0.0-sprint1` |
| Review Sprint 2 (18–22 Oct 2026 · Prof. Sarita, Prof. Matías Vargas & Benjamín) | Exigir cobertura automatizada (`jest --coverage`), contingencia ante posible atraso de ERP Kronos (`R-15`) y sumar línea de *Arriendo*. | Formalización del Plan `R-15` (Dashboard + Agenda propios), conmutación a *List Messages* Meta (7 líneas) y despliegue 24/7 en Render SSL. | `docs/Acta_Sprint_Review_Sprint_2.md` · `docs/riesgos.md` (`R-15`) |
| Planning & Review Sprint 3 (Nov 2026 · Prof. Sarita & Prof. Matías Vargas) | Aplicar 1 rama Git por HU, worklog real por subtarea, informe de pruebas separado y separar KPIs comerciales de métricas técnicas QA. | Reorganización de `/dashboard` en **4 KPIs de Negocio** arriba y panel colapsable **`Auditoría QA (ISO 25010)`** (`AAI-94 Listo`), + `INFORME_DE_PRUEBAS_SPRINT_3.md`. | `public/dashboard.html` (`#btn-toggle-qa`) · `docs/INFORME_DE_PRUEBAS_SPRINT_3.md` |
| Validación Comercial Post-Review y Pre-Defensa (26 Nov – 12 Dic 2026) | Benjamín solicitó diálogo libre sin menús rígidos `1/2`, cargó tarifario oficial (`D01–E02`) + regla **Opción A**, pidió bandeja simplificada de 4 filtros con ticket manual (`+ Nuevo Ticket`), agenda unificada multi-hora (`1h–5h`) con Drag & Drop, sucursal por folio + sync WhatsApp-Tickets y depuración segura de citas canceladas/pasadas; cerrar `DT-02`. | Carga de 34 códigos preventivos en `src/cotizador.js`, persistencia PostgreSQL (`RLS`), alta manual `POST /api/tickets`, columnas de sucursal por ticket (`20261212020000`), agenda multi-hora + sync WhatsApp `caso_id` + Drag & Drop `FOR UPDATE` (`20261212000000`–`010000`), `DELETE /api/reuniones/:id` auditado y `109/109` Jest PASS. | Ramas `develop`/`main` · Tag `v3.3.2-final` |

---

## 3. Fundamentación del Problema (`C1`)

### 3.1. Contexto Operacional del Negocio

**InterChile Clima SpA** (`https://interchileclima.cl/`) presta servicios de mantención preventiva, reparación de fallas de urgencia, instalación, suministro/cotización de equipos nuevos, proyectos comerciales complejos y arriendo de climatizadores residenciales, comerciales e industriales (*Split muro*, *Cassette*, *Piso-Cielo*, *Ducto*, *VRV/VRF*, *Fan coil*, *Rooftop*, *UMA* y *Chiller*). Su operación combina atención a clientes domiciliarios y contratos B2B críticos (clínicas médicas, oficinas y locales comerciales).

En el levantamiento efectuado con **Benjamín Yáñez Lasalvia** (Gerente Comercial y de Operaciones), se determinó que **más del 80% de las solicitudes comerciales y emergencias ingresan mediante WhatsApp**. Previo al proyecto, la empresa operaba sin un sistema de admisión (*intake*) automatizado: la recepción dependía exclusivamente de revisión manual de chats en horario laboral y de transcripción artesanal hacia planillas o el sistema de gestión en evolución (**ERP Kronos 2.0**).

### 3.2. Cuantificación de la Situación Actual (*AS-IS*) y Origen de Línea Base

Con transparencia metodológica, se deja constancia de que **InterChile Clima SpA no contaba antes del proyecto con una planilla histórica o registro transaccional auditado** que midiera tiempos por mensaje o completitud por ticket (carencia que constituía precisamente parte de la pérdida de trazabilidad). En consecuencia, la línea base *AS-IS* de la Tabla 2 combina los rangos empíricos declarados en entrevistas por la gerencia comercial con el contraste frente a las mediciones registradas en el sistema productivo y banco de pruebas del MPV.

*Tabla 2: Cuantificación de línea base AS-IS e impacto observado en InterChile Clima SpA.*

| Dimensión Operativa (*AS-IS*) | Estado Reportado por la Contraparte (Línea Base Declarada) | Impacto Cuantitativo / Cualitativo Observado | Fuente / Respaldo |
| --- | --- | --- | --- |
| **Volumen y canal dominante** | Más del **80%** de consultas y emergencias ingresan por WhatsApp (escenario operativo PYME estimado ~300 contactos/mes en temporada). | Concentración crítica en mensajería informal sin estructura de datos ni categorización de urgencia. | Entrevista Benjamín Yáñez · SUBTEL (2025) |
| **Tiempo de primera respuesta** | **4 a 12 horas** de espera cuando el cliente escribe fuera de horario hábil (tarde/noche o fin de semana). | Pérdida severa de tasa de calificación comercial respecto a atenciones bajo 1 hora (Oldroyd et al., 2011). | Levantamiento *AS-IS* InterChile |
| **Solicitudes incompletas y carga manual** | **15 a 40 minutos** de diálogo manual fragmentado para recopilar servicio, equipo, marca, comuna y síntoma. | Sobrecarga administrativa de ejecutivos comerciales y visitas a terreno sin diagnóstico preliminar claro. | Entrevista Benjamín Yáñez (`ANALISIS_PROBLEMA_Y_OBJETIVOS_DETALLADO.md`) |
| **Cotización preliminar y agenda** | Cálculo manual de Subtotal Neto + IVA (19%) y coordinación telefónica/chat sin calendario bloqueado compartido. | Riesgo de errores de cálculo tributario, cotizaciones demoradas y topones horarios entre visitas/reuniones. | Levantamiento *AS-IS* y Sprint Review S2–S3 |

---

## 4. Análisis Causal de la Problemática (`C2`)

### 4.1. Árbol de Problemas — Causas Organizacionales vs. Riesgo Tecnológico

Para evitar mezclar problemas de proceso empresarial con riesgos derivados del diseño de software, el diagnóstico causal distingue explícitamente **tres causas organizacionales y operativas del flujo AS-IS** de **un riesgo tecnológico inherente al uso de Inteligencia Artificial Generativa**. La Figura 1 presenta esta separación estructural.

![Árbol de Problemas — Causas Organizacionales vs. Riesgo Tecnológico IA](diagramas_v32/diag_01_arbol_problemas_v32.png)

*Figura 1. Árbol de Problemas aplicado a InterChile Clima SpA, separando causas organizacionales del proceso manual (azul) y riesgo tecnológico de alucinación en LLM (naranja).*

### 4.2. Técnica de los 5 Porqués (Convergencia a la Causa Raíz)

1. **¿Por qué InterChile pierde prospectos y sufre sobrecarga operativa?** Porque los ejecutivos demoran horas en responder fuera de horario hábil y dedican entre 15 y 40 minutos por caso a depurar chats informales.
2. **¿Por qué deben depurar manualmente cada conversación?** Porque las solicitudes entrantes llegan desestructuradas e incompletas, sin precisar línea de servicio, tipo de equipo, marca, comuna ni criticidad.
3. **¿Por qué WhatsApp no estructura los antecedentes automáticamente?** Porque la empresa carecía de un agente autónomo 24/7 integrado a WhatsApp Cloud API con persistencia relacional, tarifario y agenda.
4. **¿Por qué no basta un chatbot rígido de botones ni un LLM libre sin control?** Porque un árbol estático de opciones frustra al cliente ante fallas complejas descritas en lenguaje coloquial, mientras que un LLM libre introduce el riesgo tecnológico de alucinar marcas, repuestos o montos CLP inexistentes (Ji et al., 2023; Huang et al., 2025).
5. **Causa Raíz Integral:** Carencia de una plataforma híbrida transaccional que combine comprensión semántica controlada (Gemini 2.5 Flash + esquema Zod) con reglas deterministas desacopladas (arnés contra catálogo Kronos, cotizador CLP/PDF y agenda con bloqueo atómico en PostgreSQL).

### 4.3. Matriz Causal Vinculada a Decisiones de Diseño

*Tabla 3: Clasificación causal (organizacionales vs. riesgo tecnológico IA) vinculada a módulos de solución.*

| Código | Categoría | Descripción de la Causa / Riesgo | Efecto Directo en el Negocio | Módulo de Solución Vinculado |
| --- | --- | --- | --- | --- |
| **CA-01** | **Causa Organizacional** | Atención manual sujeta a horario laboral sin canal de admisión continua 24/7. | Latencia nocturna/fin de semana de 4–12 h y fuga de emergencias. | Webhook WhatsApp Cloud API + Render 24/7 (`src/server.js`, `src/whatsapp.js`) |
| **CA-02** | **Causa Organizacional** | Mensajes iniciales ambiguos e incompletos sin taxonomía ni captura multi-turno guiada. | 15–40 min de repreguntas manuales y visitas sin contexto técnico. | Motor multi-turno LangChain/Zod con historial PostgreSQL (`src/brain.js`, `src/db.js`) |
| **CA-03** | **Causa Organizacional** | Desconexión entre WhatsApp, tarifario CLP/IVA, agenda de Benjamín y futuro ERP Kronos 2.0. | Errores de cálculo, demora en PDF y riesgo de topones en citas. | `src/cotizador.js`, `src/pdfGenerator.js`, `src/agenda.js` y `public/dashboard.html` |
| **RT-01** | **Riesgo Tecnológico (IA)** | Tendencia intrínseca de los LLM a inventar entidades o precios fuera de dominio sin verificación. | Promesas comerciales falsas o montos erróneos en proyectos complejos. | Arnés determinista (`src/arneses.js` + `src/kronos.js`) y regla Opción A (`null`) |

---

## 5. Alcance, Objetivos SMART y Métricas del Proyecto (`C3`, `C4`, `C5`)

### 5.1. Objetivo General

Diseñar, desarrollar e implementar un **Sistema Autónomo Conversacional de Pre-Diagnóstico Técnico, Triage Comercial, Cotización Referencial en PDF y Agenda Inteligente** para **InterChile Clima SpA**, operando 24/7 en infraestructura cloud mediante WhatsApp Cloud API y panel administrativo web, desacoplado contractualmente hacia el ERP Kronos 2.0, que reduzca el tiempo de primera respuesta, estructure solicitudes incompletas, impida alucinaciones técnicas/financieras y opere con calidad verificable bajo ISO/IEC 25010 al cierre del Sprint 3.

### 5.2. Objetivos Específicos SMART (Vinculados a Causas y Plazos)

Cada objetivo específico explicita el vínculo causal, el indicador verificable, la meta respecto a la muestra comparable *AS-IS* y el plazo de cumplimiento (**cierre de Sprint 3 y consolidación `v3.3.2-final`**):

- **OE-1 (Cobertura de Causas `CA-01` y `CA-02` · Plazo: Cierre Sprint 2 / Validación final Sprint 3):** Automatizar la recepción criptográfica 24/7 (`HMAC-SHA256`) y la entrevista multi-turno por WhatsApp para **reducir en $\ge 99\%$ (superando ampliamente el umbral $\ge 70\%$) el tiempo medio de primera respuesta** respecto al rango base manual (`4–12 h` fuera de turno y `15–40 min` de filtro), logrando latencia promedio **$< 4,0\text{ s}$ (`< 4000 ms`)** y **$\ge 95\%$ de completitud estructural** en solicitudes cotizables cerradas al término del Sprint 3.
- **OE-2 (Mitigación de Riesgo Tecnológico `RT-01` · Plazo: Cierre Sprint 2 / Endurecido Sprint 3):** Implementar y validar un arnés determinista (`src/arneses.js` + adaptador `src/kronos.js`) que contraste cada entidad extraída por Gemini contra catálogo real, logrando interceptar y sanitizar a `[dato por confirmar]` el **$100\%$ de marcas, tipos de equipo o repuestos no verificados** antes de responder o persistir al cierre del Sprint 3.
- **OE-3 (Cobertura de Causa `CA-03` Financiera · Plazo: Cierre Sprint 3):** Implementar un cotizador determinista en CLP (`34` tarifas oficiales `D01–E02` + IVA `19%` + excepción `null` **Opción A** para proyectos) desacoplado del LLM junto con un generador nativo `%PDF-1.4`, alcanzando **$100\%$ de exactitud aritmética** y **$100\%$ de emisión PDF en $< 3,0\text{ s}$** (`< 5 ms` de ensamblado unitario) al cierre del Sprint 3.
- **OE-4 (Cobertura de Causa `CA-03` Operativa y Contingencia `R-15` · Plazo: Cierre Sprint 3):** Entregar autonomía operativa completa ante el desfase del ERP Kronos 2.0 mediante Dashboard Web autenticado (`Bearer`), control de concurrencia `409 Conflict`, calendario de reuniones para Benjamín Yáñez (`L–V`, *Online* vs *Presencial*) y panel colapsable de **Auditoría QA (ISO 25010)**, asegurando **`0` topones horarios**, **$\ge 99\%$ de éxito bajo concurrencia `N=20`** y **$\ge 70\%$ de cobertura unitaria** al cierre del Sprint 3.

### 5.3. Definición Formal de Métricas y Fórmulas (`C4`)

Para superar la ausencia de métricas formales y separar indicadores técnicos de indicadores empresariales, la Tabla 4 define cada fórmula matemática, tamaño muestral ($N$), condición de carga y mecanismo de registro en el repositorio.

*Tabla 4: Definición matemática de KPIs técnicos y empresariales, muestra y línea base.*

| ID / Categoría | Indicador (KPI) | Fórmula Explícita de Cálculo | Línea Base (*AS-IS*) | Meta | Muestra / Condición de Medición |
| --- | --- | --- | --- | --- | --- |
| **KPI-01** *(Técnico/Negocio)* | Latencia media de respuesta del bot ($\bar{L}_{\text{WA}}$) | $\bar{L}_{\text{WA}} = \frac{\sum_{i=1}^{N} t_i}{N}$ | `4–12 h` fuera horario; `15–40 min` filtro humano | $< 4000\text{ ms}$ (`< 4,0 s`) y reducción $\ge 70\%$ | $N=20$ concurrencia WA en `sprint3.test.js` + telemetría viva `src/metricsStore.js` (`~2,67 s`) |
| **KPI-02** *(Calidad SLA)* | Cumplimiento SLA WhatsApp ($\%_{\text{SLA}}$) | $\%_{\text{SLA}} = \frac{\#\{i : t_i < 4000\text{ ms}\}}{N} \times 100$ | `0%` automatizado nocturno | $\ge 95\%$ / Meta Sprint 3: $< 4,0\text{ s}$ | Ventana móvil de hasta `200` muestras en `metricsStore.js` (`GET /api/metricas`) |
| **KPI-03** *(Eficiencia API)* | Percentil 95 API HTTP y PDF (`p95`) | $P_{95}(t_{\text{HTTP}})$ sobre 500 reqs (`4` endpoints) | N/A (manual) | `p95 <= 2000 ms` API · `< 3000 ms` PDF (`< 1%` error) | `N=50` usuarios concurrentes × `10` rondas (`500` reqs, `load-test-report.json`) |
| **KPI-04** *(Negocio)* | Tasa de completitud estructural de ficha ($\%_{\text{Comp}}$) | $\%_{\text{Comp}} = \frac{\text{Casos con motivo, equipo/marca o estado y comuna}}{\text{Total fichas ingresadas}} \times 100$ | Solicitudes iniciales ambiguas sin campos mínimos | $\ge 90\%$ en fichas cerradas de servicio | Muestra viva curada en PostgreSQL (`casos_triage`, $N=5$ folios `#1, #4, #6, #7, #10`) |
| **KPI-05** *(Negocio)* | Tasa de derivación humana ($\%_{\text{Der}}$) | $\%_{\text{Der}} = \frac{\text{Casos con } \text{estado='derivado'} \lor \text{requiere\_humano=true}}{N_{\text{casos}}} \times 100$ | `100%` manual | Medición continua y `100%` silencio IA post-handoff | Consulta SQL directa en `public.casos_triage` + `test/interchile.test.js` |
| **KPI-06** *(Fiabilidad IA)* | Efectividad arnés anti-alucinación ($\%_{\text{Arnés}}$) | $\%_{\text{Arnés}} = \frac{\text{Entidades no catalogadas sanitizadas}}{\text{Total entidades inventadas por LLM}} \times 100$ | `0%` control algorítmico (Ji et al., 2023) | `100%` interceptado (`[dato por confirmar]`) | `15/15` casos en `test/arneses.test.js` + `logs/alucinaciones.log` |
| **KPI-07** *(Integridad)* | Concurrencia y topones de agenda (`409`) | $\%_{\text{Éxito}} = \frac{\text{Respuestas válidas } 200/201/409 \text{ sin colisión}}{N_{\text{simultáneos}}} \times 100$ | Riesgo manual de doble reserva | `0` topones · $> 99\%$ éxito (`N=20`) | `test/sprint3.test.js` (`N=20`), `test/hu23-reuniones-agenda.test.js` (`18/18`) |
| **KPI-08** *(Mantenibilidad)* | Cobertura de código lógico (`Jest`) | $\%_{\text{Lines}} = \frac{\text{Líneas cubiertas}}{\text{Líneas ejecutables}} \times 100$ | `0%` al inicio | $\ge 70\%$ global (`100%` tests PASS) | `npx jest --coverage`: `9/9` suites, `109/109 PASS`, **`90,38%` líneas** (`All files`) |

### 5.4. Propuesta de Solución (*Escenario TO-BE*)

El escenario *TO-BE* reemplaza el flujo manual fragmentado por un proceso automatizado continuo 24/7 que separa **comprensión conversacional** (LLM) de **decisiones de negocio y control transaccional** (código determinista y PostgreSQL). La Figura 2 contrasta ambos flujos operacionales bajo notación BPMN 2.0, evidenciando carriles, compuertas de decisión, derivación humana de excepción y autogestión ante el desfase del ERP Kronos (`R-15`).

![Modelo Operacional BPMN 2.0 — Flujo AS-IS vs. Escenario TO-BE](diagramas_v32/diag_02_bpmn_as_is_to_be_v32.png)

*Figura 2. Modelado operacional BPMN 2.0 comparando el flujo manual AS-IS y el flujo automatizado TO-BE con derivación humana e integración desacoplada.*

### 5.5. Alternativas de Solución Evaluadas (`C5`)

La Tabla 5 compara las cuatro alternativas evaluadas para atender el canal WhatsApp de InterChile.

*Tabla 5: Comparación de alternativas tecnológicas evaluadas y justificación híbrida.*

| Alternativa Analizada | Principales Ventajas | Limitaciones Críticas Detectadas | Veredicto |
| --- | --- | --- | --- |
| 1. Atención Manual Tradicional (WhatsApp Business Web) | Trato humano directo sin desarrollo de software. | No escala 24/7; demora 4–12 h fuera de turno y 15–40 min de filtro; sin cotizador ni trazabilidad ERP. | Descartada |
| 2. Chatbot Clásico Basado en Reglas y Menús Fijos | Predecible, bajo costo computacional y sin alucinaciones de texto. | Alta fricción ante fallas descritas en lenguaje libre; limitado por tope de 3 botones de Meta. | Descartada como núcleo único |
| 3. LLM Generativo Directo sin Arnés ni Cotizador Puro | Comprensión natural fluida y rápida implementación inicial. | Alucinación técnica de repuestos/marcas (Ji et al., 2023) y errores aritméticos de IVA o tarifas no auditables. | Descartada por riesgo |
| 4. **Arquitectura Híbrida Determinista + LLM Zod** | Une lenguaje natural multi-turno con arnés Kronos, cotizador CLP/PDF determinista, bloqueo `409` en PostgreSQL y adaptador ERP desacoplado. | Requiere diseño en adaptadores, gestión de timeouts (`12 s` Gemini / `5 s` Kronos) y suite continua de pruebas. | **SELECCIONADA** |

### 5.6. Alcances, Compatibilidad y Exclusiones Actualizadas (`v3.3.2-final`)

- **Alcance Incluido y Desplegado:** Backend Node.js/Express 24/7 en Render SSL; Webhook Meta Cloud API v21.0 (`+56 9 7235 2751`) con firma `HMAC-SHA256` y deduplicación persistente `wamid`; diálogo libre multi-turno e interactivo (`Reply Buttons` / `List Messages` para 7 líneas incluido *Arriendo*) con historial en PostgreSQL (`RLS`); arnés anti-alucinación conectado al adaptador Kronos; cotizador determinista de **34 tarifas preventivas (`D01–E02`)** con IVA 19% y regla **Opción A (`null`)**; generador nativo `%PDF-1.4`; Dashboard Web corporativo autenticado por `Bearer TRIAGE_API_TOKEN` con bandeja simplificada de 4 filtros (`Pendientes`, `Agendados`, `Resueltos`, `Todos`), alta manual **`+ Nuevo Ticket`** con sucursal por folio, calendario semanal unificado Benjamín L–V (`1h–5h`, *Online* vs *Presencial*, reprogramación **Drag & Drop** `FOR UPDATE 409`) y panel colapsable **Auditoría QA (ISO 25010)**.
- **Capacidades Parciales Declaradas con Transparencia:** (1) Conexión remota en vivo al servidor ERP Kronos 2.0 (`src/kronos.js` implementa el cliente HTTP y contrato `KRON2-152`, operando con respaldo local verificado mientras el tercero habilita el endpoint productivo: deuda `DT-01`); (2) Imágenes enviadas por WhatsApp (el webhook captura `type = 'image'`, registra `tiene_fotos = true` y responde guiando al cliente por texto sin ejecutar visión OCR computacional sobre placas).
- **Exclusiones Explícitas:** Emisión tributaria de boletas/facturas electrónicas ante el SII, pasarelas de pago online dentro del chat, transcripción automática de notas de voz/audio y envío programado de recordatorios `24 h` vía HSM cron (`DT-04`).

---

## 6. Estudio de Factibilidades — Cuatro Dimensiones Completas (`C6`)

### 6.1. Factibilidad Técnica

El proyecto es técnicamente viable y se encuentra validado en producción real sobre componentes maduros, documentando sus límites operativos, comportamiento bajo concurrencia y contingencias concretas en la Tabla 6.

*Tabla 6: Factibilidad técnica detallada — límites, concurrencia y planes de contingencia por componente.*

| Componente / Plataforma | Rol en Arquitectura | Límite Técnico Declarado | Concurrencia y Validación Ejecutada | Plan de Contingencia Activo |
| --- | --- | --- | --- | --- |
| **Node.js `>= 18` + Express `^4.22.2`** | Orquestación Webhook y API REST | Hilo único E/S no bloqueante; dependencia `qs` en línea 4.x (`2` hallazgos moderados mitigados). | **`500/500 OK` (`294,6 req/s`, `p95=169,06 ms`)** bajo `N=50` usuarios concurrentes (`load-test-report.json`). | Manejador global sin caída (`HTTP 200` a Meta) y logging aislado a `logs/error.log`. |
| **Render Web Service (512 MB RAM)** | Hosting PaaS HTTPS/SSL | Plan Free entra en suspensión tras ~15 min sin tráfico (*cold start*) y posee 512 MB RAM tope. | Ensamblador PDF nativo `%PDF-1.4` consume `< 60 KB` en `< 5 ms` evitando `> 300 MB` RAM de Chromium. | Verificación `/healthz` previa a uso o migración inmediata a plan Starter ($7 USD/mes) sin suspender. |
| **Meta Cloud API v21.0** | Mensajería WhatsApp oficial | Ventana gratuita de atención 24 h iniciada por cliente; tope de 3 *Reply Buttons*. | Token permanente (*System User*, `R-07`); conmutación automática a *List Messages* hasta 10 opciones (`R-09`). | Fallback automático a texto plano si falla formato interactivo. |
| **Google Gemini 2.5 Flash (LangChain + Zod)** | Comprensión semántica JSON | Cuota API externa y variabilidad de latencia (`~2–3 s` por inferencia). | `20/20` solicitudes simultáneas resueltas sin mezcla en `test/sprint3.test.js`; timeout estricto `12 s`. | Degradación empática manteniendo `HTTP 200` y sanitización posterior con `src/arneses.js`. |
| **Supabase PostgreSQL 15 (`AWS us-east-2`)** | Persistencia transaccional ACID | Plan gratuito se pausa tras **7 días sin tráfico**; límites de conexiones simultáneas de pool. | `5` tablas operativas con Pooler SSL (6543), bloqueo `FOR UPDATE` e índice `uq_reuniones_slot_activo`. | Migraciones SQL reproducibles (`supabase/migrations/`) + alerta de reactivación previa en `R-08`. |
| **ERP Kronos 2.0** | Sistema interno de catálogo y tickets | Retraso de despliegue del servidor productivo del tercero (`R-15`). | Adaptador HTTP `src/kronos.js` cubierto al **`88,88%`** (`5 s` timeout) + contrato cursor `KRON2-152`. | **Plan R-15:** operación comercial autónoma completa en `/dashboard` con respaldo local de catálogo. |

### 6.2. Factibilidad Operacional

La solución presenta mínima barrera de adopción operacional en **InterChile Clima SpA**:
1. **Continuidad con procesos existentes (BPMN AS-IS/TO-BE):** Los clientes continúan utilizando su aplicación habitual de WhatsApp (`+56 9 7235 2751`) sin instalar software adicional, mientras Benjamín Yáñez accede desde cualquier navegador web a `/dashboard` con estética alineada a `interchileclima.cl`.
2. **Protocolo claro de derivación humana y excepciones (`HU-06`):** Cuando el cliente solicita hablar con una persona, adjunta fotos complejas o acumula `3` turnos ambiguos, el bot transiciona el caso a `estado = 'derivado'`, entrega correo y teléfono directos (`Benjamin@interchileclima.cl` / `+56 9 9440 2632`) y silencia futuras respuestas automáticas de IA para evitar interferencias humanas. Ante fallos externos de LLM o base de datos, devuelve respuesta de contingencia empática sin perder el contacto.
3. **Capacitación y soporte:** Se entrenó al gerente comercial en el flujo completo (uso de filtros, botón **`PDF`**, pestaña **`Agenda Benjamín`** Online vs Presencial y estado `ingresada -> confirmada -> completada`), manteniendo un manual técnico de renovación de credenciales (`docs/TOKEN_RENOVACION.md`) y comando `/reset` para pruebas limpias.

### 6.3. Factibilidad Legal y Normativa

La Tabla 7 evalúa las disposiciones normativas y contractuales aplicables al prototipo, identificando explícitamente la obligación, el control técnico efectivamente implementado en código, la evidencia verificable y la brecha pendiente de formalización antes de escalamiento masivo (*sin afirmar cumplimiento legal absoluto sin respaldo*).

*Tabla 7: Matriz de factibilidad legal y normativa (disposición, obligación, control, evidencia y brecha).*

| Disposición / Marco Aplicable | Obligación Principal | Control Técnico Implementado | Evidencia Verificable en Repo | Alcance / Brecha Declarada |
| --- | --- | --- | --- | --- |
| **Ley N° 19.628** (Protección de Vida Privada) y reforma **Ley N° 21.719** (Datos Personales, Chile) | Tratar datos de contacto (nombre, teléfono, comuna, dirección) solo para finalidad comercial informada, resguardando confidencialidad y minimización. | Recolección acotada a triage; exclusión de `.env` y logs en Git; cifrado TLS en tránsito; **Row-Level Security (`RLS`)** habilitado en `conversaciones_bot` y `webhook_mensajes_procesados`; expiración automática a `15 min` de dedupe `wamid` y limpieza de sesión por `/reset`. | `src/db.js` (`ENABLE ROW LEVEL SECURITY`) · `.gitignore` · `supabase/migrations/` | **Parcial / Prototipo:** Falta publicar política de privacidad formal de InterChile y endpoint/procedimiento administrativo de borrado integral ARCO de filas históricas en `clientes`/`casos_triage`. |
| **Ley N° 19.496** (Derechos del Consumidor, Chile) | Entregar información veraz y transparente de precios totales con impuestos incluidos y evitar ofertas engañosas. | Desglose explícito de **Neto + IVA (19%) = Total CLP** en WhatsApp, Dashboard y `%PDF-1.4`; aviso visible *"Estimación referencial del bot · no es presupuesto oficial"*; **Opción A (`null`)** prohibiendo montos cerrados inventados en proyectos complejos. | `src/cotizador.js` · `src/pdfGenerator.js` · `real_ficha_ticket_6.pdf` | **Controlado en alcance referencial:** Se declara explícitamente que la ficha es orientativa y requiere visita/cotización formal de Benjamín Yáñez. |
| **Términos WhatsApp Business Platform (Meta) y Google Gemini API** | Evitar mensajería comercial no solicitada (*spam*), autenticar webhooks y no enviar credenciales privadas al LLM. | Solo responde mensajes entrantes del cliente dentro de ventana `24 h` (`free_customer_service`); verificación obligatoria `x-hub-signature-256` (`HMAC-SHA256`); esquema Zod solo recibe texto conversacional sin secretos. | `src/server.js` (`timingSafeEqual`) · `src/brain.js` | **Controlado para mensajes entrantes:** Si se agregan recordatorios salientes `24 h` (`DT-04`), requerirán plantillas HSM aprobadas por Meta. |
| **Seguridad de Acceso y Licencias Open Source** | Evitar exposición no autorizada de endpoints administrativos y respetar licencias OSS. | Autenticación aislada `Bearer TRIAGE_API_TOKEN` (`401/503` si reutiliza secretos); `0` vulnerabilidades críticas o altas en `npm audit`; licencia `MIT` del proyecto. | `docs/calidad/npm-audit-hito3.json` · `LICENSE` · `package.json` | **`0` críticas/altas:** Quedan `2` moderadas transitivas en `qs/express 4.x` (`DT-03`), mitigadas por validación escalar estricta. |

### 6.4. Factibilidad Económica (Costos Consolidados y Beneficios vs. Estimaciones)

A diferencia de evaluaciones simplificadas que solo reportan gasto mensual de nube (`USD 0–17`), las Tablas 8 y 9 consolidan **inversión inicial imputada de ingeniería, operación cloud, soporte mensual**, y separan explícitamente **beneficios medidos en el software** de **estimaciones paramétricas de capacidad operativa liberada** (*sin presentarlas como ahorro contable auditado en caja*).

*Tabla 8: Estructura completa de costos de inversión, operación cloud y soporte mensual.*

| Concepto | Origen (Inversión / Operación / Soporte) | Cantidad / Unidad | Precio Unitario | Costo Total | Fuente / Referencia | Fecha | Periodicidad | Responsable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Desarrollo e ingeniería de software (`S1–S3`, análisis, código, QA y docs) | Inversión inicial (costo imputado académico) | `120 h` estimadas totales (`17h 15m` worklog verificado en subtareas S3) | `$12.000 CLP/h` *(valor ref. estudiante/junior)* | **`$1.440.000 CLP`** *(aporte académico sin desembolso directo PYME)* | Registro Jira `AAI` y Sprints `1–3` | Ago–Dic 2026 | Única (Proyecto) | Desarrollador (C. González) |
| Despliegue PaaS Backend (Render Web Service) | Operación Cloud | `1` instancia (`512 MB` Free / Starter 24/7) | `USD 0` (Free) / `USD 7` (Starter) | **`USD 0 – 7/mes`** (`~$0 – $6.800 CLP/mes`) | Render Pricing (`render.yaml`) | Dic 2026 | Mensual | InterChile / Ops |
| Base de Datos PostgreSQL (Supabase) | Operación Cloud | `1` proyecto (`500 MB`, Pooler SSL) | `USD 0` (Free Tier) / `USD 25` (Pro) | **`USD 0 – 25/mes`** *(Free recomendado con keep-alive; Pro para escalar)* | Supabase Pricing | Dic 2026 | Mensual | InterChile / Ops |
| Inferencia LLM (`Gemini 2.5 Flash`) | Operación Cloud (por consumo) | `~300` conversaciones/mes (`~4` turnos c/u) | Consumo token pay-as-you-go *(aprox. `USD 1–10/mes`)* | **`USD 1 – 10/mes`** (`~$970 – $9.700 CLP/mes`) | Google AI Gemini API Pricing | Dic 2026 | Mensual | InterChile |
| Mensajería Meta WhatsApp Cloud API v21.0 | Operación Cloud | Conversaciones iniciadas por usuario (ventana 24h) | `USD 0` (`free_customer_service`) | **`USD 0/mes`** *(sin campañas HSM proactivas)* | Meta Business Pricing | Dic 2026 | Mensual | InterChile |
| Herramientas Dev / Gestión (GitHub, Jest, Jira Free) | Operación Ingeniería | `1` repositorio público + tablero Scrum `AAI` | `USD 0` | **`USD 0/mes`** | GitHub / Atlassian Free | Ago–Dic 2026 | Mensual | Desarrollador |
| Soporte técnico, actualización de tarifario `D01–E02` y monitoreo `/healthz` | Soporte y Mantención | `2 h/mes` estimadas (o contrato externo) | `$15.000 CLP/h` *(referencial soporte)* | **`$30.000 CLP/mes`** *(estimado post-traspaso)* | Levantamiento operacional InterChile | Dic 2026 | Mensual | Encargado / Soporte |

**Costo operativo mensual recurrente estimado para operación continua recomendada (Render Starter + Gemini + soporte mantención básico):** entre **`USD 8 y USD 17/mes` en infraestructura cloud** (`~$8.000–$16.500 CLP/mes`, o `USD 33–42/mes` si se escala a Supabase Pro) más **`$30.000 CLP/mes` imputados en mantención preventiva del catálogo**.

*Tabla 9: Separación de beneficios técnicos medidos frente a estimación paramétrica de capacidad liberada.*

| Tipo de Beneficio | Indicador / Fórmula | Resultado Declarado | Naturaleza del Dato |
| --- | --- | --- | --- |
| **Beneficio Técnico Medido** | Reducción de latencia en primera respuesta (`4–12 h` -> `~2,67 s`) + `0%` error de cálculo IVA + `0` topones de agenda (`409`). | **`~2,67 s`** promedio vivo, **`p95 = 169,06 ms`** API, **`100%`** exactitud tarifaria y arnés. | **Medido empíricamente** en Render y `jest` (`v3.3.2-final`). |
| **Capacidad Operativa Liberada (Estimación Paramétrica)** | $\text{Capacidad} = \frac{300 \text{ solicitudes/mes} \times 8 \text{ min ahorrados}}{60} \times \$8.000\text{ CLP/h}$ *(supuesto ilustrativo de 8 min ahorrados/caso vs 15–40 min totales manuales y valor hora comercial de `$8.000 CLP/h`)*. | **`40 horas/mes` liberadas** = **`$320.000 CLP/mes` de capacidad comercial reasignable**. | **Estimación paramétrica bajo supuestos** *(representa capacidad horaria liberada del equipo para visitas y cierres, **no** reducción automática de planilla ni ahorro contable efectivo auditado)*. |

---

## 7. Metodología de Desarrollo, Control y Materiales (`C7`)

### 7.1. Adaptación de Scrum Unipersonal, Roles y Eventos

Se ejecutó **Scrum adaptado a un desarrollador unipersonal con contraparte empresarial real**, manteniendo una **cadencia fija de iteraciones técnicas de 2 semanas por Sprint** en Jira Software (`Proyecto AAI`). *(Nota metodológica: el calendario entre el Sprint 1 y el Sprint 2 contempló una pausa por receso académico de Fiestas Patrias y re-enfoque documental hacia el 22 de octubre, conservando las 2 semanas de ejecución de desarrollo activo por iteración).*

- **Roles definidos:** **Carlos González Salgado** (*Developer / QA Automation / Scrum Execution*); **Benjamín Yáñez Lasalvia** (*Stakeholder Empresarial Real / Validador Comercial en InterChile*); **Prof. Sarita González Catalán** (*Product Owner Metodológica y Revisión de Hitos*); **Prof. Matías Vargas Marín** (*Guía Técnico / Arquitectura*).
- **Eventos por Sprint:** *Sprint Planning* (objetivo cuantitativo, descomposición en HUs con criterios BDD *Dado/Cuando/Entonces* y subtareas en horas), *Seguimiento Continuo* (actualización de estados en Jira con worklog real y evidencia adjunta por subtarea), *Sprint Review* (demo funcional en vivo ante docentes y/o Benjamín con acta escrita de hallazgos) y *Retrospectiva* (análisis causal de proceso con acciones verificables en la siguiente iteración, como la dinámica *Barco a Vela* al cierre del Sprint 2).

### 7.2. Ingeniería, Git Flow y Separación de Ambientes

El código y los artefactos se administran bajo **Git Flow estricto** en GitHub (`https://github.com/Afkllife2/bot-triage-interchile`), integrando ramas por Historia de Usuario (`feat/AAI-*`), revisiones mediante Pull Request (incluyendo **PR `#5`** del colaborador `Benjafyl` para el contrato paginado `KRON2-152`) hacia `develop` y liberaciones etiquetadas hacia `main`. La Figura 3 ilustra la topología de ramas y la separación estricta entre los tres ambientes de ejecución: **Desarrollo Local**, **QA Automatizado (`Jest` + carga HTTP)** y **Producción Cloud (`Render + Supabase`)**.

![Flujo de Gestión de Configuración (Git Flow) y Separación de Ambientes](diagramas_v32/diag_10_gitflow_ambientes_v32.png)

*Figura 3. Estrategia Git Flow por Historia de Usuario (feat/AAI-*) y aislamiento de ambientes de Desarrollo, QA Automatizado y Producción 24/7.*

### 7.3. Product Backlog Consolidado del Proyecto (`Jira AAI` — `97 SP`)

La Tabla 10 presenta el consolidado completo del backlog activo del proyecto modificado (`97 Story Points` distribuidos en `3` Sprints), declarando con transparencia el estado final de cierre en Jira (`29 SP` comerciales visibles en el contenedor Sprint 3 + `AAI-94` en estado `Listo` aislada como **Auditoría QA** tras la retroalimentación de Review).

*Tabla 10: Product Backlog consolidado de Sprints 1, 2 y 3 en Jira Cloud (97 Story Points).*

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

Técnicamente, el sistema actúa como un **orquestador conversacional y capa transaccional de admisión** entre los clientes de WhatsApp (`+56 9 7235 2751`) y los procesos administrativos de InterChile Clima SpA (Dashboard Comercial, Agenda y futuro ERP Kronos 2.0). La Figura 4 delimita los límites del sistema, sus cinco actores externos y los protocolos de comunicación autenticada empleados en producción.

![Diagrama de Contexto del Sistema (Fronteras y Protocolos Externos)](diagramas_v32/diag_03_contexto_sistema_v32.png)

*Figura 4. Diagrama de Contexto del sistema Bot Triage InterChile Clima SpA, delimitando actores externos, firmas HMAC/Bearer y contingencia ERP Kronos.*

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

### 10.1. Vista de Escenarios y Casos de Uso (`+1`)

La Figura 5 formaliza los **10 Casos de Uso (`UC-01` a `UC-10`)** con relaciones `<<include>>` (p. ej. validación de catálogo en triage y emisión PDF en cotización) y `<<extend>>` (derivación silenciosa a ejecutivo humano), trazando los cuatro actores hacia las HUs del proyecto:
- **Escenario E-1 (Triage y Tarifa Catalogada `D01`):** Cliente solicita mantención *Split muro Daikin* en Providencia -> Gemini extrae estructura -> Arnés valida marca -> `cotizador.js` calcula Neto `$60.000 + IVA $11.400 = $71.400 CLP` -> Persiste en Postgres -> Responde WhatsApp (`~2,67 s`) y habilita Ficha `%PDF-1.4`.
- **Escenario E-2 (Alucinación Interceptada / Opción A):** Marca inventada o *Proyecto Comercial* -> Arnés convierte a `[dato por confirmar]` (`logs/alucinaciones.log`) -> Cotizador retorna `null` -> Se emite *Ficha Técnica de Levantamiento* sin monto cerrado.
- **Escenario E-3 (Handoff Silencioso `HU-06`):** Cliente pide ejecutivo -> `estado = 'derivado'`, `requiere_humano = true` -> Entrega datos de Benjamín y silencia IA en turnos posteriores.
- **Escenario E-4 (Concurrencia `409` en Agenda/Visitas):** Dos clientes intentan tomar el mismo bloque de Benjamín -> `SELECT ... FOR UPDATE` + `uq_reuniones_slot_activo` (`SQLSTATE 23505`) bloquean la segunda escritura con `HTTP 409 HORARIO_OCUPADO` y sugieren 3 horarios próximos.

![Diagrama de Casos de Uso UML 2.5.1 (Actores, Inclusiones y Extensiones)](diagramas_v32/diag_04_casos_uso_uml_v32.png)

*Figura 5. Diagrama de Casos de Uso UML 2.5.1 (UC-01 a UC-10) cubriendo RF-01 a RF-07 e integrando el calendario AAI-102 y panel ISO 25010.*

### 10.2. Vista Lógica (Componentes y Modelo de Datos)

La Vista Lógica organiza el software en **10 componentes cohesivos** (`src/server.js`, `src/brain.js`, `src/whatsapp.js`, `src/arneses.js`, `src/kronos.js`, `src/cotizador.js`, `src/pdfGenerator.js`, `src/agenda.js`, `src/metricsStore.js`, `src/db.js` y la SPA `public/dashboard.html`) distribuidos en 4 capas funcionales, tal como detalla la Figura 6.

![Vista Lógica de Componentes UML 2.5.1 (Kruchten 4+1)](diagramas_v32/diag_05_componentes_4plus1_v32.png)

*Figura 6. Vista Lógica de Componentes UML 2.5.1 mostrando las cuatro capas implementadas, contratos de seguridad y porcentajes reales de cobertura unitaria.*

La estructura de datos relacional y de dominio (Figura 7) consolidada mediante migraciones SQL versionadas (`supabase/migrations/`) comprende **5 tablas operativas en PostgreSQL**: `public.clientes`, `public.casos_triage`, `public.reuniones`, `public.conversaciones_bot` (`RLS` activo) y `public.webhook_mensajes_procesados` (`RLS` activo).

![Vista Lógica de Datos — Modelo Entidad-Relación y Contratos Zod](diagramas_v32/diag_06_modelo_datos_er_v32.png)

*Figura 7. Modelo Entidad-Relación y contratos de dominio FichaTriage (Zod) / CotizacionBorrador implementados en PostgreSQL (Supabase).*

### 10.3. Vista de Procesos / Comportamiento e Interacción

Para evidenciar el comportamiento dinámico en tiempo de ejecución y las transiciones de estado exigidas en la arquitectura formal, la Figura 8 presenta el **Diagrama de Secuencia UML 2.5.1 extremo a extremo** (recepción con validación `HMAC-SHA256`, deduplicación `wamid`, clasificación Zod, arnés Kronos, cálculo o Opción A `null`, reserva `FOR UPDATE`, Dashboard y Auditoría QA con fragmentos `alt` negativos), mientras que la Figura 9 modela la **Máquina de Estados UML 2.5.1** tanto para las solicitudes (`casos_triage`) como para las reuniones comerciales con Benjamín (`reuniones`).

![Diagrama de Secuencia UML 2.5.1 — Vista de Procesos e Interacción](diagramas_v32/diag_07_secuencia_e2e_uml_v32.png)

*Figura 8. Diagrama de Secuencia UML 2.5.1 end-to-end integrando flujos WhatsApp Inbound, bifurcaciones de seguridad/error (401/403, dedupe, 409) y gestión comercial web.*

![Diagramas de Máquina de Estados UML 2.5.1 — Solicitudes y Reuniones](diagramas_v32/diag_08_maquina_estados_uml_v32.png)

*Figura 9. Diagramas de Máquina de Estados UML 2.5.1 para public.casos_triage y public.reuniones con guardas transaccionales anti-topones.*

### 10.4. Vista Física y Vista de Despliegue

La Figura 10 describe la topología física en producción 24/7 (`v3.3.2-final`), donde **Render Web Service** aloja el runtime Node.js + Express + SPA estática conectado vía TLS hacia **Meta Cloud API v21.0**, **Google Cloud Gemini 2.5 Flash**, **Supabase Managed PostgreSQL** (región `AWS us-east-2` con Pooler SSL puerto `6543` y `RLS`) y el enlace desacoplado hacia **ERP Kronos 2.0** (`Contingencia R-15`). Esto representa la maduración desde el Sprint 1, donde las pruebas iniciales dependían de túneles locales temporales `cloudflared`.

![Vista Física y de Despliegue Cloud — Producción 24/7](diagramas_v32/diag_09_despliegue_cloud_v32.png)

*Figura 10. Diagrama de Despliegue UML 2.5.1 de producción 24/7 en Render, Supabase (AWS us-east-2), Meta Cloud API y Google Cloud AI.*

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

Todo código y documentación vive bajo **Git Flow** (`main`, `develop`, ramas `feat/AAI-*`), protegido mediante `.gitignore` sobre secretos (`.env`, `logs/`, `scripts/` locales), tags semánticos (`v1.0.0-sprint1` .. `v3.3.2-final`) y un flujo formal de **5 etapas de control de cambios**: (1) Hallazgo en Review / Benjamín -> (2) Evaluación técnica/ADR -> (3) Formalización en Jira con criterios BDD -> (4) Rama dedicada + Jest `100% PASS` -> (5) Evidencia adjunta + cierre en acta.

### 11.4. Plan de Monitoreo y Control

Combina control de proyecto (subtareas Jira con tiempo estimado vs. real, commits enlazados y evidencias adjuntas) y observabilidad operativa en producción mediante el endpoint `GET /healthz`, `GET /api/metricas` (latencia media, cumplimiento SLA `< 4,0 s`, tasa de arnés y PDFs) y bitácoras aisladas `logs/alucinaciones.log` y `logs/error.log` sin exposición de credenciales.

### 11.5. Plan de Gestión de Riesgos y Tratamiento Explícito de `R-15` (`R-01` a `R-19`)

La matriz viva (Tabla 11) evolucionó a lo largo de los tres Sprints controlando **19 riesgos** (escala $P \times I \in [1, 9]$). Destaca la gestión activa del riesgo crítico **`R-15` (Atraso del ERP Kronos 2.0 fuera de los plazos académicos)**, cuyo tratamiento incluyó: (a) **Mitigación arquitectónica** mediante contrato REST desacoplado (`KRON2-152` Bearer + paginación por cursor `updated_at+id` con microsegundos y adaptador `src/kronos.js`), y (b) **Contingencia operativa autónoma ejecutada**, construyendo dentro del propio Dashboard (`/dashboard`) el flujo completo de estados `409`, agendamiento de visitas, descarga `%PDF-1.4` y calendario comercial de Benjamín (`AAI-90`, `AAI-102`).

*Tabla 11: Matriz consolidada de gestión de riesgos (R-01 a R-19), mitigación, contingencia y estado final.*

| ID | Riesgo | Req. / OE | $P \times I$ | Estrategia de Mitigación / Contingencia Ejecutada | Estado Final (`v3.3.2-final`) |
| --- | --- | --- | :---: | --- | --- |
| **R-01** | Bloqueo anti-spam Meta | `RF-01` · `OE-1` | 6 (Medio) | Respuesta exclusiva a mensajes entrantes dentro de ventana `24 h` (`free_customer_service`). | **Controlado (`0` bloqueos)** |
| **R-02 / R-16** | Alucinación IA de marcas, repuestos o precios CLP | `RF-03/04` · `OE-2/3` | 6–9 (Alto) | Esquema `Zod` + arnés `src/arneses.js` (`[dato por confirmar]`) + `cotizador.js` puro (`null` Opción A). | **Cerrado (`100%` mitigado)** |
| **R-03** | Fallo transitorio PostgreSQL | `RF-05` · `OE-4` | 3 (Bajo) | Transacciones `BEGIN/COMMIT/ROLLBACK` y registro seguro en `logs/error.log`. | **Mitigado (`Activo`)** |
| **R-04** | Rechazo a bot / frustración cliente | `RF-02` · `OE-1` | 4 (Medio) | Diálogo libre natural y derivación silenciosa `HU-06` con datos directos de Benjamín. | **Cerrado** |
| **R-05** | Cambios de alcance del cliente | `RF-01..07` | 6 (Medio) | Refinamiento ágil en Reviews (integró *Arriendo*, 34 ítems `D01–E02`, *Online/Presencial*). | **Materializado y Gestionado** |
| **R-06** | Error de esquema IA -> SQL | `RF-05` · `OE-3` | 4 (Medio) | Validación Zod + normalización defensiva (corrigió defecto `D-01` enum vacío `c7167be`). | **Cerrado** |
| **R-07 / R-11** | Token Meta `24 h` y túneles `cloudflared` | `RF-01` · `OE-1` | 9 (Crítico) | *System User Token* permanente (`docs/TOKEN_RENOVACION.md`) + hosting estable Render SSL 24/7. | **Materializado y Cerrado (S2)** |
| **R-08** | Pausa automática Supabase Free por 7 días inactivo | `RF-05` · `OE-4` | 9 (Crítico) | **Materializado pre-defensa (`08 Dic`)**: restaurado en 2 min; protocolo pre-demo y migraciones SQL en Git. | **Mitigado y Probado en Vivo** |
| **R-09** | Tope de 3 botones en Meta ante 7 líneas | `RF-01` · `OE-1` | 6 (Medio) | Conmutación automática a *List Messages* (`src/whatsapp.js`) con fallback de texto. | **Materializado y Cerrado (S2)** |
| **R-10** | Pérdida de historial multi-turno en RAM (`DT-02`) | `RF-02` · `OE-1` | 4 (Medio) | Migración post-S3 a tablas `public.conversaciones_bot` y `webhook_mensajes_procesados` con `RLS`. | **Cerrado (`DT-02` resuelta)** |
| **R-12** | Catálogo remoto Kronos aún en espera (`DT-01`) | `RF-03` · `OE-2` | 4 (Medio) | Adaptador `src/kronos.js` (`5 s` timeout) con bandera `catalogo_verificado: false` y respaldo local. | **Mitigado (`DT-01` declarada)** |
| **R-13** | Exposición de credenciales / secretos | `RNF-02` | 6 (Medio) | `.env` fuera de Git, `TRIAGE_API_TOKEN` aislado (`503` si colisiona), `0` secretos en HTML. | **Cerrado (`100%`)** |
| **R-14** | Latencia alta (`> 4 s`) de LLM | `RNF-01` · `OE-1` | 6 (Medio) | Elección empírica de `gemini-2.5-flash` (`~2,67 s` prom.) + `conTimeout(12000)` + registro SLA. | **Controlado (`~2,67 s`)** |
| **R-15** | **Atraso externo del ERP Kronos 2.0** | `RF-05..07` · `OE-4` | **9 (Crítico)** | Contrato `KRON2-152` desacoplado + **autonomía operativa total** en Dashboard y Agenda Benjamín. | **Materializado y Mitigado (`Exitoso`)** |
| **R-17** | Colapso RAM (512 MB) al generar PDF | `RF-04` · `OE-3` | 6 (Medio) | Ensamblador binario `%PDF-1.4` en memoria (`< 5 ms`, `p95=122,67 ms`) descartando Chromium. | **Cerrado** |
| **R-18 / R-19** | Condiciones de carrera (`PATCH`) y topones citas | `RF-05/06` · `OE-4` | 4–6 (Medio) | Optimista `expected_updated_at` (`409`), `SELECT FOR UPDATE` (1–5h + DnD + `DELETE` auditado) e índice `uq_reuniones_slot_activo`. | **Cerrado (`109/109 PASS`)** |

---

## 12. Métodos, Materiales, Cronograma y Mitigación Técnica

### 12.1. Cronograma y Hoja de Ruta Real (`97 SP`)

La Figura 11 ilustra la evolución incremental homogénea de 2 semanas por Sprint desde agosto hasta la estabilización final `v3.3.2-final` de diciembre de 2026.

![Hoja de Ruta Incremental — 3 Sprints Homogéneos y Estabilización Final](diagramas_v32/diag_11_roadmap_sprints_v32.png)

*Figura 11. Hoja de Ruta del proyecto mostrando los 3 Sprints de ejecución en Jira (97 SP) y la etapa de estabilización comercial post-review.*

### 12.2. Síntesis de Herramientas y Mitigación del Riesgo Técnico Principal

- **Stack Justificado:** Node.js `>= 18` + Express `^4.22.2` (E/S asíncrona), `@langchain/google-genai` `gemini-2.5-flash` + `Zod ^4.6.7`, `pg ^8.11.5` hacia PostgreSQL 15 en Supabase, ensamblador nativo `%PDF-1.4`, WhatsApp Business Cloud API `v21.0`, Render Web Service SSL, Jest `^29.7.0` + Supertest `^7.0.0`, GitHub y Jira Cloud.
- **Mitigación comparada del riesgo cognitivo (Alucinación IA):** Frente a alternativas descartadas (*solo Prompt Engineering*, no auditable; o *bloqueo rígido* ante marcas no catalogadas, que frustra emergencias), se implementó el patrón **Arnés Determinista + Cotizador Puro** (`src/arneses.js` + `src/cotizador.js`), garantizando 100% sanitización a `[dato por confirmar]` y retorno obligatorio `null` en proyectos sin tarifa fija.

---

# CAPÍTULO II · EJECUCIÓN ITERATIVA POR SPRINTS CON EVIDENCIA SINTETIZADA

De acuerdo con la estructura metodológica evaluada, los tres Sprints se desarrollan con formato homogéneo de seis artefactos auditables (*Planificación, Diseño y ejecución, Pruebas y DoD, Review y liberación, Retrospectiva y cambio, Cierre*), incrementando progresivamente la profundidad técnica desde la base de recepción (Sprint 1) hasta el cierre productivo, concurrencia y aceptación empresarial (Sprint 3 y versión `v3.3.2-final`).

---

## 13.1. Iteración 1 — Sprint 1: MVP Intake Conversacional, Firma HMAC y Persistencia Base (`24 SP`)

### 1) Planificación (`Sprint 1`)
- **Periodo y Cadencia:** `24 de agosto al 06 de septiembre de 2026` (**2 semanas**).
- **Sprint Goal:** *"Construir la infraestructura base del sistema y desarrollar el MVP funcional del motor de Triage IA vía WhatsApp, logrando recepción validada, clasificación de motivo/prioridad, persistencia relacional en Supabase y respuesta automática al cliente."*
- **Historias Identificadas, Criterios Verificables y Estimación:** Se comprometieron inicialmente **16 SP** (`AAI-5 [INT-HU-01]` 8 SP, `AAI-23 [INT-HU-03]` 5 SP, `AAI-58 [INT-HT-ADM]` 3 SP), integrando luego la persistencia y respuesta saliente (`AAI-8` + `AAI-33 [HU-NEW]`, `8 SP` combinados) para totalizar **24 SP** (`Tabla 10`). Cada HU incluyó criterios en formato BDD (*Dado / Cuando / Entonces*) cubriendo flujo normal e inválido (`docs/RUBRICA_SPRINT_1_EVIDENCIA.md`), con descomposición en subtareas SQL/Webhook y refinamiento de supuestos (texto entrante inicial, dependencias Meta Cloud API).

### 2) Diseño y Ejecución (`Sprint 1`)
- **Secuencia de Recepción y Diagramas del Incremento:** Se elaboraron las primeras **5 vistas 4+1 (`docs/DISENO_4_MAS_1.md`)**, modelando el flujo secuencial de recepción (`Meta Cloud API -> Webhook /webhooks/meta -> Verificación HMAC-SHA256 -> Brain Gemini JSON -> Supabase PostgreSQL -> Outbound WhatsApp`), reflejado en la arquitectura evolutiva de la Figura 8 y el esquema base inicial `supabase/migrations/20260824000000_initial_schema.sql` (`clientes` + `casos_triage`).
- **Backlog Inicial vs. Final y Desviaciones:** Durante la ejecución técnica se incorporó la historia de gestión de cambio **`AAI-33 / HU-NEW` (Mensajería Outbound WhatsApp)** dentro de los `24 SP` finales, al detectar que responder únicamente `HTTP 200` sin devolver confirmación visual al usuario convertía el prototipo en una "caja negra" opaca.
- **Impedimentos y Decisiones:** La inestabilidad de URL en túneles `ngrok` gratuitos bloqueaba el webhook en Meta; se decidió conmutar temporalmente a `cloudflared` (`docs/ACTA_REVIEW_SPRINT_1.md`) documentando la necesidad de un PaaS fijo para el Sprint 2.

### 3) Pruebas y *Definition of Done* (`Sprint 1`)

Se aplicó la *DoD* de 5 condiciones (código operativo local/túnel, CA BDD cubiertos, validación caja negra y/o regresión automatizada, push a `develop`, tarjeta Jira en `Listo`). La Tabla 12 sintetiza la verificación específica de webhook seguro (`401/403`), prevención de cliente duplicado por teléfono y primera respuesta automática.

*Tabla 12: Matriz de trazabilidad de pruebas y cumplimiento DoD — Sprint 1.*

| HU / Ticket | CA | Diagrama | Caso de Prueba | Esperado vs. Obtenido | Resultado | DoD | Review |
| --- | --- | --- | --- | --- | :---: | :---: | --- |
| **`AAI-5` (`INT-HU-01`)** Clasificación Motivo | `CA-01..02` | Vistas 4+1 S1 / Fig. 5 | `CP-S1-01` + `CI-01..04` (`integracion.test.js`) | *Esp.:* Aceptar `GET challenge`, rechazar POST sin/mala firma `HMAC` (`401/403`) sin llamar IA y clasificar texto HVAC. *Obt.:* `401/403` bloqueados, intención extraída. | **PASS** | **Cumple** (`Listo`) | Aprobado `08-09-2026` (Prof. Sarita) |
| **`AAI-23` (`INT-HU-03`)** Priorización Urgencia | `CA-01` | Vistas 4+1 S1 / Fig. 5 | `CP-S1-02` (Caso clínica sin clima) | *Esp.:* Asignar `prioridad_sugerida = 'Alta'` ante emergencia comercial crítica. *Obt.:* Etiqueta `'Alta'` guardada en `< 5 s`. | **PASS** | **Cumple** (`Listo`) | Aprobado `08-09-2026` |
| **`AAI-8 / 33` (`HU-04 / NEW`)** Ficha + Outbound | `CA-01..02` | Fig. 7 / Fig. 8 (F1) | `CP-S1-03` (Deduplicación teléfono + 1ª resp.) | *Esp.:* Buscar cliente por `telefono` sin duplicar fila en `clientes`, insertar caso en `casos_triage` y responder por Graph API. *Obt.:* 1 cliente único, 1ª respuesta real `< 5 s`. | **PASS** | **Cumple** (`Listo`) | Aprobado `08-09-2026` |
| **`AAI-58` (`INT-HT-ADM`)** Matriz QA & Riesgos | `CA-01` | Diagrama 4+1 v1 | Auditoría documental Hito 1 | *Esp.:* Trazabilidad `HU->CA->Prueba`, matriz riesgos v1 y vistas 4+1. *Obt.:* Entregados `DISENO_4_MAS_1.md`, `MATRIZ_RIESGOS_V1.md`, `TRAZABILIDAD_PRUEBAS.md`. | **PASS** | **Cumple** (`Listo`) | Aprobado `08-09-2026` |

### 4) Review y Liberación (`Sprint 1`)
- **Fecha y Participantes:** Martes `08 de septiembre de 2026`; Carlos González Salgado, **Prof. Sarita González Catalán** y **Prof. Madrid** (`docs/ACTA_REVIEW_SPRINT_1.md`).
- **Incremento y Veredicto:** Flujo end-to-end WhatsApp -> Express/Gemini -> Supabase -> Respuesta WhatsApp **ACEPTADO** sin bugs bloqueantes en vivo.
- **Feedback y Gestión del Cambio:** Se validó la urgencia de conectar con el futuro ERP Kronos y se detectó la expiración cada `24 h` de los tokens temporales de Meta API, generando el ticket de mejora para migrar a *System User Token* permanente en el Sprint 2.
- **Versión y Enlace Verificable:** Tag Git **`v1.0.0-sprint1`** (`2026-09-09` en `https://github.com/Afkllife2/bot-triage-interchile/releases/tag/v1.0.0-sprint1`).

### 5) Retrospectiva y Cambio al Backlog (`Sprint 1`)
- **Causa de Problema de Proceso:** Se evidenciaron dos fallas tempranas de proceso: planificar funcionalidades iniciales antes del levantamiento con la contraparte real de InterChile, y perder tiempo operativo renovando credenciales temporales `24 h` de Meta y reconectando túneles locales (`docs/RETROSPECTIVA_SPRINT_1.md`).
- **Acciones Medibles, Responsables y Verificación:** (1) Exigir levantamiento formal previo con Benjamín Yáñez; (2) Configurar *System User Token* permanente (`AAI-57`, responsable Carlos, plazo Sprint 2 -> **verificado cumplido en Sprint 2**, `docs/TOKEN_RENOVACION.md`); (3) Solicitar especificaciones de API/catálogo Kronos antes de implementar validación IA (verificado en Sprint 2 con `src/kronos.js`).

### 6) Cierre (`Sprint 1`)
- **Meta Alcanzada:** **Sí (`24 / 24 SP Done` · `100%`)**.
- **Pendientes Transferidos al Sprint 2:** Memoria conversacional multi-turno, arneses anti-alucinación contra catálogo Kronos, derivación silenciosa a humano, token permanente Meta y despliegue en la nube 24/7 sin túneles efímeros.

---

## 13.2. Iteración 2 — Sprint 2: Diálogo Multi-Turno, Arneses Kronos, Dashboard y Nube 24/7 (`39 SP`)

### 1) Planificación (`Sprint 2`)
- **Periodo y Cadencia:** `24 de septiembre al 22 de octubre de 2026` (**2 semanas de desarrollo activo en Jira + receso y validación de cambio de alcance**, completando `39 SP` comprometidos).
- **Sprint Goal:** *"Evolucionar el prototipo hacia diagnóstico dinámico multi-turno con memoria conversacional, menús interactivos Meta (7 líneas incl. Arriendo), arnés determinista anti-alucinación contra catálogo Kronos, derivación silenciosa a Benjamín, Dashboard Web operativo y servicio 24/7 en Render."*
- **Historias y Refinamiento:** Se definieron 6 historias/tareas principales totalizando **`39 SP`** (`AAI-6` 8 SP, `AAI-26` 5 SP, `AAI-34` 5 SP, `AAI-55` 8 SP, `AAI-70` 5 SP y `AAI-72` 8 SP) con 3–4 criterios BDD verificables cada una (escenarios positivos, ambigüedad, marcas falsas, error/timeout de red) y **5 diagramas de flujo Mermaid/PNG dedicados** (`docs/diagramas_png/Diagrama_Flujo_HU*.png`).

### 2) Diseño y Ejecución (`Sprint 2`)
- **Backlog Inicial vs. Final y Desviaciones:** Partiendo de `34 SP` base, tras el levantamiento comercial con Benjamín se incorporó la 7.ª línea (*Arriendo*) dentro de `AAI-70` (`5 SP`), cerrando con **`39 / 39 SP` comprometidos y logrados (`100%`)**.
- **Arquitectura Modular v2 y Estados de Conversación:** Se refactorizó el sistema a arquitectura en capas (`ARQUITECTURA_V2.md`, `pg` Pool en `src/db.js` descartando ORM innecesario, `LangChain + Gemini 2.5 Flash + Zod` en `src/brain.js`). Se modelaron explícitamente:
  - **Estados y Memoria Conversacional (`HU-02`):** Retención de turnos por teléfono (`60 min` / hasta `10` mensajes), evitando repreguntas de nombre/comuna ya informadas y escalando prioridad si el cliente reporta urgencia clínica/local comercial.
  - **Derivación y Silenciamiento (`HU-06`):** Transición a `estado = 'derivado'`, bandera `requiere_humano = true`, entrega de contacto de Benjamín (`Benjamin@interchileclima.cl` / `+56 9 9440 2632`) y supresión de llamadas al LLM ante nuevos mensajes del número derivado.
  - **Arnés Determinista (`HU-18 / HU-21`):** Validación inmutable en `src/arneses.js` sanitizando marcas, tipos o repuestos inventados por IA hacia `[dato por confirmar]` con registro en `logs/alucinaciones.log`.
  - **Botones vs. Listas (`HU-20`):** Conmutación automática en `src/whatsapp.js` hacia *List Messages* al superar el límite de 3 botones de Meta Graph API (soportando las 7 líneas tras incorporar **Arriendo** por pedido de Benjamín).
- **Impedimentos Resueltos:** Modelos LLM previos tardaban `8–50 s`; el cambio empírico a `gemini-2.5-flash` con timeout de `12 s` bajó la respuesta a `~2–4 s` (`R-14`). Además, se migró de túnel local `cloudflared` hacia despliegue fijo 24/7 en **Render SSL** (`R-11`) y token permanente Meta (`R-07`).

### 3) Pruebas y *Definition of Done* (`Sprint 2`)

Se ejecutaron **24 pruebas funcionales (`CP-S2-01..24`, `PLAN_DE_PRUEBAS_SPRINT2.md`)**, **17 unitarias de arneses/reglas** y **15 de integración `Supertest`** (`34/34` Jest PASS en `8,18 s`, `0` *open handles*; `Anexo A-4`, `Anexo A-5`), verificando explícitamente memoria multi-turno, derivación silenciosa y bloqueo de respuestas no verificadas (Tabla 13).

*Tabla 13: Matriz de trazabilidad de pruebas y cumplimiento DoD — Sprint 2.*

| HU / Ticket | CA | Diagrama | Caso de Prueba | Esperado vs. Obtenido | Resultado | DoD | Review |
| --- | --- | --- | --- | --- | :---: | :---: | --- |
| **`AAI-6` (`INT-HU-02`)** Memoria Multi-turno | `CA-1..4` | `Diagrama_Flujo_HU02` | `CP-S2-01..04, 23, 24` | *Esp.:* Recordar nombre/comuna tras 4 turnos y expirar tras `60 min`. *Obt.:* Contexto conservado en IDs `48–51` y purgado tras timeout (ver Anexo A-4). | **PASS** | **Cumple** (`DONE`) | Aprobado `22-10-2026` |
| **`AAI-55` (`HU-18/21`)** Arnés Anti-Alucinación | `CA-1..4` | `Diagrama_Flujo_HU18_21` | `CP-S2-05..08`, `CI-11..12` (`test/arneses.test.js`) | *Esp.:* Pasar `Samsung` intacto; interceptar marca inventada `CoolBreeze Pro X9000` / `NanoCore Z47` sin mutar objeto original -> `[dato por confirmar]`. *Obt.:* **`13/13` PASS** (`Anexo A-5`). | **PASS** | **Cumple** (`DONE`) | Aprobado `22-10-2026` |
| **`AAI-26` (`INT-HU-06`)** Derivación + Silencio | `CA-1..4` | `Diagrama_Flujo_HU06` / Fig. 9 | `CP-S2-09..12`, `CI-09` (`interchile.test.js`) | *Esp.:* Marcar `estado='derivado'`, dar teléfono/correo de Benjamín y silenciar Gemini en turno siguiente. *Obt.:* `clientesDerivados` suprimió IA y mostró alerta Dashboard. | **PASS** | **Cumple** (`DONE`) | Aprobado `22-10-2026` |
| **`AAI-70` (`INT-HU-20`)** Menús y Arriendo | `CA-1..3` | `Diagrama_Flujo_HU20` | `CP-S2-17..19`, `CI-06..08` | *Esp.:* Conmutar 7 opciones a *List Message* (`Arriendo`) y aceptar texto libre fallback. *Obt.:* Payload interactivo Meta OK + `list_reply` procesado (`Anexo A-4`). | **PASS** | **Cumple** (`DONE`) | Aprobado `22-10-2026` |
| **`AAI-34` (`INT-HU-14`) & `AAI-72` (`TSK-02`)** | `CA-1..4` | Fig. 6 / Fig. 10 | `CP-S2-13..16, 20..22`, `CI-13..15` | *Esp.:* Cargar `47+` tickets en Dashboard filtrables por `Alta`, timeouts `8–12s`, rollback BD sin caer (`200`). *Obt.:* Render 24/7 en `+56 9 7235 2751` estable. | **PASS** | **Cumple** (`DONE`) | Aprobado `22-10-2026` |

### 4) Review y Liberación (`Sprint 2`)
- **Fecha y Participantes:** `18 y 22 de octubre de 2026` (`Acta_Sprint_Review_Sprint_2.md`, `DEFINITION_OF_DONE_SPRINT_2.md`); Carlos González, **Prof. Sarita González**, **Prof. Matías Vargas / Madrid** y **Benjamín Yáñez (InterChile)**.
- **Incremento y Feedback:** **100% Aceptado**. Benjamín validó en vivo sobre `+56 9 7235 2751` pidiendo sumar **Arriendo** y contacto directo; docencia exigió agregar reporte cuantitativo de cobertura (`--coverage`) y formalizar el plan de contingencia **`R-15`** ante demora externa de Kronos 2.0.
- **Versión Verificable:** Snapshot **`backup/pre-ramas-6cd4a78`** (`2026-10-19`, tag de respaldo pre-ramas HUs Sprint 3 en GitHub).

### 5) Retrospectiva y Cambio al Backlog (`Sprint 2`)
- **Dinámica Aplicada (Barco a Vela, Hohmann, 2006):** Ver `Anexo A-3` (`RETROSPECTIVA_SPRINT_2.md`).
- **Causas de Problemas de Proceso Identificadas:** (1) Trabajo sin rama Git individual por cada HU y ausencia de worklog/capturas granulares por subtarea en Jira; (2) Falta de reporte cuantitativo `--coverage` separado; (3) Exposición potencial ante demora externa de Kronos 2.0 (`R-15`).
- **Compromisos Medibles Verificados en Sprint 3:** `CM-01` (1 rama `feat/AAI-*` por HU + time tracking y PNG en cada subtarea Jira), `CM-02` (`npx jest --coverage` + informe separado `INFORME_DE_PRUEBAS_SPRINT_3.md`), `CM-03` (autonomía operativa Dashboard + Agenda `409` sin bloquear entregas por Kronos `R-15`), `CM-04` (actualización bibliográfica APA y riesgos vivos) — **100% verificados cumplidos en Sprint 3**.

### 6) Cierre (`Sprint 2`)
- **Meta Alcanzada:** **Sí (`39 / 39 SP Done` · `100%`)**, consolidando `63 SP` acumulados (`24 + 39`).
- **Pendientes que Pasaron al Sprint 3:** Cotizador oficial CLP/IVA + PDF, gestión de estados/visitas (`R-15`), métricas SLA, calendario Benjamín anti-topones, pruebas de concurrencia/estrés y persistencia distribuida de sesión (`DT-02`, resuelta posteriormente en cierre `v3.2.0-defensa`).

---

## 13.3. Iteración 3 — Sprint 3 y Cierre UX Productivo: PDF, Agenda `409`, SLA, Contingencia `R-15` y Verificación Final (`34 SP` + `v3.3.2-final`)

### 1) Planificación (`Sprint 3`)
- **Periodo y Cadencia:** `09 al 24 de noviembre de 2026` (**2 semanas de Sprint** en Jira + ventana de refinamiento comercial y UX pre-defensa del `25 nov` al `12 dic 2026`).
- **Sprint Goal Cuantitativo:** Consolidar el cierre operativo comercial con 4 metas medibles (`AGENTS.md`): (1) Latencia media bot **`< 4,0 s`**, (2) Efectividad arnés Kronos **`100%`**, (3) Éxito bajo estrés **`N=20 > 99%`** y (4) Generación y descarga **`100%` exitosa de cotizaciones `%PDF-1.4`**.
- **HUs, Criterios Verificables y Estimación:** `5` elementos principales totalizando **`34 SP`** descompuestos en **`16` subtareas técnicas (`AAI-86` a `AAI-105`, `48,0 h` estimadas)**: `AAI-25 [INT-HU-05]` (`8 SP`, Cotizador + PDF), `AAI-90 [INT-HU-19]` (`8 SP`, Estados/Visitas + `KRON2-152` Contingencia `R-15`), `AAI-94 [INT-HU-22]` (`5 SP`, Métricas SLA + Auditoría QA), `AAI-102 [INT-HU-23]` (`8 SP`, Agenda Benjamín) y `AAI-98 [INT-TSK-03]` (`5 SP`, Concurrencia `N=20` e Informe Formal).

### 2) Diseño y Ejecución (`Sprint 3 + Consolidación v3.3.2-final`)
- **Diagramas Formales del Incremento:** Se construyó la vista integrativa E2E (`Figura 8`), máquina de estados dual `casos_triage` / `reuniones` (`Figura 9`), esquema de 5 tablas con **RLS** y sucursal/duración (`Figura 7`) y topología física final (`Figura 10`).
- **Backlog Inicial vs. Final y Gestión de Desviaciones:**
  1. **Contingencia `R-15` Activada (`AAI-90`, `AAI-102`):** Ante la indisponibilidad externa de Kronos 2.0, se integró el adaptador `src/kronos.js` (`5 s` timeout + fallback local), el **PR `#5` de `Benjafyl` (`f911dcb`)** cumpliendo el contrato cursor `KRON2-152`, y la autogestión completa en `public/dashboard.html`.
  2. **Feedback Review Docente (`AAI-94`):** Por observación de la Prof. Sarita González (*"Benjamín no requiere ver latencias técnicas en su operación"*), se rediseñó la UI dejando en portada **exclusivamente 4 KPIs comerciales** y aislando la telemetría en el botón colapsable **`Auditoría QA (ISO 25010)`** (`ADR-06`, commit `9ea54db`). Por coherencia con ese ajuste de alcance en el tablero comercial, `AAI-94` figura `Listo` en Jira pero separada de los 4 ítems comerciales del contenedor Sprint 3 (`29 SP` + `5 SP` QA = `34 SP`).
  3. **Evolución Comercial y UX Pre-Defensa (`6bfccbc` -> `v3.3.2-final`):** Validación continua con Benjamín Yáñez y pruebas de usabilidad derivó en: carga de **34 ítems preventivos oficiales (`D01–E02`)** en `src/cotizador.js` (p. ej. Split muro `D01`: `$60.000 + $11.400 = $71.400 CLP`), regla estricta **Opción A (`null`)** en Proyectos/Instalaciones/Reparaciones/`Rooftop > 50 TR`, abandono de menús numéricos `1/2` en citas, cierre de `DT-02` (`conversaciones_bot` + `webhook_mensajes_procesados` con `RLS`), simplificación de Tickets a **4 filtros reales (`Pendientes`, `Agendados`, `Resueltos`, `Todos`)** + ingreso manual **`+ Nuevo Ticket`** (`POST /api/tickets`), almacenamiento de **sucursal y contacto propios por folio** en `casos_triage` (`20261212020000`), unificación total Agenda-Tickets con visitas multi-hora **`1h–5h`** (`duracion_bloques`, tanto Web como WhatsApp `caso_id` + desambiguación en `brain.js`), **reprogramación atómica Drag & Drop** (`FOR UPDATE 409`) y **limpieza/eliminación auditada de citas** (`DELETE /api/reuniones/:id` bloqueando activas con `400 ESTADO_NO_ELIMINABLE` y ocultando historial completado pasado del aviso semanal).
  4. **Control de Horas Real:** Las `16` subtareas registraron **`17h 15m`** efectivas en *worklog* de Jira (evidenciado en `Anexo A-1`) con `1` rama Git y captura adjunta por cada avance (`CM-01`).

### 3) Pruebas, Regresión, Concurrencia y *DoD* (`Sprint 3 + v3.3.2-final`)

La verificación integral automatizada ejecutada post-cambios sobre la versión final `v3.3.2-final` mediante `npx jest --coverage --verbose=false --runInBand --silent` certificó **`9/9` suites y `109/109` tests PASS (`0 failed`, `0 skipped`, `7,678 s` en consola Windows `Anexo A-9`)**, con cobertura global de **`90,38%` de líneas** (`87,99%` statements · `74,64%` branches · `89,75%` functions): **`100%`** en `src/metricsStore.js`, **`98,01%`** en `src/pdfGenerator.js`, **`97,59%`** en `src/arneses.js`, **`95,85%`** en `src/agenda.js`, **`92,05%`** en `src/server.js`, **`91,21%`** en `src/cotizador.js`, **`89,79%`** en `src/brain.js`, **`88,88%`** en `src/kronos.js` y **`82,80%`** en `src/db.js`.

Adicionalmente, el benchmark de carga (`docs/calidad/load-test-hito3.js`, commit `1212829`) validó **`N=50` usuarios HTTP concurrentes** (`500/500 OK`, `294,6 req/s`, **`p95 = 169,06 ms`**, descarga PDF `p95 = 122,67 ms`) y **`20/20` (`100%`)** bloqueos ante intentos de intrusión `401/403`. *(Limitación declarada con honestidad: tanto Jest como `load-test-hito3.js` ejecutan Express real pero simulan bordes externos de Gemini/Meta/Supabase; el flujo vivo real contra Supabase, Meta y Gemini se validó aparte en Render, alcanzando **`~2,67 s` promedio** en WhatsApp `+56 9 7235 2751` según `metricsStore.js`).* Durante el ciclo se detectaron y cerraron cinco defectos/mejoras críticas (`D-01` enum vacío Gemini `c7167be`; `D-02` `/reset` sin cerrar fila `en_proceso` `92eb4ff`; `D-03` orden de sugerencias horarias `04:00 AM` `1212829`; `D-04` vulnerabilidades transitivas vía `npm audit fix` bajando a `0` críticas/`0` altas + fechas hábiles dinámicas `539a45a`; y `D-05` aislamiento de `cliente_nombre`/`sucursal_*` por folio `8dcb4d3` + E.164 `+56`/internacional `f7b7469` + enlace automático WhatsApp `caso_id` & duración multi-hora), consolidados en la Tabla 14.

*Tabla 14: Matriz de trazabilidad de pruebas, concurrencia, DoD y Review — Sprint 3 y cierre v3.3.2-final.*

| HU / Ticket | CA | Diagrama | Caso de Prueba | Esperado vs. Obtenido | Resultado | DoD | Review |
| --- | --- | --- | --- | --- | :---: | :---: | --- |
| **`AAI-25` (`INT-HU-05`)** Cotizador 34 ítems & `%PDF-1.4` | `CA-1..4` | Fig. 6, Fig. 8 | `CP-HU05-01..09`, `CP-NEG-03` (`sprint3.test.js`) | *Esp.:* Calcular `D01–E02` + IVA `19%`, retornar `null` en Opción A / `[dato por confirmar]` y emitir `%PDF-1.4 < 3s`. *Obt.:* Folio `#6 D01 = $71.400 CLP` real (`Anexo A-6/A-7`), PDF unitario `< 5 ms`, carga `p95 = 122,67 ms`. | **PASS** | **Cumple** (`Listo`) | Aprobado Benjamín y Review `24-11-2026` |
| **`AAI-90` (`INT-HU-19`)** Estados, Visitas `409`, Manual & `KRON2-152` | `CA-1..4` + UX | Fig. 8, Fig. 9 | `CP-HU19-01..06`, `+ Nuevo Ticket`, sucursal por folio, sync `caso_id` (`db-contrato.test.js`, `integracion.test.js`) | *Esp.:* Token Bearer aislado (`401/503`), cursor keyset, `409` versión/visita, alta manual y sucursal independiente. *Obt.:* `14/14 db-contrato` y `16/16 integracion` PASS (`Anexo A-1/A-8`). | **PASS** | **Cumple** (`Listo`) | Aprobado `24-11` + `12-12-2026` |
| **`AAI-94` (`INT-HU-22`)** Métricas SLA & Panel QA ISO 25010 | `CA-1..4` | Fig. 6, Fig. 8 | `CP-HU22-01..10` (`hu22-metricas-sla.test.js`) | *Esp.:* Calcular SLA `< 4s`, alertar `> 4000 ms` sin cortar chat, y separar 4 KPIs Negocio de `#btn-toggle-qa`. *Obt.:* `10/10 PASS` (`100%` cob. `metricsStore.js`, `Anexo A-8d`). | **PASS** | **Cumple** (`Listo` QA) | Aprobado post-Review `24-11-2026` |
| **`AAI-102` (`INT-HU-23`)** Agenda Benjamín `409`, Multi-hora & DnD | `CA-1..4` + CA-6 | Fig. 7, Fig. 8, Fig. 9 | `CP-HU23-01..18`, rango `1–5h`, sync WA-Tickets, DnD y `DELETE` auditado (`hu23-reuniones-agenda.test.js`, `db-contrato.test.js`) | *Esp.:* L–V `09–12/14–18`, rechazar `04:00 AM`/colación (`400`), multi-hora `rowspan`, `FOR UPDATE` (`409` + 3 sugerencias) y bloqueo `DELETE` activas (`400`). *Obt.:* `18/18 PASS` (`95,85%` `agenda.js`, `#10 2h` vivo `Anexo A-8c`). | **PASS** | **Cumple** (`Listo`) | Validado `24-11` + `12-12-2026` |
| **`AAI-98` (`INT-TSK-03`)** Concurrencia `N=20`, Carga `N=50`, Regresión | `CA-1..4` | Fig. 6..10 | `N=20` WA (`sprint3.test.js`), `N=50` carga HTTP + `9/9` regresión S1–S3 | *Esp.:* `20/20` HTTP 200 sin cruce, `p95 <= 2s`, `0` críticos `npm audit`, `109/109 PASS` global. *Obt.:* `20/20` OK, `p95 = 169,06 ms`, `109/109 PASS` (`90,38%` líneas, `Anexo A-9`). | **PASS** | **Cumple** (`Listo`) | Aprobado cierre `v3.1`–`v3.3` |

### 4) Review, Aceptación y Liberación (`Sprint 3`)
- **Fecha y Participantes:** `24 de noviembre de 2026` (cierre formal S3) y validaciones comerciales `26 nov – 12 dic 2026`; **Benjamín Yáñez Lasalvia (InterChile)**, **Prof. Sarita González Catalán**, **Prof. Matías Vargas Marín** y **Carlos González Salgado**.
- **Aceptación y Feedback Aplicado:** Benjamín aprobó la estética corporativa del PDF y la interfaz simplificada en **4 filtros de Tickets** (`Pendientes`, `Agendados`, `Resueltos`, `Todos`) con **`+ Nuevo Ticket`** y **Agenda unificada L–V (`1h–4h` + Drag & Drop)**, validando las **34 tarifas (`D01–E02`)**, **Opción A**, sucursal independiente por folio (`#10 Edificio Apoquindo` en Villa Alemana `2h`) y `#6 $71.400 CLP`. Docencia validó la separación Negocio vs. Panel **Auditoría QA (ISO 25010)** y la trazabilidad completa en `INFORME_DE_PRUEBAS_SPRINT_3.md`.
- **Versiones y Enlaces Verificables:** `v3.0.0-sprint3` (`2026-11-09`), `v3.1.0-sprint3-cierre` (`2026-11-23`), `v3.2.0-defensa` (`2026-12-08`) y liberación final **`v3.3.2-final`** (`2026-12-12`, fusionada `develop` $\longrightarrow$ `main` — `Anexo A-10`).

### 5) Retrospectiva y Mejora Continua (`Sprint 3`)
- **Cumplimiento de Compromisos de Retrospectiva 2:** Se ejecutó el **100% de `CM-01` a `CM-04`** (ramas `feat/AAI-*` dedicadas, worklog + evidencias en Jira, `--coverage` al `90,38%`, contingencia `R-15` operativa e informe formal de pruebas separado). Además, se cerró `DT-02` migrando memoria conversacional y deduplicación hacia PostgreSQL con `RLS`, y el incidente real pre-defensa del `08 dic` (*pausa Supabase Free por 7 días sin uso*, `R-08`) permitió establecer un protocolo explícito de verificación `/healthz` previa a presentaciones.

### 6) Cierre (`Sprint 3`)
- **Sprint Goal Alcanzado:** **Sí (`4/4` metas cuantitativas cumplidas y superadas)**.
- **Balance de Backlog:** **`97 / 97 SP`** funcionales y técnicos del MPV implementados, testeados (`109/109 PASS`) y marcados **`Listo`** en Jira (`24` S1 + `39` S2 + `29` S3 tablero + `5` `AAI-94` QA); pendientes declarados únicamente como evolución futura (`DT-01` endpoint remoto Kronos 2.0, `DT-03` upgrade mayor a `express@5`, `DT-04` recordatorios 24 h HSM y OCR/voz).

---

# CAPÍTULO III · RESULTADOS, VALIDACIÓN INTEGRAL Y CIERRE

## 14. Cumplimiento de Objetivos Específicos (`C10`)

La Tabla 15 contrasta directamente cada Objetivo Específico SMART definido en la Sección 5.2 contra los resultados medidos al cierre (`v3.3.2-final`), las evidencias auditables en repositorio/nube y su conclusión fundamentada.

*Tabla 15: Cumplimiento cuantitativo y conclusión por cada Objetivo Específico SMART.*

| Objetivo Asociado (SMART) | Meta Acordada | Resultado Real Medido (`v3.3.2-final`) | Evidencia Verificable y Registro | Conclusión |
| --- | --- | --- | --- | :---: |
| **OE-1 · Admisión 24/7 y Triage Multi-Turno** (`CA-01`, `CA-02` · Plazo S3) | Reducir $\ge 70\%$ tiempo primera respuesta (`< 4,0 s` prom., `100%` Webhook `200`) y $\ge 95\%$ completitud en fichas cotizables. | Latencia promedio medida en vivo Render+Gemini **`~2,67 s`** (`> 99%` reducción frente a `4–12 h`); `100%` recepción `HMAC-SHA256` válida (`p95 = 239,65 ms` bajo `N=50` carga HTTP); **`100%` (`2/2`)** completitud en preventivas catalogadas (`#1/#6`) y sucursal completa en manual (`#10`) sobre muestra curada `N=5` (`#4` sanitiza equipo a `[dato por confirmar]`). | `src/metricsStore.js` (`Anexo A-8d`), `docs/calidad/load-test-report.json`, `test/interchile.test.js`, `test/memoria-persistente.test.js` y `Anexo A-6` | **Cumple** |
| **OE-2 · Arnés Anti-Alucinación Kronos** (`RT-01` · Plazo S2–S3) | Interceptar **`100%`** de marcas, tipos o repuestos inventados convirtiéndolos a `[dato por confirmar]` sin mutar objetos base. | **`100%` de entidades no catalogadas sanitizadas** en `15/15` casos automatizados (`97,59%` cobertura de líneas en `src/arneses.js`); validado en vivo con emergencia `#4` (`[dato por confirmar]`). *(Opera con catálogo local validado mientras Kronos libera URL productiva: `DT-01`)*. | `test/arneses.test.js`, `src/kronos.js` (`88,88%` lín.), `logs/alucinaciones.log`, `Anexo A-5` y `Anexo A-8` | **Cumple** *(con adaptador local `DT-01` declarado)* |
| **OE-3 · Cotizador 34 Ítems y Ficha `%PDF-1.4`** (`CA-03` · Plazo S3) | **`100%`** exactitud CLP + IVA `19%`, retorno `null` en **Opción A** y descarga PDF `< 3,0 s`. | **`100%` exactitud aritmética** en los `34` códigos `D01–E02` y `null` en proyectos/equipos por confirmar (`91,21%` líneas en `cotizador.js`); ensamblado binario `%PDF-1.4` en `< 5 ms` (`98,01%` líneas) con **`p95 = 122,67 ms`** bajo `N=50` carga HTTP (`125/125 OK`) y descarga viva `54,5 KB` (`Folio #6`). | `src/cotizador.js`, `src/pdfGenerator.js`, `test/sprint3.test.js`, `docs/defensa_evidencias/real_ficha_ticket_6.pdf` (`$71.400 CLP`), `Anexo A-7/A-8d` | **Cumple** |
| **OE-4 · Autonomía `R-15`, Agenda `409` y Calidad** (`CA-03` · Plazo S3) | `0` topones agenda (`409`), $\ge 99\%$ éxito `N=20`, `0` vulns críticas/altas y $\ge 70\%$ cobertura Jest. | **`0` topones** (`18/18 PASS` en `hu23-reuniones-agenda`, `95,85%` líneas `agenda.js`, bloqueo `FOR UPDATE` + multi-hora `1–5h` + sync WA + DnD + `DELETE` auditado); **`20/20` (`100%`)** en ráfaga WA `N=20`; **`500/500 OK`** en carga HTTP `N=50` (`p95 = 169,06 ms`); **`20/20`** ataques denegados y `0` vulns crít/altas; **`109/109 PASS` (`90,38%` líneas)**. | `test/hu23-reuniones-agenda.test.js`, `test/hu22-metricas-sla.test.js`, `test/db-contrato.test.js`, `docs/calidad/npm-audit-hito3.json`, `Anexo A-8`, `Anexo A-9` | **Cumple** |

---

## 15. Estado Final del Producto Mínimo Viable (`C11`)

Al cierre académico y comercial (`Diciembre de 2026`), el Producto Mínimo Viable se encuentra **desplegado en producción estable y verificable** bajo la versión etiquetada **`v3.3.2-final`** (`https://github.com/Afkllife2/bot-triage-interchile/releases/tag/v3.3.2-final`, rama `main` sincronizada desde `develop`), accesible públicamente vía `https://bot-triage-interchile.onrender.com/dashboard` (`/healthz` responde `200 OK`) y atendiendo el canal oficial WhatsApp Business **`+56 9 7235 2751`**.

La arquitectura productiva integra **10 módulos de aplicación** (`src/*.js` + `public/dashboard.html`) respaldados por **5 tablas en PostgreSQL (Supabase AWS `us-east-2`, `7` migraciones SQL)** (`clientes`, `casos_triage`, `reuniones`, `conversaciones_bot` [RLS], `webhook_mensajes_procesados` [RLS]). La Tabla 16 resume el estado verificado del alcance comprometido versus las capacidades parciales y deudas técnicas inventariadas.

*Tabla 16: Estado final verificado del Producto Mínimo Viable (v3.3.2-final).*

| Bloque Funcional / Componente | Estado Final Verificado | Alcance y Evidencia Real |
| --- | :---: | :--- |
| Admisión WhatsApp (`HMAC-SHA256`), Deduplicación `wamid` e Historial PostgreSQL `RLS` | **Completo** | Canal `+56 9 7235 2751` activo 24/7; cerró deuda `DT-02` migrando sesión/dedupe desde RAM a Postgres (`test/memoria-persistente.test.js`). |
| Motor Conversacional `Gemini 2.5 Flash + Zod`, Menús Meta (`7` líneas) y Handoff `HU-06` | **Completo** | Diálogo libre natural sin menús `1/2` en citas; derivación silenciosa con correo/teléfono de Benjamín. |
| Arnés Anti-Alucinaciones (`src/arneses.js`) y Cotizador `34` Ítems + `%PDF-1.4` | **Completo** | Códigos `D01–E02` + IVA `19%`, regla Opción A (`null`), tolerancia typos/BTU y PDF corporativo `< 5 ms`. |
| Contingencia `R-15`: Dashboard Web (`4 filtros` + `+ Nuevo Ticket` + QA) y Agenda L–V `1–5h` + DnD | **Completo** | Bearer auth aislada, sucursal por folio, calendario semanal con bloques multi-hora (`rowspan`), Drag & Drop atómico `409` y Panel QA ISO 25010. |
| Enlace en vivo al servidor externo ERP Kronos 2.0 (`DT-01`) | **Parcial (Desacoplado)** | Adaptador HTTP `GET /api/kronos/catalogo` (`5 s`) y API paginada `KRON2-152` implementados y cubiertos (`88,88%`); opera seguro con catálogo local. |
| Imágenes adjuntas en WhatsApp (`tiene_fotos = true`) | **Parcial** | Registra marca visual y solicita detalle por texto; **sin** visión computacional OCR sobre placas. |
| Facturación DTE SII, Pasarela Pago, Audios y Recordatorios HSM 24 h (`DT-04`) | **Excluidos (Futuro)** | Declarados explícitamente fuera de frontera del MPV desde `A2` (`docs/requerimientos.md`). |

---

## 16. Validación Integral y Aceptación Empresarial (`C12`)

### 16.1. Consolidación de Pruebas de Ingeniería y Atributos `ISO/IEC 25010`

La validación integral combinó pruebas unitarias, integración, carga concurrente, seguridad y operación real en la nube (`Anexo A-9`):
- **Mantenibilidad (`ISO/IEC 25010`):** Suite de **`9/9` archivos y `109/109` tests PASS** en `7,678 s` en Windows PowerShell (`Anexo A-9`), alcanzando **`90,38%` cobertura de líneas global** (`100%` en `metricsStore.js`, `98,01%` en `pdfGenerator.js`, `97,59%` en `arneses.js` y `95,85%` en `agenda.js`).
- **Eficiencia de Desempeño:** Bajo `N=50` usuarios HTTP concurrentes (`500` requests en `load-test-hito3.js`), el servidor Express alcanzó **`294,6 req/s` con `0%` error** y **`p95 = 169,06 ms`** (`p95 = 122,67 ms` para emisión PDF), mientras la ráfaga WhatsApp `N=20` obtuvo **`20/20` respuestas `HTTP 200`** sin mezcla de contexto y la operación viva en Render promedió **`~2,67 s` (`< 4,0 s`)**.
- **Fiabilidad y Seguridad:** **`20/20` (`100%`)** sondas de acceso sin `HMAC-SHA256` o `Bearer` rechazadas (`401/403/503`), `0` vulnerabilidades críticas ni altas en `npm audit`, `RLS` activo en tablas auxiliares de bot y `0` dobles reservas en pruebas concurrentes `FOR UPDATE` (`SQLSTATE 23505 -> 409`), incluidas citas multi-hora (`1h–5h`) y reprogramación Drag & Drop.
- **Usabilidad:** Separación explícita en `/dashboard` entre **4 KPIs comerciales** arriba, bandeja simplificada en **4 filtros (`Pendientes`, `Agendados`, `Resueltos`, `Todos`)** con `+ Nuevo Ticket` y **Panel Auditoría QA** (`#btn-toggle-qa`).

### 16.2. Validación Real con el Usuario Contraparte (Benjamín Yáñez Lasalvia)

La contraparte real de **InterChile Clima SpA** validó el funcionamiento completo del sistema en producción y solicitó los ajustes comerciales integrados en la entrega final:
1. Aprobación del formato oficial de **Ficha Técnica / Cotización `%PDF-1.4`** y carga de las **34 tarifas preventivas (`D01–E02`)** con política **Opción A** (cero montos cerrados inventados en proyectos complejos).
2. Simplificación de la interfaz administrativa en dos pestañas principales (**`Tickets (2 pend.)`** con filtros reales + **`+ Nuevo Ticket`**, y **`Agenda Benjamín (7)`** con bloques `1h–4h` y Drag & Drop) y verificación en vivo sobre **Folio `#6`** (`Split muro Daikin` -> `$71.400 CLP` en chat WhatsApp, bandeja `Todos (5)` y descarga viva `ficha-triage-6.pdf` de `54,5 KB` desde Render SSL, ver `Anexos A-6, A-7 y A-8`), junto al caso manual multi-sucursal **`#10 Edificio Apoquindo`** (`Villa Alemana · Los Salesianos 345`, bloque continuo `14:00–16:00 (2h)` el lunes `14 dic`). En la base depurada actual en Supabase (`5` folios curados `#1, #4, #6, #7, #10` + `7` reuniones comerciales activas), el **`100%` (`2/2`)** de preventivas catalogadas (`#1, #6`) emite monto CLP exacto y `#4/#7/#10` evitan al `100%` inventar tarifas cerradas fuera de catálogo.

---

## 17. Conclusiones por Objetivo y Trabajos Futuros (`C13`)

### 17.1. Conclusiones Asociadas a Objetivos y Calidad del Sistema

1. **Sobre `OE-1` (Eficiencia y Usabilidad Conversacional):** Automatizar la admisión en WhatsApp Cloud API con `Gemini 2.5 Flash`, esquema `Zod` y memoria persistente en PostgreSQL redujo la primera respuesta desde horas (`4–12 h` fuera de horario) a **`~2,67 s` promedio (`SLA < 4,0 s`)**, eliminando menús numéricos rígidos en agendamiento y estructurando solicitudes ambiguas sin perder contexto tras reinicios de contenedor (`DT-02` cerrada).
2. **Sobre `OE-2` (Fiabilidad y Seguridad Anti-Alucinaciones):** Se demostró empíricamente que desacoplar el modelo de lenguaje respecto de la validación técnica mediante un arnés determinista (`src/arneses.js`, **`97,59%`** cobertura, `15/15 PASS`) erradica la invención de marcas, equipos o repuestos en respuesta al cliente (`100%` sanitizado a `[dato por confirmar]`), respaldado por seguridad criptográfica de borde (`HMAC-SHA256`, `Bearer TRIAGE_API_TOKEN` y `0` vulnerabilidades críticas/altas en `npm audit`).
3. **Sobre `OE-3` (Exactitud Financiera y Trazabilidad Documental):** Separar la aritmética comercial del LLM en `src/cotizador.js` (`34` ítems `D01–E02` y regla **Opción A `null`**) junto con el ensamblador binario `%PDF-1.4` (`98,01%` cobertura, `< 5 ms` ensamblado, `p95 = 122,67 ms` bajo `N=50` carga) garantizó `100%` exactitud tributaria (`IVA 19%`) y viabilidad operativa en instancias económicas de `512 MB` RAM.
4. **Sobre `OE-4` (Autonomía `R-15`, Integridad ACID y Mantenibilidad):** Frente al atraso externo de Kronos 2.0 (`R-15`), el diseño modular sobre PostgreSQL (`SELECT FOR UPDATE`, índice único parcial `uq_reuniones_slot_activo`, bloques `1h–5h`, sucursal por folio, sync WhatsApp `caso_id`, `DELETE /api/reuniones/:id` auditado y concurrencia optimista `409`) junto al portal operativo separado de **Auditoría QA (ISO 25010)** entregaron autonomía total con `0` topones horarios y **`90,38%` de cobertura global de líneas (`109/109` tests PASS)**, superando ampliamente el umbral de mantenibilidad del `70%`.

### 17.2. Limitaciones y Trabajos Futuros Priorizados

- **`DT-01` — Enlace Productivo Bidireccional con ERP Kronos 2.0:** Configurar las variables `KRONOS_API_BASE_URL` y `KRONOS_CATALOGO_TOKEN` en Render apenas InterChile habilite el servidor definitivo de Kronos 2.0, activando el catálogo vivo sin cambiar código gracias al adaptador `src/kronos.js` y paginación cursor `KRON2-152`.
- **`DT-03` — Actualización Mayor a `Express 5.x` y Staging E2E Real:** Planificar migración de `express@4.22.2` a `5.x` para eliminar los `2` advisories moderados transitivos en `qs`, e incorporar un pipeline staging contra sandbox Meta real junto con política formal de privacidad y procedimiento de borrado ARCO bajo Ley N° 21.719.
- **`DT-04` — Escalabilidad Multimodal e Infraestructura:** Implementar envío de recordatorios automáticos `24 h` pre-reunión con plantillas HSM aprobadas en Meta, soporte de visión computacional/OCR acotada para placas técnicas de equipos y transcripción de audios de terreno, evaluando pasar Render a plan Starter (`USD 7/mes`) y Supabase Pro (`USD 25/mes`) al entrar en tráfico comercial intensivo para suprimir *cold starts* y auto-pausa.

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

Cada anexo posee un identificador único trazado directamente desde los capítulos de Sprint y Resultados del informe.

### Anexo A-1 — Gestión Real en Tablero Jira Software (`Sprint 3 - Hito 3`, Subtareas y Worklogs)
Consolidado de capturas reales del tablero Jira `AAI`: 4 historias comerciales en bloque Sprint 3 (`29 SP Listo`, `0` en curso/pendientes) junto al detalle de subtareas `100%` completadas con horas reales registradas (`17h 15m` worklog total) y capturas adjuntas en `AAI-90`, `AAI-98` y `AAI-102` (dejando constancia de `AAI-94` en estado `Listo` aislada como **Auditoría QA** tras Review).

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
Capturas reales en WhatsApp oficial (`+56 9 7235 2751`) acreditando retención de contexto sin repreguntar, menús interactivos y entrega de contacto directo de Benjamín Yáñez al derivar.

![Anexo A-4a: Conversación multi-turno WhatsApp con memoria](evidencias_png/Evidencia_HU02_Memoria_Multiturno_WhatsApp.png)

*Anexo A-4a: Prueba de retención de contexto multi-turno y escalamiento de urgencia en WhatsApp.*

![Anexo A-4b: Derivación a ejecutivo humano en producción](evidencias_png/Evidencia_Produccion_Numero_Oficial_Derivacion.png)

*Anexo A-4b: Entrega directa de contacto comercial de Benjamín Yáñez y silenciamiento de IA (HU-06).*

### Anexo A-5 — Evidencia del Arnés Anti-Alucinaciones Kronos (`HU-21`)
Ejecución en Jest validando `test/arneses.test.js` con intercepción de marcas/repuestos ficticios hacia `[dato por confirmar]`.

![Anexo A-5: Suite automatizada del Arnés Anti-Alucinación](defensa_evidencias/real_arneses_kronos_hu21.png)

*Anexo A-5: Ejecución real en consola Windows PowerShell de npx jest test/arneses.test.js --coverage --verbose --runInBand (15/15 PASS, verificando reemplazo a [dato por confirmar] e inmutabilidad).*

### Anexo A-6 — Conversación Real en WhatsApp Oficial con Tarifario `D01` (`Folio #6 · $71.400 CLP`)
Captura real del canal `+56 9 7235 2751` demostrando diálogo natural sin menús `1/2`, identificación de equipo *Split muro marca Daikin* en Providencia y cálculo referencial oficial (`$60.000 + $11.400 IVA = $71.400 CLP`).

![Anexo A-6: Captura real WhatsApp Folio #6 tarifa D01](defensa_evidencias/real_whatsapp_folio6.jpg)

*Anexo A-6: Atención autónoma en WhatsApp oficial aplicando tarifario D01 ($71.400 CLP c/IVA) y aviso de estimación referencial.*

### Anexo A-7 — Ficha Técnica Corporativa `%PDF-1.4` Descargada en Vivo (`Folio #6`)
Documento `%PDF-1.4` generado en memoria y descargado directamente desde producción (`GET /api/tickets/6/pdf` en Render SSL) con membrete oficial InterChile Clima SpA y desglose referencial `D01`.

![Anexo A-7: Ficha Técnica %PDF-1.4 viva Folio #6](defensa_evidencias/real_ficha_ticket_6_p1.png)

*Anexo A-7: Primera página del PDF vivo generado para Folio #6 (Neto $60.000 + IVA $11.400 = $71.400 CLP).*

### Anexo A-8 — Portal Web Operativo Render SSL: Tickets Simplificados, Agenda Multi-hora (`1–4h`) y Auditoría QA (`ISO 25010`)
Capturas reales de `https://bot-triage-interchile.onrender.com/dashboard` (`2026-12-12`, badge **`Conectado`**) mostrando los **4 KPIs comerciales** superiores, bandeja operativa simplificada (`Pendientes` / `Todos` + **`+ Nuevo Ticket`**), calendario semanal **`Agenda Benjamín`** con bloque multi-hora `#10 Edificio Apoquindo (14:00–16:00 · 2h)` y Drag & Drop, además del panel colapsable **Auditoría Técnica ISO/IEC 25010** con descarga en vivo de `ficha-triage-6.pdf` (`54,5 KB`).

![Anexo A-8a: Bandeja Operativa Pendientes y + Nuevo Ticket en Render](defensa_evidencias/real_dashboard_tickets_pendientes.png)

*Anexo A-8a: Bandeja operativa Pendientes (2) en Render SSL con prioridad Urgente (#4), Por evaluar (#7), chip directo WhatsApp y botón + Nuevo Ticket.*

![Anexo A-8b: Vista Completa Todos (5) con Tarifas CLP y Sucursal Propia](defensa_evidencias/real_dashboard_tickets.jpg)

*Anexo A-8b: Vista Todos (5) mostrando Folio #10 (Villa Alemana · Los Salesianos 345 · 2h), #6 ($71.400 CLP), #1 ($53.550 CLP) y botones de descarga PDF.*

![Anexo A-8c: Agenda Semanal de Benjamín Yáñez en Render (Semana 14–18 Dic)](defensa_evidencias/real_dashboard_agenda.png)

*Anexo A-8c: Calendario unificado Lun–Vie (39/45 bloques libres) con cita multi-hora #10 Edificio Apoquindo (rowspan 2h) y soporte Drag & Drop 409.*

![Anexo A-8d: Separación Negocio vs Panel Auditoría QA ISO 25010 y Descarga PDF Viva](defensa_evidencias/real_dashboard_qa_iso.jpg)

*Anexo A-8d: Panel colapsable de Auditoría Técnica ISO/IEC 25010 (100% Fiabilidad Arnés, 100% Trazabilidad PDF) junto a la descarga verificada ficha-triage-6.pdf.*

### Anexo A-9 — Suite Integral Jest `--coverage` (`9/9 Suites · 109/109 PASS · 90,38% Líneas`)
Captura real de consola Windows PowerShell ejecutada al cierre (`2026-12-12 21:06:57 -03:00`, `7.678 s`, `ExitCode: 0`) certificando el 100% de las pruebas unitarias, integración, contratos SQL, concurrencia `N=20`, sync WhatsApp-Tickets, multi-hora, Drag & Drop, `DELETE /api/reuniones/:id` y cobertura por archivo.

![Anexo A-9: Ejecución real Jest con cobertura 109/109 PASS](defensa_evidencias/real_jest_109_pass.png)

*Anexo A-9: Salida real de npx jest --coverage --verbose=false --runInBand --silent en consola Windows PowerShell.*

### Anexo A-10 — Etiquetas de Liberación y *Release Notes* en GitHub (`v3.2.0` .. `v3.3.2-final`)
Evidencia directa en GitHub de los tags semánticos históricos hasta la liberación final `v3.3.2-final` y registro `CHANGELOG.md`.

![Anexo A-10a: Tags formales en GitHub Releases](defensa_evidencias/real_github_tags.png)

*Anexo A-10a: Historial de tags de liberación en repositorio público GitHub (base v1.0.0 .. v3.2.0 previo a v3.3.2-final).*

![Anexo A-10b: CHANGELOG.md publicado en GitHub](defensa_evidencias/real_github_changelog.png)

*Anexo A-10b: Registro de cambios (CHANGELOG.md) en repositorio GitHub.*
