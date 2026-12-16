ACTA DE SPRINT REVIEW Y VALIDACIÓN DEL INCREMENTO
Seminario de Título – Scrum adaptado unipersonal

| Propósito: guiar al PO/stakeholder en la revisión del incremento desplegado, comprobar el cumplimiento de las Historias de Usuario mediante sus Criterios de Aceptación y verificar las condiciones del Definition of Done (DoD). Las observaciones obtenidas constituyen entradas para la Gestión del Cambio y el Refinamiento del Product Backlog. |

1. Identificación de la Review
| Estudiante | Carlos Gabriel González Salgado | Proyecto | Bot Triage Inteligente - InterChile |
| Sprint | Sprint _2__ | Fecha de Review | 22 de Octubre de 2026 |
| Sprint Goal | Evolucionar el núcleo funcional hacia una plataforma operativa en la nube 24/7 con IA generativa (Gemini 2.5 Flash), validación de equipos y repuestos contra catálogo ERP (Kronos) mediante arneses deterministas, derivación a ejecutivo humano con silenciamiento automático, menús interactivos en WhatsApp y visibilidad operativa centralizada mediante un Dashboard Web para administradores. | Ambiente / URL de despliegue | Webhook y Servicio Web en producción continua 24/7 en Render con SSL (https://bot-triage-interchile.onrender.com/) — Meta WhatsApp Cloud API (Número Oficial de Producción: +56 9 7235 2751) — Base de datos Postgres en Supabase. |
| PO / Stakeholder | Sarita González Catalán (Profesora de Seminario de Título) | Cargo / unidad | Profesora metodológica — Universidad Andrés Bello |
| Profesor/a metodológico | Sarita González Catalán | Profesor/a técnico | Matías Vargas |

2. Alcance del incremento presentado
Describa brevemente qué debía entregar el Sprint y qué funcionalidades/HU forman parte del incremento disponible para revisión.
El Sprint 2 comprometió la evolución del MVP hacia una solución robusta y comercialmente apta para producción, entregando 5 Historias de Usuario core y 1 Historia Técnica transversal, sumando un total de 39 Story Points:
• [INT-HU-02] Diagnóstico Dinámico Multi-Turno y Ficha Avanzada (8 SP): Capacidad del bot para sostener un diálogo guiado recopilando síntomas, marca, modelo y precalificación de proyectos comerciales mediante memoria conversacional en Supabase.
• [INT-HU-06] Derivación a Humano y Silenciamiento del Bot (5 SP): Detección inmediata de frustración o solicitud explícita de ejecutivo, marcando el ticket en base de datos (requiere_humano: true, estado: 'derivado') y silenciando las respuestas automáticas de IA.
• [INT-HU-14] Dashboard Web para Administradores de InterChile (8 SP): Interfaz web administrativa responsive en tiempo real que lista los últimos 50 tickets, resalta urgencias en rojo, filtra casos derivados y permite actualización asíncrona.
• [INT-HU-18] Integración con Sistema Kronos y Arneses de Validación (8 SP): Módulo de conexión con inventario ERP Kronos y arnés de validación determinista que detecta alucinaciones de repuestos/equipos, sanitizando datos con la alerta [dato por confirmar].
• [INT-HU-20] Mensajes Interactivos en WhatsApp (Listas y Botones) (5 SP): Implementación de mensajes interactivos oficiales (list_reply y botones) para categorización instantánea y libre de ambigüedad, con soporte de fallback para texto libre.
• [INT-HT-CICD] Infraestructura Cloud 24/7, Calidad y Git Flow (5 SP): Despliegue permanente en Render sin dependencia de túneles locales, suite de pruebas automatizadas con Jest (34/34 PASS) y versionamiento con Git Flow bajo tag v2.0.0-sprint2.

3. Validación de Historias de Usuario y Criterios de Aceptación
El PO/stakeholder debe comprobar el comportamiento del incremento utilizando los criterios definidos antes del desarrollo. La validación se realiza por criterio, no mediante una aprobación general de la HU.
| HU | CA | Criterio de aceptación | Acción / condición de prueba | Resultado observado | Validación | Observación del stakeholder |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| HU-02 | CA-1 | (Seguimiento Contextual) Dado un reporte técnico incompleto, Cuando la IA procesa el mensaje, Entonces formula preguntas de seguimiento coherentes manteniendo el contexto. | Se envió: "Mi equipo no enfría bien" por WhatsApp. | El bot repreguntó por el tipo de equipo, marca y síntomas específicos manteniendo el contexto del turno anterior. | ☑ Cumple ☐ Parcial ☐ No cumple | Se validó la fluidez multi-turno de la conversación. |
| HU-02 | CA-2 | (Límite y Derivación por Ambigüedad) Dado que el cliente envía respuestas confusas por 3 turnos, Cuando el bot detecta persistencia en ambigüedad, Entonces deriva automáticamente a humano. | Se enviaron 3 mensajes confusos y sin sentido consecutivos. | El bot detuvo las repreguntas, marcó el caso como derivado y notificó la transferencia a un ejecutivo. | ☑ Cumple ☐ Parcial ☐ No cumple | Evita que el usuario quede atrapado en un loop infinito. |
| HU-02 | CA-3 | (Ficha Completa) Dado que el cliente entrega los datos clave, Cuando la IA los recopila, Entonces genera la ficha estructurada con motivo, síntomas y prioridad estimada. | Flujo de triage completado con descripción de síntomas y modelo. | JSON estructurado generado con todos los atributos técnicos y persistido en BD. | ☑ Cumple ☐ Parcial ☐ No cumple | Esquema de datos validado en base de datos. |
| HU-02 | CA-4 | (Precalificación Comercial) Dado un requerimiento de cotización o proyecto, Cuando la IA detecta la intención, Entonces realiza preguntas de perfilamiento de negocio. | Se envió solicitud de instalación de climatización para oficinas. | Bot perfiló metros cuadrados, tipo de recinto y catalogó como oportunidad comercial. | ☑ Cumple ☐ Parcial ☐ No cumple | Flujo comercial alineado a los requerimientos del Product Owner. |
| HU-06 | CA-1 | (Detección Explícita) Dado que el cliente escribe frases como "quiero hablar con un humano", Cuando el bot analiza el texto, Entonces reconoce la intención y confirma la escalada sin más preguntas. | Se envió mensaje: "Por favor comunícame con una persona real". | Bot reconoció la intención, respondió empáticamente confirmando el contacto de un ejecutivo y cesó preguntas. | ☑ Cumple ☐ Parcial ☐ No cumple | Respuesta empática inmediata sin insistir en preguntas técnicas. |
| HU-06 | CA-2 | (Actualización de Estado en BD) Dado que se detecta derivación, Cuando el sistema procesa el evento, Entonces el ticket en Supabase se actualiza con requiere_humano: true y estado: 'derivado'. | Verificación directa en base de datos tras la escalada. | Fila actualizada en Supabase en menos de 2 segundos con las banderas correspondientes. | ☑ Cumple ☐ Parcial ☐ No cumple | Persistencia inmediata en BD verificada. |
| HU-06 | CA-3 | (Silencio del Bot tras Derivar) Dado que un ticket está marcado como derivado, Cuando el cliente envía nuevos mensajes, Entonces el bot no genera diagnósticos de IA adicionales. | Se enviaron mensajes adicionales posteriores a la derivación. | El bot no ejecutó llamadas a Gemini; devolvió únicamente confirmación estática de espera. | ☑ Cumple ☐ Parcial ☐ No cumple | Garantiza el traspaso limpio hacia el agente humano. |
| HU-06 | CA-4 | (Visibilidad en Dashboard) Dado un caso derivado, Cuando se consulta el Dashboard, Entonces el ticket aparece destacado visualmente con etiqueta roja de atención. | Inspección de la interfaz web en tiempo real. | El caso se renderizó con badge rojo "Requiere Atención" y botón de contacto. | ☑ Cumple ☐ Parcial ☐ No cumple | Permite acción rápida del equipo de soporte. |
| HU-14 | CA-1 | (Tabla de 50 Tickets) Dado que el admin ingresa al Dashboard, Cuando la interfaz carga, Entonces muestra tabla con últimos 50 tickets con fecha, teléfono, equipo, síntoma, prioridad y estado. | Acceso vía browser a https://bot-triage-interchile.onrender.com/. | Tabla renderizada con 50 registros reales, formato responsivo y columnas correctas. | ☑ Cumple ☐ Parcial ☐ No cumple | Visualización clara y legible. |
| HU-14 | CA-2 | (Resaltado de Prioridad Alta) Dado que un ticket tiene prioridad Alta, Cuando se visualiza la tabla, Entonces esa fila se destaca visualmente en rojo o alerta. | Revisión visual de tickets con urgencia alta. | Filas con prioridad Alta coloreadas en rojo suave con badges distintivos de alerta. | ☑ Cumple ☐ Parcial ☐ No cumple | Facilita la priorización visual inmediata. |
| HU-14 | CA-3 | (Filtro de Derivación Humana) Dado que hay tickets derivados, Cuando se activa el filtro correspondiente, Entonces la tabla aísla únicamente los casos que requieren ejecutivo. | Clic en el botón/filtro "Requieren Atención". | La tabla filtró instantáneamente mostrando solo los tickets con requiere_humano: true. | ☑ Cumple ☐ Parcial ☐ No cumple | Filtro operativo validado. |
| HU-14 | CA-4 | (Actualización Asíncrona) Dado que ingresa un nuevo ticket, Cuando el admin presiona "Actualizar", Entonces la tabla recarga los datos vía fetch sin refrescar la página. | Ingreso de ticket vía bot y clic en botón "Actualizar" en dashboard. | Nuevos tickets incorporados asíncronamente en el DOM sin pérdida de estado. | ☑ Cumple ☐ Parcial ☐ No cumple | Actualización suave sin recargar el navegador. |
| HU-18 | CA-1 | (Validación Exitosa en Catálogo) Dado que la IA genera un diagnóstico con equipo existente en Kronos, Cuando se consulta el módulo, Entonces incluye kronos_validado: true. | Consulta con modelo y marca reales del catálogo InterChile. | Retorno validado con flag kronos_validado: true en la ficha técnica. | ☑ Cumple ☐ Parcial ☐ No cumple | Integración funcional con el catálogo de equipos. |
| HU-18 | CA-2 | (Detección de Alucinación y Sanitización) Dado un modelo o repuesto inexistente, Cuando el Arnés intercepta la salida, Entonces sustituye el dato por [dato por confirmar], loguea alerta y marca revisión. | Envío de equipo inexistente (Split Samsung SuperFrio X99). | Arnés determinista interceptó el modelo ficticio, inyectó [dato por confirmar] y marcó revisión manual. | ☑ Cumple ☐ Parcial ☐ No cumple | Solución robusta anti-alucinaciones validada en vivo. |
| HU-18 | CA-3 | (Tolerancia a Fallo de Kronos) Dado que el servicio Kronos supera los 5 segundos de timeout, Cuando se detecta la demora, Entonces emite respuesta de contingencia sin bloquearse. | Simulación de retardo de red > 5s en llamada a Kronos. | Bot continuó el flujo sin caerse, informando que el stock será validado por un ejecutivo. | ☑ Cumple ☐ Parcial ☐ No cumple | Resiliencia ante caídas de servicios externos. |
| HU-18 | CA-4 | (Trazabilidad de Discrepancias) Dado que el arnés detecta discrepancia, Cuando se persiste la ficha, Entonces se guardan las alertas para auditoría. | Verificación de logs y campos en Supabase tras activación de arnés. | Campos de alerta y flags de inconsistencia almacenados correctamente en base de datos. | ☑ Cumple ☐ Parcial ☐ No cumple | Trazabilidad completa de discrepancias. |
| HU-20 | CA-1 | (Menú Interactivo en WhatsApp) Dado que el usuario inicia la interacción, Cuando el bot responde, Entonces despliega un menú interactivo oficial con las opciones de servicio. | Envío de saludo inicial por WhatsApp. | Cliente recibió mensaje interactivo con lista desplegable estructurada de servicios. | ☑ Cumple ☐ Parcial ☐ No cumple | Menú oficial desplegado exitosamente en el cliente. |
| HU-20 | CA-2 | (Procesamiento de Selección) Dado que el cliente presiona una opción del menú, Cuando el Webhook recibe el evento interactivo, Entonces clasifica el motivo directamente en el JSON sin IA. | Clic en opción "Falla Técnica Climatización". | Webhook extrajo el ID interactivo y asignó el motivo al instante con 0% de error y sin consumir tokens de IA. | ☑ Cumple ☐ Parcial ☐ No cumple | Cero ambigüedad en el intake inicial. |
| HU-20 | CA-3 | (Fallback a Texto Libre) Dado que el cliente prefiere escribir texto en vez de usar el menú, Cuando el webhook recibe texto plano, Entonces continúa el flujo sin bloquearse. | El cliente ignoró el menú y escribió "Se paró la máquina central". | El sistema detectó payload de texto y continuó el flujo de diagnóstico dinámico normalmente. | ☑ Cumple ☐ Parcial ☐ No cumple | Experiencia fluida para usuarios no habituados a botones. |

4. Resultado consolidado por Historia de Usuario
| HU | CA cumplidos / total | Resultado de pruebas | Cumple DoD | Resultado de Review |
| :--- | :---: | :---: | :---: | :--- |
| HU-02__ | _4_/_4__ | ☑ PASS ☐ Con fallas | ☑ Sí ☐ No | ☑ Aceptada ☐ Con observaciones ☐ No aceptada |
| HU-06__ | _4_/_4__ | ☑ PASS ☐ Con fallas | ☑ Sí ☐ No | ☑ Aceptada ☐ Con observaciones ☐ No aceptada |
| HU-14__ | _4_/_4__ | ☑ PASS ☐ Con fallas | ☑ Sí ☐ No | ☑ Aceptada ☐ Con observaciones ☐ No aceptada |
| HU-18__ | _4_/_4__ | ☑ PASS ☐ Con fallas | ☑ Sí ☐ No | ☑ Aceptada ☐ Con observaciones ☐ No aceptada |
| HU-20__ | _3_/_3__ | ☑ PASS ☐ Con fallas | ☑ Sí ☐ No | ☑ Aceptada ☐ Con observaciones ☐ No aceptada |
| HT-CICD_ | _3_/_3__ | ☑ PASS ☐ Con fallas | ☑ Sí ☐ No | ☑ Aceptada ☐ Con observaciones ☐ No aceptada |

5. Verificación del Definition of Done (DoD)
Transcriba los aspectos del DoD definido al inicio del Sprint. No agregue condiciones nuevas al momento de la Review.
| N° | Aspecto del DoD definido para el Sprint | Cumple | Evidencia | Observación |
| :-: | :--- | :---: | :--- | :--- |
| 1 | Funcionalidad implementada y operativa end-to-end en la nube | ☑ Sí ☐ No | Despliegue en Render 24/7 con SSL y Supabase. Demo en vivo funcional. | Sin dependencia de máquinas locales ni ngrok/cloudflared. |
| 2 | Mínimo 3 Criterios de Aceptación BDD por HU con casos negativos | ☑ Sí ☐ No | Criterios en Jira (HU-02: 4 CA, HU-06: 4 CA, HU-14: 4 CA, HU-18: 4 CA, HU-20: 3 CA). | Casos negativos, timeouts y fallbacks formalmente testeados. |
| 3 | Suite de pruebas automatizadas ejecutadas y aprobadas | ☑ Sí ☐ No | 3 suites de Jest ejecutadas con 34/34 tests PASS (100% de éxito). | Evidencias adjuntas por subtarea en Jira. |
| 4 | Código commiteado en repositorio GitHub con Git Flow | ☑ Sí ☐ No | Historial de commits en GitHub bajo estándar Conventional Commits + Tag v2.0.0-sprint2. | Ramas integradas formalmente en develop y main. |
| 5 | Datos persistidos correctamente con integridad referencial | ☑ Sí ☐ No | Registros verificados en tabla casos_triage de Supabase con campos de derivación y arnés. | Flags booleanos y campos JSON validados. |
| 6 | Gestión de riesgos documentada y actualizada | ☑ Sí ☐ No | Matriz de Riesgos formalizada con riesgo R-15 incorporado según feedback previo de Prof. Sarita. | Plan de contingencia estructurado ante demoras en API Kronos. |

6. Validación del Sprint Goal
| Campo | Detalle |
| :--- | :--- |
| Resultado del Sprint Goal | ☑ Cumplido   ☐ Parcialmente cumplido   ☐ No cumplido |
| Justificación basada en HU, CA y DoD | Se implementaron e integraron exitosamente las 5 Historias de Usuario de negocio y la Historia Técnica comprometidas, alcanzando el 100% de los 39 Story Points planificados. El sistema opera de forma continua en producción en Render 24/7, cuenta con control determinista de alucinaciones (Arnés Kronos), derivación empática a humanos con silenciamiento de IA, menús interactivos en WhatsApp y visibilidad operacional en tiempo real mediante Dashboard Web. La suite de pruebas automatizadas certifica 34/34 tests PASS. |
| Incremento disponible y desplegado | ☑ Sí   ☐ No |
| Observación general del PO/stakeholder | El incremento demuestra una notable madurez técnica y funcional. Se valora especialmente la implementación de arneses deterministas para resolver el riesgo de alucinación y la incorporación del Dashboard Web operativo, lo que permite a InterChile supervisar la operación en tiempo real. |

7. Hallazgos de la Review
Registre todo hallazgo que deba ser analizado posteriormente en el refinamiento. No todo hallazgo corresponde a una nueva HU.
| ID | Origen / HU-CA | Hallazgo u observación | Clasificación | Prioridad sugerida | Decisión pendiente |
| :-: | :--- | :--- | :---: | :---: | :--- |
| H-05 | HU-18 / Arneses | En el diseño inicial se propuso forzar 2 reintentos de IA ante alucinación; sin embargo, esto duplicaba el tiempo de respuesta arriesgando el timeout de 15s de Meta. | ☑ Mejora ☐ Defecto ☐ Cambio | ☑ Alta ☐ Media ☐ Baja | Resuelto: Se implementó sanitización determinista inmediata ([dato por confirmar]) y log de auditoría, reduciendo el overhead a menos de 1 segundo. |
| H-06 | HU-20 / WhatsApp | Meta Cloud API limita los botones interactivos de respuesta rápida a máximo 3. InterChile posee 7 líneas de servicio técnico y comercial. | ☑ Mejora ☐ Defecto ☐ Cambio | ☑ Alta ☐ Media ☐ Baja | Resuelto: Se adoptó un menú interactivo tipo Lista Desplegable (list_reply), permitiendo hasta 10 opciones ordenadas con botón de fallback para texto libre. |
| H-07 | Arquitectura / Gemini | Latencia inicial en modelos complejos superaba los 8s en algunas peticiones multi-turno. | ☑ Mejora ☐ Defecto ☐ Cambio | ☑ Alta ☐ Media ☐ Baja | Resuelto: Migración a Gemini 2.5 Flash con timeout estricto de 12s, logrando tiempos de inferencia entre 2.5 y 4.0 segundos en la nube. |
| H-08 | Feedback Prof. Sarita (R-15) | Necesidad de formalizar un plan de contingencia ante posibles demoras del proveedor del ERP Kronos en entregar sus credenciales de API. | ☑ Nueva necesidad ☐ Mejora | ☑ Alta ☐ Media ☐ Baja | Resuelto: Incorporación formal del riesgo R-15 en la matriz de riesgos y diseño de plataforma autónoma de agendamiento como contingencia para el Sprint 3. |

8. Entrada a Gestión del Cambio y Refinamiento
Esta sección registra la derivación de los hallazgos. La decisión definitiva y la actualización del Product Backlog se documentan en la Minuta de Refinamiento / Registro de Cambios.
| Hallazgo | Acción propuesta | Elemento afectado | Referencia Jira | Derivar a refinamiento |
| :---: | :--- | :--- | :---: | :---: |
| H-05 | Extender la base de conocimiento del arnés para incluir compatibilidad de marcas de climatización multivariable. | Módulo src/arneses.js | INT-HU-22 | ☑ Sí ☐ No |
| H-06 | Permitir sub-menús interactivos para selección de sucursales o regiones geográficas de atención. | Módulo src/server.js | INT-HU-23 | ☑ Sí ☐ No |
| H-07 | Generación automatizada de reportes de diagnóstico en PDF y pre-cotizaciones descargables. | Integración PDF / Email | INT-HU-24 | ☑ Sí ☐ No |
| H-08 | Conexión definitiva con API Kronos o entrega de la plataforma web autónoma de agendamiento para clientes (Plan de Contingencia R-15). | Módulo src/kronos.js | INT-HU-18 / R-15 | ☑ Sí ☐ No |

9. Conclusión de la Review
El incremento del Sprint 2 fue presentado y validado en su totalidad mediante una demostración operativa en vivo en ambiente de producción en la nube.
El sistema cumple satisfactoriamente con todos los Criterios de Aceptación de las 5 Historias de Usuario comprometidas y satisface plenamente las 6 condiciones del Definition of Done. Se verificó en tiempo real la recepción y procesamiento de mensajes interactivos en WhatsApp, la memoria conversacional multi-turno, el correcto funcionamiento del arnés de validación que protege contra alucinaciones de repuestos no catalogados, la derivación empática a ejecutivos con silenciamiento del bot y la actualización en vivo del Dashboard Web administrativo en Render.
Las sugerencias metodológicas planteadas por la Profesora Sarita en la sesión de revisión fueron cabalmente integradas en la matriz de riesgos formal (R-15 con plan de contingencia) y en la granularidad de los criterios de aceptación. El proyecto se encuentra en un estado óptimo de madurez y estabilidad técnica para iniciar el Sprint 3 (Cierre de Título, Pruebas de Carga y Entrega de Portafolio).

10. Constancia de participación y validación
Las firmas dejan constancia de la realización de la Sprint Review y de las observaciones registradas. La evaluación técnica del desarrollo corresponde a la rúbrica definida por el profesor responsable de dicha dimensión.
| Nombre | Rol | Firma / Fecha |
| :--- | :--- | :--- |
| Carlos Gabriel González Salgado | Estudiante / Developer | Carlos González · 22/10/2026 |
| Sarita González Catalán | PO / Stakeholder / Prof. Metodológica | |
| Matías Vargas | Profesor/a seguimiento técnico | |
