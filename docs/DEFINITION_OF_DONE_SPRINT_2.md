# DEFINITION OF DONE (DoD) — SPRINT 2
**Proyecto:** Bot Triage Inteligente y Calificación Comercial – InterChile  
**Seminario de Título:** Scrum adaptado unipersonal  
**Estudiante:** Carlos Gabriel González Salgado  
**Profesora Metodológica:** Sarita González Catalán  
**Profesor Guía Técnico:** Matías Vargas  
**Fecha de Aprobación:** 22 de Octubre de 2026  
**Versión del Incremento:** Tag `v2.0.0-sprint2`  

---

## 1. Definición Formal de Terminado (DoD)
Para que una Historia de Usuario (HU) sea declarada **Done (Finalizada / Lista)** y forme parte del incremento entregable en el Sprint 2, debe cumplir de manera estricta y verificable con las siguientes **6 condiciones de calidad**:

| N° | Criterio de Calidad (DoD) | Descripción y Alcance | Método de Verificación | Estado |
| :---: | :--- | :--- | :--- | :---: |
| **1** | **Operatividad End-to-End en la Nube** | La funcionalidad debe estar desplegada y operando de forma continua 24/7 en **Render** bajo protocolo seguro **HTTPS / SSL**, conectada al Webhook oficial de Meta WhatsApp Cloud API (`+56 9 7235 2751`) y a la base de datos Supabase, sin depender de máquinas locales ni túneles temporales. | Acceso al servicio web y ejecución de flujo real en vivo. | **CUMPLE** |
| **2** | **Criterios de Aceptación BDD Formales** | Cada HU debe contar con al menos 3 Criterios de Aceptación estructurados bajo formato BDD (*Dado que... Cuando... Entonces...*), incluyendo explícitamente escenarios de éxito, casos negativos, manejo de ambigüedad o timeouts. | Revisión formal en Jira y trazabilidad de CAs. | **CUMPLE** |
| **3** | **Suite de Pruebas Automatizadas (Unitarias e Integración)** | El código debe superar el 100% de las pruebas automatizadas con **Jest**, cubriendo lógica de arneses (`arneses.test.js`), persistencia en base de datos (`db.test.js`), motor de inferencia (`interchile.test.js`) y endpoints HTTP/Webhook (`integracion.test.js`). | Ejecución en consola: **34/34 tests PASS** (0 fallos). | **CUMPLE** |
| **4** | **Versionamiento y Flujo Git Flow** | El código debe seguir el estándar *Conventional Commits*, estructurado en ramas de feature integradas formalmente en `develop` y liberadas en `main`, contando con el tag de release **`v2.0.0-sprint2`** en GitHub. | Inspección de commits, ramas y tags en repositorio GitHub. | **CUMPLE** |
| **5** | **Persistencia e Integridad en Base de Datos** | La información generada por el bot debe almacenarse con integridad en la tabla `casos_triage` de **Supabase (PostgreSQL)**, validando tipos de datos, banderas booleanas (`requiere_humano`) y evitando inconsistencias ante caídas de red. | Consulta en Supabase Table Editor y verificación de registros reales. | **CUMPLE** |
| **6** | **Trazabilidad y Gestión de Riesgos** | Cada Criterio de Aceptación debe contar con su correspondiente subtarea y evidencia gráfica (screenshot) adjunta en Jira. Además, los riesgos identificados durante el desarrollo (incluido el riesgo **R-15** acordado con la Prof. Sarita) deben estar documentados con plan de contingencia. | Tablero Jira + Matriz de Riesgos formalizada. | **CUMPLE** |

---

## 2. Matriz de Cumplimiento de DoD por Historia de Usuario (Sprint 2)

| Historia de Usuario / Código Jira | Condición 1 (Nube) | Condición 2 (BDD) | Condición 3 (Tests) | Condición 4 (Git Flow) | Condición 5 (Supabase) | Condición 6 (Jira/Riesgo) | Veredicto DoD |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **[INT-HU-02] Diagnóstico Dinámico Multi-Turno** | Cumple | Cumple (4 CA) | Cumple | Cumple | Cumple | Cumple | **DONE** |
| **[INT-HU-06] Derivación a Humano y Silenciamiento** | Cumple | Cumple (4 CA) | Cumple | Cumple | Cumple | Cumple | **DONE** |
| **[INT-HU-14] Dashboard Web para Administradores** | Cumple | Cumple (4 CA) | Cumple | Cumple | Cumple | Cumple | **DONE** |
| **[INT-HU-18] Integración Kronos y Arneses de IA** | Cumple | Cumple (4 CA) | Cumple | Cumple | Cumple | Cumple | **DONE** |
| **[INT-HU-20] Mensajes Interactivos en WhatsApp** | Cumple | Cumple (3 CA) | Cumple | Cumple | Cumple | Cumple | **DONE** |
| **[INT-HT-CICD] Infraestructura Cloud 24/7 y Calidad** | Cumple | Cumple (3 CA) | Cumple (34 PASS) | Cumple (`v2.0.0`) | Cumple | Cumple (R-15) | **DONE** |

---

## 3. Evidencias Verificables de la Aplicación del DoD
1. **Ambiente Desplegado:** `https://bot-triage-interchile.onrender.com/dashboard`
2. **Repositorio y Releases:** GitHub Tag `v2.0.0-sprint2` en rama `main`.
3. **Reporte de Pruebas Automatizadas:** 3 suites ejecutadas, **34 tests pasados exitosamente** en Jest en 8.18s.
4. **Validación Formal:** Aprobado en la sesión de Sprint Review del 22 de Octubre de 2026.
