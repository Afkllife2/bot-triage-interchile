# Especificación Técnica y Funcional de Integración: Módulo Bot Triage IA para Sistema ERP Kronos

**Empresa:** InterChile Climatización  
**Autor / Proponente:** Carlos Gabriel González Salgado  
**Destinatario:** Benjamín (Gerencia InterChile) y Equipo de Desarrollo ERP Kronos  
**Fecha:** Noviembre 2026  
**Versión del Módulo:** `v2.0.0` / `v3.0.0-sprint3` (En Producción 24/7)  
**Repositorio Oficial:** `https://github.com/Afkllife2/bot-triage-interchile`  
**URL Servicio Activo:** `https://bot-triage-interchile.onrender.com/dashboard`  
**Número WhatsApp Oficial:** `+56 9 7235 2751`

---

## 1. Resumen Ejecutivo del Módulo (¿Qué es y qué hace?)

El **Bot Triage Comercial y Técnico de InterChile** es un módulo autónomo de atención, pre-diagnóstico técnico y calificación comercial conectado al canal oficial de **WhatsApp Business Cloud API** de InterChile.

Su propósito dentro del ecosistema **Kronos** es automatizar el *intake* (recepción de solicitudes 24/7), eliminando los cuellos de botella en la atención inicial y entregando al equipo técnico y comercial fichas estructuradas, validadas contra el catálogo de la empresa y priorizadas según criticidad.

### Capacidades Principales del Módulo:
1. **Recepción e Interacción en WhatsApp Oficial (24/7):** Presenta menús interactivos oficiales (*Botones Rápidos* y *Listas Desplegables*) con las 7 líneas de negocio de InterChile: *Falla Técnica, Mantención, Instalación, Cotización, Proyecto Comercial, Arriendo y Otra Consulta*.
2. **Diagnóstico Dinámico Multi-Turno con Memoria:** Mantiene el contexto de la conversación por cliente (vía número de teléfono), recopilando nombre/empresa, comuna/sucursal, dirección, tipo de equipo, marca/modelo y síntoma sin repetir preguntas ya respondidas.
3. **Arnés Determinista Anti-Alucinaciones (Validación con Catálogo Kronos):** Antes de guardar un caso o responder al cliente, intercepta la salida de la IA y verifica que la marca, modelo, tipo de equipo y repuesto existan en el catálogo de Kronos. Si detecta un modelo o repuesto inexistente, lo sanitiza automáticamente como `[dato por confirmar]` y registra un log de auditoría.
4. **Pre-Calificación Comercial y Derivación Inteligente (Human Handoff):** Si el cliente solicita un Proyecto Comercial o pide hablar con un ejecutivo humano, el bot recopila el contexto mínimo, marca el caso como `derivado` (`requiere_humano: true`), entrega el contacto directo de Benjamín y **silencia automáticamente la IA** para esa sesión para no interferir con la atención humana.
5. **Borrador de Cotización y Ficha Técnica en PDF:** Calcula valores referenciales según reglas de negocio de InterChile y emite un documento PDF descargable por cada ticket.

---

## 2. Arquitectura Técnica del Módulo

| Capa | Tecnología / Servicio | Rol dentro del Módulo |
| :--- | :--- | :--- |
| **Canal de Mensajería** | Meta WhatsApp Cloud API (`v21.0`) | Recepción de mensajes de texto e interactivos (`button_reply`, `list_reply`) vía Webhook seguro con validación criptográfica **HMAC-SHA256**. |
| **Backend / Orquestador** | Node.js + Express (`src/server.js`) | Servidor HTTP desplegado 24/7 con HTTPS/SSL en Render. Expone el Webhook de Meta y la API REST de integración para Kronos y el Dashboard. |
| **Motor de IA** | Google Gemini 2.5 Flash + LangChain + Zod (`src/brain.js`) | Extracción semántica estructurada con esquema estricto (`FichaTriage`), memoria conversacional por teléfono y timeout de seguridad (12s). |
| **Arnés y Conector Kronos** | `src/arneses.js` + `src/kronos.js` | Capa de validación determinista contra catálogo de equipos/repuestos de InterChile con tolerancia a fallos (timeout 5s y fallback seguro). |
| **Persistencia de Datos** | Supabase / PostgreSQL (`src/db.js`) | Almacenamiento relacional en tablas `clientes` y `casos_triage` con estrategia *upsert* sobre casos activos (`en_proceso`). |
| **Interfaz / API Operativa** | Dashboard Web + API REST (`public/dashboard.html`) | Panel de control en tiempo real para visualizar tickets, filtrar urgencias/derivados, cambiar estados, agendar visitas y descargar PDFs. |

---

## 3. Modelo de Datos y Estructura del Ticket (Para Sincronización con Kronos)

Cada ticket procesado por el bot genera y actualiza un registro estructurado con el siguiente esquema JSON/SQL (tabla `casos_triage` vinculada a `clientes`):

```json
{
  "id": 94,
  "created_at": "2026-10-26T23:37:00Z",
  "telefono": "56964361272",
  "cliente_nombre": "Clínica Las Condes - Carlos",
  "sucursal_comuna": "Las Condes",
  "sucursal_direccion": "Av. Estoril 450",
  "motivo_principal": "Falla Técnica",
  "equipo_tipo": "Split",
  "equipo_marca": "Samsung WindFree",
  "sintoma_observacion": "Equipo no enfría y presenta goteo en sala de atención",
  "prioridad_sugerida": "Alta",
  "disponibilidad_cliente": "Lunes a Viernes 09:00 a 18:00",
  "tiene_fotos": false,
  "requiere_humano": true,
  "estado": "derivado",
  "fecha_visita": "2026-11-12 10:00",
  "cotizacion_neto": 65000,
  "cotizacion_iva": 12350,
  "cotizacion_total": 77350
}
```

---

## 4. Contrato de Integración API (Cómo se conecta con Kronos)

El módulo está diseñado de forma desacoplada para integrarse con **Kronos** en dos direcciones:

### A. Consumo de Tickets desde Kronos (Bot ➡️ Kronos)
El desarrollador de Kronos puede consumir o embeber directamente los siguientes endpoints REST expuestos por el módulo:

1. **`GET /api/tickets`**
   * **Descripción:** Retorna los últimos 50 tickets de triage ordenados por fecha de creación descendente, incluyendo los datos del cliente (`nombre`, `telefono`), equipo validado, prioridad y estado.
2. **`PATCH /api/tickets/:id`**
   * **Descripción:** Permite que Kronos (o el Dashboard) actualice el estado del ticket (`en_proceso`, `derivado`, `agendado`, `resuelto`) y asigne fecha de visita técnica (`fecha_visita`).
3. **`GET /api/tickets/:id/pdf`**
   * **Descripción:** Genera y descarga en tiempo real el archivo PDF con la Ficha Técnica de Triage y el Borrador de Cotización del ticket.
4. **`GET /api/metricas`**
   * **Descripción:** Entrega indicadores operativos en vivo (latencia promedio en ms, cumplimiento de SLA $< 4.0\text{ s}$, alucinaciones interceptadas por el arnés y total de cotizaciones emitidas).

### B. Consulta de Catálogo e Inventario (Kronos ➡️ Bot en `src/kronos.js`)
El archivo `src/kronos.js` actúa como adaptador (Adapter Pattern) hacia el inventario de Kronos mediante 3 funciones asíncronas:
* `validarMarca(marca)` ➡️ Verifica existencia de marca y modelo en catálogo Kronos.
* `validarTipoEquipo(tipo)` ➡️ Verifica tipo/capacidad de equipo (`Split`, `Cassette`, `Chiller`, `VRV`, etc.).
* `validarRepuesto(repuesto)` ➡️ Verifica existencia del repuesto o insumo (`compresor`, `placa pcb`, `r410a`, etc.).
* **Requerimiento para el desarrollador de Kronos:** Exponer un endpoint de lectura `GET /api/kronos/catalogo` (o vista en BD compartida) que devuelva las listas activas de marcas, modelos, tipos de equipo y repuestos para que `src/kronos.js` sincronice el catálogo real. Si el endpoint de Kronos tarda más de 5 segundos, el bot aplica automáticamente su catálogo caché de respaldo sin interrumpir la conversación de WhatsApp.

---

## 5. Plantilla Lista para Copiar y Pegar en el Jira de Kronos

*(El equipo de desarrollo de Kronos puede copiar este bloque directamente para crear la Épica / Historia de integración en su tablero de Jira):*

> **Título en Jira Kronos:** `[KRONOS-BOT] Integración de Módulo Bot Triage IA (WhatsApp) y Sincronización de Tickets/Catálogo`
>
> **Descripción (Historia de Usuario):**  
> **Como** operador administrativo y comercial de Kronos en InterChile,  
> **Quiero** recibir automáticamente en Kronos los tickets de triage, pre-diagnósticos técnicos y pre-cotizaciones capturados por el Bot de WhatsApp, así como proveer el catálogo actualizado de equipos y repuestos,  
> **Para** centralizar en Kronos todas las emergencias y solicitudes comerciales que ingresan 24/7 por WhatsApp sin doble digitación manual.
>
> **Tareas Técnicas de Integración en Kronos:**
> 1. **Sincronización de Catálogo (`GET /api/kronos/catalogo`):** Habilitar endpoint o acceso de lectura a las tablas de Marcas, Modelos, Tipos de Equipo y Repuestos de Kronos para alimentar el arnés validador del Bot (`src/kronos.js`).
> 2. **Ingesta / Visualización de Tickets (`GET /api/tickets` y `PATCH /api/tickets/:id`):** Conectar el módulo de tickets de Kronos con la tabla `casos_triage` (Supabase) o consumir la API REST del Bot para listar casos entrantes, cambiar estados (`en_proceso`, `derivado`, `agendado`, `resuelto`) y visualizar alertas de prioridad Alta.
> 3. **Descarga de Ficha y Pre-Cotización PDF (`GET /api/tickets/:id/pdf`):** Habilitar botón en la vista del ticket en Kronos para descargar el documento PDF generado por el bot.
