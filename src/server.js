const express = require('express');
const crypto = require('crypto');
const path = require('path');
const { extraerFichaTriage, estaClienteDerivado, MENSAJE_ESTATICO_DERIVADO } = require('./brain');
const db = require('./db');
const { enviarMensajeWhatsApp, enviarMensajeConBotones } = require('./whatsapp');
const { aplicarArnes } = require('./arneses'); // HU-21
const { enriquecerRespuestaConCotizacion } = require('./cotizador'); // HU-05 CA-4
const { generarFichaCotizacionPDF } = require('./pdfGenerator'); // HU-05
const {
  registrarLatencia,
  registrarGeneracionPdf,
  obtenerResumenMetricas,
} = require('./metricsStore'); // HU-22
const {
  construirMensajeReunionWhatsApp,
  construirMensajeDisponibilidadWhatsApp,
  construirDetalleModalidad,
  esConsultaDisponibilidadAgenda,
  normalizarFechaReunion,
  normalizarModalidad,
  obtenerProximosDiasDisponibles,
} = require('./agenda'); // HU-23
require('dotenv').config();

const app = express();

// Servir archivos estáticos del Dashboard (sin exponer tokens en HTML/JS)
app.use(express.static(path.join(__dirname, '..', 'public')));

// Middleware de trazabilidad segura: NUNCA registra cabeceras completas, tokens ni conversaciones (KRON2-152)
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] 🌐 ${req.method} ${req.path}`);
  next();
});

// Middleware para guardar el body "crudo" para poder validar la firma HMAC de Meta
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  },
}));

const PORT = process.env.PORT || 3000;

/**
 * Comparación en tiempo constante para evitar ataques de timing sobre el Bearer token.
 */
function safeCompareTokens(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string') return false;
  const bufA = Buffer.from(provided, 'utf8');
  const bufB = Buffer.from(expected, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * KRON2-152: Middleware de autenticación Bearer privada para rutas `/api/*`.
 * Exige `TRIAGE_API_TOKEN` distinto de los secretos de Meta/Gemini.
 */
function requireTriageAuth(req, res, next) {
  const configuredToken = (process.env.TRIAGE_API_TOKEN || '').trim();
  if (!configuredToken) {
    return res.status(503).json({
      ok: false,
      error: 'Integración de triage no configurada en el servidor',
    });
  }

  // Asegurar que el token de integración no reutilice secretos de Meta o Gemini
  if (
    (process.env.META_VERIFY_TOKEN && configuredToken === process.env.META_VERIFY_TOKEN) ||
    (process.env.META_APP_SECRET && configuredToken === process.env.META_APP_SECRET) ||
    (process.env.GEMINI_API_KEY && configuredToken === process.env.GEMINI_API_KEY)
  ) {
    return res.status(503).json({
      ok: false,
      error: 'Configuración inválida: TRIAGE_API_TOKEN debe ser exclusivo de integración',
    });
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      ok: false,
      error: 'No autorizado: se requiere credencial Bearer de integración',
    });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || !safeCompareTokens(token, configuredToken)) {
    return res.status(401).json({
      ok: false,
      error: 'No autorizado: token de integración inválido',
    });
  }

  return next();
}

// Endpoint de verificación de salud para Render / monitoreo en la nube
app.get('/healthz', (req, res) => res.status(200).send('OK'));

// Redirigir la raíz al Dashboard
app.get('/', (req, res) => res.redirect('/dashboard'));

/**
 * 1. GET /webhooks/meta
 * Verificación del webhook de Meta (WhatsApp Cloud API).
 */
app.get('/webhooks/meta', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  const metaVerifyToken = process.env.META_VERIFY_TOKEN;

  if (mode === 'subscribe' && metaVerifyToken && token === metaVerifyToken) {
    console.log('✅ Webhook de Meta verificado con éxito');
    res.status(200).send(challenge);
  } else {
    console.error('❌ Falló la verificación del Webhook de Meta');
    res.status(403).send('Token inválido');
  }
});

const WEBHOOK_DEDUPE_TTL_MS = 15 * 60 * 1000;
const WEBHOOK_DEDUPE_MAX_ENTRIES = 2000;
const webhooksRecientes = new Map();

const MENSAJES_SOPORTE_MULTIMEDIA = {
  audio: '🎙️ Recibimos tu nota de voz, pero por este canal automatizado solo procesamos texto e imágenes por ahora. Escríbenos brevemente qué equipo o servicio necesitas, la marca y tu comuna para ayudarte de inmediato.',
  voice: '🎙️ Recibimos tu nota de voz, pero por este canal automatizado solo procesamos texto e imágenes por ahora. Escríbenos brevemente qué equipo o servicio necesitas, la marca y tu comuna para ayudarte de inmediato.',
  video: '🎥 Recibimos tu video, pero por ahora este canal solo procesa texto o fotografías. Cuéntanos por escrito qué falla o servicio necesitas y tu comuna para ayudarte al tiro.',
  document: '📄 Recibimos tu documento. Si corresponde a una cotización o ficha técnica, indícanos por escrito qué equipos necesitas y tu comuna, o escríbenos directo a Benjamin@interchileclima.cl.',
  sticker: '👋 Recibimos tu mensaje. Cuéntame libremente por escrito qué servicio necesitas hoy (mantención, falla técnica, instalación, cotización o reunión con Benjamín).',
};

const TIPOS_WHATSAPP_IGNORADOS = new Set(['reaction', 'system', 'ephemeral', 'unsupported', 'order']);

/**
 * Extrae y normaliza cualquier entrada entrante desde WhatsApp Cloud API
 * (texto, botones/listas interactivas, imágenes, ubicación o multimedia).
 */
function extraerEntradaWhatsApp(waMessage) {
  if (!waMessage || typeof waMessage !== 'object') return null;

  if (waMessage.type === 'interactive') {
    const texto = waMessage.interactive?.button_reply?.title || waMessage.interactive?.list_reply?.title || '';
    return texto ? { kind: 'ai', texto, tieneFotos: false } : null;
  }

  if (waMessage.type === 'text' || waMessage.text) {
    const texto = waMessage.text?.body || '';
    return texto ? { kind: 'ai', texto, tieneFotos: false } : null;
  }

  if (waMessage.type === 'image') {
    const caption = (waMessage.image?.caption || '').trim();
    const texto = caption
      ? `${caption}\n[Nota del sistema: el cliente adjuntó una fotografía del equipo.]`
      : '[Nota del sistema: el cliente envió una fotografía de su equipo sin texto adicional. Agradécele la foto (tiene_fotos: true) y pídele brevemente qué servicio o falla presenta, su comuna y nombre si aún no los indicó.]';
    return { kind: 'ai', texto, tieneFotos: true };
  }

  if (waMessage.type === 'location') {
    const loc = waMessage.location || {};
    const desc = [loc.name, loc.address].filter(Boolean).join(', ')
      || (loc.latitude !== undefined && loc.longitude !== undefined ? `${loc.latitude}, ${loc.longitude}` : '');
    if (desc) {
      return {
        kind: 'ai',
        texto: `[Nota del sistema: el cliente compartió su ubicación en WhatsApp: ${desc}]`,
        tieneFotos: false,
      };
    }
  }

  if (TIPOS_WHATSAPP_IGNORADOS.has(waMessage.type)) {
    return null;
  }

  if (waMessage.type && MENSAJES_SOPORTE_MULTIMEDIA[waMessage.type]) {
    return { kind: 'direct_reply', mensaje: MENSAJES_SOPORTE_MULTIMEDIA[waMessage.type] };
  }

  return null;
}

/**
 * Verifica si una entrega de webhook corresponde a un reintento duplicado (`wamid` + payload).
 */
async function esWebhookDuplicado(waMessage, telefonoCliente) {
  const wamid = typeof waMessage?.id === 'string' ? waMessage.id.trim() : '';
  if (!wamid) return false;

  const huella = crypto.createHash('sha1').update(JSON.stringify(waMessage)).digest('hex').slice(0, 16);
  const clave = `${wamid}:${huella}`;
  const ahora = Date.now();

  for (const [k, exp] of webhooksRecientes.entries()) {
    if (exp <= ahora) webhooksRecientes.delete(k);
  }
  while (webhooksRecientes.size >= WEBHOOK_DEDUPE_MAX_ENTRIES) {
    const oldest = webhooksRecientes.keys().next().value;
    if (oldest === undefined) break;
    webhooksRecientes.delete(oldest);
  }

  const expLocal = webhooksRecientes.get(clave);
  if (expLocal && expLocal > ahora) {
    return true;
  }
  webhooksRecientes.set(clave, ahora + WEBHOOK_DEDUPE_TTL_MS);

  const usarBd = !process.env.JEST_WORKER_ID || process.env.ENABLE_DB_DEDUPE_IN_TEST === 'true';
  if (usarBd && typeof db.registrarMensajeWebhookSiNuevo === 'function') {
    const esNuevo = await db.registrarMensajeWebhookSiNuevo(clave, {
      wamid,
      telefono: telefonoCliente,
      ttlSegundos: Math.round(WEBHOOK_DEDUPE_TTL_MS / 1000),
    });
    if (!esNuevo) return true;
  }

  return false;
}

/**
 * Consulta en BD la disponibilidad real de Benjamín Yáñez cuando el cliente pregunta
 * por días/horarios disponibles o solicita agendar sin fecha/hora exactas.
 */
async function obtenerResumenDisponibilidadParaFicha(fichaEstructurada, textoEntrada) {
  if (!fichaEstructurada || fichaEstructurada._noPersistir || fichaEstructurada.requiere_derivacion) {
    return null;
  }
  if (fichaEstructurada.solicita_reunion && fichaEstructurada.reunion_fecha && fichaEstructurada.reunion_hora) {
    return null;
  }

  const pideDisponibilidad = Boolean(
    fichaEstructurada.consulta_disponibilidad_agenda ||
      esConsultaDisponibilidadAgenda(textoEntrada) ||
      (fichaEstructurada.solicita_reunion && (!fichaEstructurada.reunion_fecha || !fichaEstructurada.reunion_hora))
  );
  if (!pideDisponibilidad) return null;

  const fechaEspecifica = normalizarFechaReunion(fichaEstructurada.reunion_fecha || '');
  const duracionBloques = Math.min(5, Math.max(1, Number(fichaEstructurada.reunion_duracion_bloques) || 1));
  let reunionesActivas = [];

  if (typeof db.listarReuniones === 'function') {
    try {
      const listado = await db.listarReuniones(
        fechaEspecifica ? { fecha: fechaEspecifica, todos: true } : { todos: true }
      );
      if (listado && listado.ok) {
        if (Array.isArray(listado.data) && listado.data.length > 0) {
          reunionesActivas = listado.data;
        } else if (
          fechaEspecifica &&
          Array.isArray(listado.disponibilidad?.ocupados) &&
          listado.disponibilidad.ocupados.length > 0
        ) {
          reunionesActivas = listado.disponibilidad.ocupados.map((hora) => ({
            fecha_reunion: listado.disponibilidad.fecha || fechaEspecifica,
            hora_reunion: hora,
            duracion_bloques: 1,
            estado: 'confirmada',
          }));
        }
      }
    } catch (err) {
      console.warn(`⚠️ [Agenda] No se pudo consultar disponibilidad para WhatsApp: ${err.message}`);
    }
  }

  return obtenerProximosDiasDisponibles({
    reuniones: reunionesActivas,
    fechaEspecifica,
    duracionBloques,
  });
}

/**
 * 2. POST /webhooks/meta
 * Recepción de mensajes de WhatsApp con verificación obligatoria HMAC-SHA256.
 * No registra cabeceras completas, tokens ni contenido íntegro de conversaciones.
 */
app.post('/webhooks/meta', async (req, res) => {
  const startTime = Date.now();
  const signature = req.headers['x-hub-signature-256'];
  if (!signature) {
    console.warn('⚠️ Intento de acceso a webhook sin firma HMAC. Bloqueado.');
    return res.status(401).send('Firma requerida');
  }

  const metaAppSecret = process.env.META_APP_SECRET || '';
  const rawBuffer = req.rawBody || Buffer.from(JSON.stringify(req.body || {}), 'utf8');
  const expectedSignature = 'sha256=' + crypto.createHmac('sha256', metaAppSecret)
    .update(rawBuffer)
    .digest('hex');

  if (!safeCompareTokens(signature, expectedSignature)) {
    console.warn('⚠️ Intento de acceso a webhook con firma HMAC inválida. Bloqueado.');
    return res.status(403).send('Firma inválida');
  }

  const payload = req.body;

  try {
    if (payload?.entry?.[0]?.changes?.[0]?.value?.messages) {
      const waMessage = payload.entry[0].changes[0].value.messages[0];
      const contact = payload.entry[0].changes[0].value.contacts?.[0] || {};
      const telefonoCliente = contact.wa_id || waMessage?.from;

      if (telefonoCliente && await esWebhookDuplicado(waMessage, telefonoCliente)) {
        console.log(`🔁 [Webhook] Mensaje duplicado ignorado para ${telefonoCliente}`);
        return res.status(200).send('EVENT_RECEIVED');
      }

      const entrada = extraerEntradaWhatsApp(waMessage);

      if (entrada && telefonoCliente && entrada.kind === 'direct_reply') {
        const yaDerivado = typeof estaClienteDerivado === 'function'
          ? await estaClienteDerivado(telefonoCliente)
          : false;
        const msgSalida = yaDerivado
          ? (MENSAJE_ESTATICO_DERIVADO || entrada.mensaje)
          : entrada.mensaje;
        await enviarMensajeWhatsApp(telefonoCliente, msgSalida);
        registrarLatencia(Date.now() - startTime);
        return res.status(200).send('EVENT_RECEIVED');
      }

      if (entrada && entrada.kind === 'ai' && entrada.texto && telefonoCliente) {
        const fichaIA = await extraerFichaTriage(entrada.texto, telefonoCliente);
        const fichaEstructurada = fichaIA ? await aplicarArnes(fichaIA, telefonoCliente) : null;

        if (fichaEstructurada) {
          if (entrada.tieneFotos) {
            fichaEstructurada.tiene_fotos = true;
          }
          if (
            fichaEstructurada._reiniciarSesionDb &&
            typeof db.cerrarCasosEnProcesoPorTelefono === 'function'
          ) {
            await db.cerrarCasosEnProcesoPorTelefono(telefonoCliente);
          }

          let casoId = null;
          if (!fichaEstructurada._noPersistir) {
            casoId = await db.guardarCasoTriage(fichaEstructurada, telefonoCliente);
          }

          let resultadoReunion = null;
          if (
            fichaEstructurada.solicita_reunion &&
            fichaEstructurada.reunion_fecha &&
            fichaEstructurada.reunion_hora &&
            typeof db.crearReservaReunion === 'function'
          ) {
            const modalidadRes = normalizarModalidad(fichaEstructurada.reunion_modalidad, { defecto: 'Online' });
            const detalleModalidadRes = construirDetalleModalidad({
              modalidad: modalidadRes,
              detalle_modalidad: fichaEstructurada.reunion_detalle,
              direccion: fichaEstructurada.sucursal_direccion,
              comuna: fichaEstructurada.sucursal_comuna,
              usarDefectoPresencial: true,
            });
            const duracionRes = Math.min(5, Math.max(1, Number(fichaEstructurada.reunion_duracion_bloques) || 1));
            resultadoReunion = await db.crearReservaReunion({
              caso_id: casoId || null,
              cliente_nombre: fichaEstructurada.cliente_nombre || `Cliente ${telefonoCliente}`,
              telefono: telefonoCliente,
              fecha_reunion: fichaEstructurada.reunion_fecha,
              hora_reunion: fichaEstructurada.reunion_hora,
              duracion_bloques: duracionRes,
              modalidad: modalidadRes,
              detalle_modalidad: detalleModalidadRes,
              motivo: fichaEstructurada.sintoma_observacion || 'Reunión comercial con Benjamín Yáñez',
              origen: 'whatsapp',
            });
          }

          if (fichaEstructurada.respuesta_cliente || resultadoReunion) {
            let mensajeFinal = enriquecerRespuestaConCotizacion(
              fichaEstructurada.respuesta_cliente || '',
              fichaEstructurada,
              casoId
            );
            if (resultadoReunion) {
              mensajeFinal = construirMensajeReunionWhatsApp(mensajeFinal, resultadoReunion, {
                fecha: fichaEstructurada.reunion_fecha,
                hora: fichaEstructurada.reunion_hora,
                duracion_bloques: Math.min(5, Math.max(1, Number(fichaEstructurada.reunion_duracion_bloques) || 1)),
                modalidad: normalizarModalidad(fichaEstructurada.reunion_modalidad, { defecto: 'Online' }),
              });
            }
            const resumenDisponibilidad = !resultadoReunion
              ? await obtenerResumenDisponibilidadParaFicha(fichaEstructurada, entrada.texto)
              : null;
            if (resumenDisponibilidad) {
              const modalidadDisp = normalizarModalidad(fichaEstructurada.reunion_modalidad, {
                estricto: true,
                defecto: 'No especificada',
              }) || 'No especificada';
              const necesitaDireccionPresencial = !String(
                fichaEstructurada.reunion_detalle || fichaEstructurada.sucursal_direccion || ''
              ).trim();
              mensajeFinal = construirMensajeDisponibilidadWhatsApp(mensajeFinal, resumenDisponibilidad, {
                modalidad: modalidadDisp,
                duracion_bloques: Math.min(5, Math.max(1, Number(fichaEstructurada.reunion_duracion_bloques) || 1)),
                necesitaDireccionPresencial,
              });
            }
            if (fichaEstructurada.requiere_derivacion) {
              await enviarMensajeWhatsApp(telefonoCliente, mensajeFinal);
            } else if (
              (!resultadoReunion || resultadoReunion.ok) &&
              !resumenDisponibilidad &&
              fichaEstructurada.opciones_botones &&
              fichaEstructurada.opciones_botones.length > 0
            ) {
              await enviarMensajeConBotones(
                telefonoCliente,
                mensajeFinal,
                fichaEstructurada.opciones_botones
              );
            } else {
              await enviarMensajeWhatsApp(telefonoCliente, mensajeFinal);
            }
          }
        }
        registrarLatencia(Date.now() - startTime);
      }
    }

    res.status(200).send('EVENT_RECEIVED');
  } catch (error) {
    console.error('❌ Error procesando evento de WhatsApp:', error.message);
    res.status(500).send('Internal Server Error');
  }
});

/**
 * 3. GET /api/tickets
 * Listado paginado y autenticado de tickets normalizados (KRON2-152 + HU-14).
 * Soporta `limit` (1–50) y `cursor` estable (`updated_at+id`), devolviendo `{ ok, data, nextCursor }`.
 */
app.get('/api/tickets', requireTriageAuth, async (req, res) => {
  try {
    let limit = 50;
    if (req.query.limit !== undefined) {
      const parsed = Number(req.query.limit);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) {
        return res.status(400).json({
          ok: false,
          error: 'El parámetro limit debe ser un entero entre 1 y 50',
        });
      }
      limit = parsed;
    }

    const cursor = req.query.cursor ? String(req.query.cursor) : null;
    if (cursor && typeof db.decodeCursor === 'function' && !db.decodeCursor(cursor)) {
      return res.status(400).json({
        ok: false,
        error: 'El parámetro cursor tiene un formato inválido',
      });
    }

    if (typeof db.getTicketsPaginados === 'function') {
      const page = await db.getTicketsPaginados({ limit, cursor });
      return res.status(200).json({
        ok: true,
        data: page.data,
        nextCursor: page.nextCursor ?? null,
      });
    }

    const tickets = await db.getTicketsDashboard(limit);
    return res.status(200).json({
      ok: true,
      data: tickets,
      nextCursor: null,
    });
  } catch (error) {
    console.error('❌ Error en GET /api/tickets:', error.message);
    return res.status(500).json({ ok: false, error: 'Error al obtener tickets' });
  }
});

/**
 * 3B. POST /api/tickets
 * Crea manualmente un ticket comercial/técnico desde Dashboard (llamada telefónica),
 * calculando estimación referencial D01–E02 y validando catálogo Kronos.
 */
app.post('/api/tickets', requireTriageAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const fichaBase = {
      tipo_solicitud: body.tipo_solicitud || body.motivo_principal || 'Mantención',
      equipo_tipo: body.equipo_tipo || '',
      equipo_marca: body.equipo_marca || '',
      equipo_capacidad: body.equipo_capacidad || '',
      cantidad_equipos: body.cantidad_equipos,
      subtipo_mantencion: body.subtipo_mantencion || '',
      sintoma_observacion: body.sintoma_observacion || '',
      prioridad: body.prioridad || body.prioridad_sugerida || 'Normal',
    };
    const fichaArnes = body.equipo_marca
      ? await aplicarArnes(fichaBase, String(body.telefono || 'dashboard'))
      : fichaBase;

    const resultado = await db.crearTicketManual({
      ...body,
      tipo_solicitud: fichaArnes.tipo_solicitud,
      equipo_tipo: fichaArnes.equipo_tipo,
      equipo_marca: fichaArnes.equipo_marca,
      catalogo_verificado: Boolean(fichaArnes.catalogo_verificado),
    });

    if (!resultado.ok) {
      return res.status(resultado.status || 400).json({
        ok: false,
        error: resultado.message,
        code: resultado.error,
      });
    }
    return res.status(201).json({ ok: true, data: resultado.data });
  } catch (error) {
    console.error('❌ Error en POST /api/tickets:', error.message);
    return res.status(500).json({ ok: false, error: 'Error al crear ticket manual' });
  }
});

/**
 * 4. GET /api/tickets/:id
 * Detalle autenticado de un ticket normalizado (KRON2-152).
 */
app.get('/api/tickets/:id', requireTriageAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: 'ID de ticket inválido' });
    }

    const ticket = await db.getTicketById(id);
    if (!ticket) {
      return res.status(404).json({ ok: false, error: 'Ticket no encontrado' });
    }

    return res.status(200).json({ ok: true, data: ticket });
  } catch (error) {
    console.error('❌ Error en GET /api/tickets/:id:', error.message);
    return res.status(500).json({ ok: false, error: 'Error al obtener el detalle del ticket' });
  }
});

/**
 * 5. PATCH /api/tickets/:id
 * Actualización autenticada de estado y fecha_visita con control de concurrencia (KRON2-152 + HU-19).
 */
app.patch('/api/tickets/:id', requireTriageAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: 'ID de ticket inválido' });
    }

    const {
      estado,
      fecha_visita,
      duracion_bloques,
      detalle_modalidad,
      tecnico_asignado,
      validar_horario_benjamin,
      expected_updated_at,
      expectedUpdatedAt,
      updated_at,
    } = req.body || {};

    const resultado = await db.actualizarEstadoTicket(id, {
      estado,
      fecha_visita,
      duracion_bloques,
      detalle_modalidad,
      tecnico_asignado,
      validar_horario_benjamin: Boolean(validar_horario_benjamin),
      expected_updated_at: expected_updated_at || expectedUpdatedAt || updated_at,
    });

    if (!resultado.ok) {
      return res.status(resultado.status || 400).json({
        ok: false,
        error: resultado.message,
        code: resultado.error,
        ...(resultado.current ? { current: resultado.current } : {}),
      });
    }

    return res.status(200).json({ ok: true, data: resultado.data });
  } catch (error) {
    console.error('❌ Error en PATCH /api/tickets/:id:', error.message);
    return res.status(500).json({ ok: false, error: 'Error al actualizar el ticket' });
  }
});

/**
 * 6. GET /api/tickets/:id/pdf
 * Descarga autenticada de Ficha Técnica y Borrador de Cotización en PDF (HU-05 + HU-19).
 */
app.get('/api/tickets/:id/pdf', requireTriageAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: 'ID de ticket inválido' });
    }

    const ticket = await db.getTicketById(id);
    if (!ticket) {
      return res.status(404).json({ ok: false, error: 'Ticket no encontrado' });
    }

    const pdfBuffer = generarFichaCotizacionPDF(ticket);
    registrarGeneracionPdf(true);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="ficha-triage-${ticket.id}.pdf"`);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(pdfBuffer);
  } catch (error) {
    registrarGeneracionPdf(false);
    console.error('❌ Error en GET /api/tickets/:id/pdf:', error.message);
    return res.status(500).json({ ok: false, error: 'Error al generar el PDF del ticket' });
  }
});

/**
 * 7. GET /api/metricas
 * Endpoint autenticado de métricas de calidad, latencia SLA y efectividad del arnés (HU-22).
 */
app.get('/api/metricas', requireTriageAuth, async (req, res) => {
  try {
    const tickets = typeof db.getTicketsDashboard === 'function'
      ? await db.getTicketsDashboard(50)
      : [];
    const resumen = obtenerResumenMetricas(tickets);
    return res.status(200).json({ ok: true, data: resumen });
  } catch (error) {
    console.error('❌ Error en GET /api/metricas:', error.message);
    return res.status(500).json({ ok: false, error: 'Error al obtener métricas' });
  }
});

/**
 * 7B. GET /api/reuniones
 * Lista las reuniones programadas con Benjamín Yáñez y bloques disponibles del día (HU-23 / AAI-102 CA-2, CA-4).
 */
app.get('/api/reuniones', requireTriageAuth, async (req, res) => {
  try {
    const incluirCanceladas = req.query.incluir_canceladas === 'true';
    const todos = req.query.todos === 'true';
    const resultado = await db.listarReuniones({
      fecha: req.query.fecha,
      incluirCanceladas,
      todos,
    });
    if (!resultado.ok) {
      return res.status(resultado.status || 400).json({ ok: false, error: resultado.message });
    }
    return res.status(200).json({
      ok: true,
      data: resultado.data,
      disponibilidad: resultado.disponibilidad,
    });
  } catch (error) {
    console.error('❌ Error en GET /api/reuniones:', error.message);
    return res.status(500).json({ ok: false, error: 'Error al consultar calendario de reuniones' });
  }
});

/**
 * 7C. POST /api/reuniones
 * Crea una reserva de reunión con Benjamín Yáñez previniendo topones horarios con HTTP 409 (CA-1..CA-3).
 */
app.post('/api/reuniones', requireTriageAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const resultado = await db.crearReservaReunion({
      ...body,
      origen: body.origen === 'whatsapp' ? 'whatsapp' : 'dashboard',
    });
    if (!resultado.ok) {
      return res.status(resultado.status || 400).json({
        ok: false,
        error: resultado.message,
        ...(resultado.codigo ? { codigo: resultado.codigo } : {}),
        ...(resultado.sugerencias ? { sugerencias: resultado.sugerencias } : {}),
        ...(resultado.proximo_dia_habil ? { proximo_dia_habil: resultado.proximo_dia_habil } : {}),
      });
    }
    return res.status(201).json({ ok: true, data: resultado.data });
  } catch (error) {
    console.error('❌ Error en POST /api/reuniones:', error.message);
    return res.status(500).json({ ok: false, error: 'Error al registrar la reunión' });
  }
});

/**
 * 7D. PATCH /api/reuniones/:id
 * Actualiza el estado de una reunión con Benjamín (confirmada, reagendada, cancelada, completada).
 */
app.patch('/api/reuniones/:id', requireTriageAuth, async (req, res) => {
  try {
    const resultado = await db.actualizarEstadoReunion(req.params.id, req.body || {});
    if (!resultado.ok) {
      return res.status(resultado.status || 400).json({
        ok: false,
        error: resultado.message,
        ...(resultado.codigo ? { codigo: resultado.codigo } : {}),
        ...(resultado.sugerencias ? { sugerencias: resultado.sugerencias } : {}),
      });
    }
    return res.status(200).json({ ok: true, data: resultado.data });
  } catch (error) {
    console.error('❌ Error en PATCH /api/reuniones/:id:', error.message);
    return res.status(500).json({ ok: false, error: 'Error al actualizar la reunión' });
  }
});

/**
 * 7E. DELETE /api/reuniones/:id
 * Elimina definitivamente una reunión cancelada o completada histórica.
 */
app.delete('/api/reuniones/:id', requireTriageAuth, async (req, res) => {
  try {
    const resultado = await db.eliminarReunion(req.params.id);
    if (!resultado.ok) {
      return res.status(resultado.status || 400).json({
        ok: false,
        error: resultado.message,
        ...(resultado.codigo ? { codigo: resultado.codigo } : {}),
      });
    }
    return res.status(200).json({ ok: true, data: resultado.data });
  } catch (error) {
    console.error('❌ Error en DELETE /api/reuniones/:id:', error.message);
    return res.status(500).json({ ok: false, error: 'Error al eliminar la reunión' });
  }
});

/**
 * 8. GET /dashboard
 * Sirve el Panel de Control web para demostración académica (exige token en memoria del operador, sin token embebido).
 */
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'dashboard.html'));
});

/**
 * HU-16 CA-4: Manejador global de errores de Express.
 */
app.use((err, req, res, next) => {
  console.error('🛑 [HU-16 CA-4] Error global capturado:', {
    timestamp: new Date().toISOString(),
    method: req.method,
    path: req.path,
    message: err.message,
  });

  if (res.headersSent) return next(err);

  if (req.path === '/webhooks/meta') {
    return res.status(200).send('EVENT_RECEIVED');
  }
  return res.status(500).json({ ok: false, error: 'Error interno del servidor' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Servidor Webhook corriendo en el puerto ${PORT}`);
    console.log(`📊 Dashboard disponible en: http://localhost:${PORT}/dashboard`);
  });
}

module.exports = app;
