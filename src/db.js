const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const { calcularCotizacionBorrador, normalizarCantidadEquipos } = require('./cotizador');
const {
  ESTADOS_REUNION_VALIDOS,
  fechaHoyChile,
  timestampAFechaHoraChile,
  fechaHoraChileAIsoUTC,
  normalizarFechaReunion,
  normalizarHoraReunion,
  normalizarDuracionBloques,
  normalizarModalidad,
  construirDetalleModalidad,
  validarDetalleModalidad,
  validarReglaHorarioBenjamin,
  calcularDisponibilidadDia,
  sugerirHorariosCercanos,
} = require('./agenda');
require('dotenv').config();

// ============================================================
// 🛡️ HU-16 CA-2: Logger de errores a archivo local (sin secretos)
// ============================================================
const LOG_PATH = path.join(__dirname, '..', 'logs', 'error.log');

function logError(context, error) {
  const entry = {
    timestamp: new Date().toISOString(),
    context,
    message: error.message,
  };
  const line = JSON.stringify(entry) + '\n';
  fs.mkdirSync(path.dirname(LOG_PATH), { recursive: true });
  fs.appendFile(LOG_PATH, line, (err) => {
    if (err) console.error('⚠️ No se pudo escribir en error.log:', err.message);
  });
  console.error(`❌ [${context}]`, error.message);
}

// Configuración del Pool de PostgreSQL conectado a Supabase
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 8000,
  idleTimeoutMillis: 30000,
});

const ESTADOS_VALIDOS = new Set(['en_proceso', 'derivado', 'agendado', 'resuelto']);
const TECNICOS_INTERCHILE = [
  { nombre: 'Diego Osorio', zona: 'Santiago' },
  { nombre: 'Esteban Pérez', zona: 'Santiago' },
  { nombre: 'Miguel Quesada', zona: 'Temuco' },
  { nombre: 'Carlos Cayunao', zona: 'Temuco' },
];

let schemaEnsured = false;
let reunionesSchemaEnsured = false;
let botStateSchemaEnsured = false;

/**
 * Asegura de forma idempotente las columnas de Sprint 3 y KRON2-152 en `casos_triage`.
 */
async function ensureSchema(client) {
  if (schemaEnsured) return;
  await client.query(`
    ALTER TABLE casos_triage
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      ADD COLUMN IF NOT EXISTS fecha_visita TIMESTAMPTZ NULL,
      ADD COLUMN IF NOT EXISTS cotizacion_neto INTEGER NULL,
      ADD COLUMN IF NOT EXISTS cotizacion_iva INTEGER NULL,
      ADD COLUMN IF NOT EXISTS cotizacion_total INTEGER NULL,
      ADD COLUMN IF NOT EXISTS catalogo_verificado BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS cantidad_equipos INTEGER DEFAULT 1,
      ADD COLUMN IF NOT EXISTS equipo_capacidad TEXT NULL,
      ADD COLUMN IF NOT EXISTS subtipo_mantencion TEXT NULL,
      ADD COLUMN IF NOT EXISTS cliente_nombre TEXT NULL,
      ADD COLUMN IF NOT EXISTS sucursal_comuna TEXT NULL,
      ADD COLUMN IF NOT EXISTS sucursal_direccion TEXT NULL,
      ADD COLUMN IF NOT EXISTS tecnico_asignado TEXT NULL;
  `);
  schemaEnsured = true;
}

/**
 * Asegura las tablas de memoria conversacional persistente y deduplicación de webhooks
 * en `public` con Row-Level Security (RLS) activado para aislarlas de Data API pública.
 */
async function ensureBotStateSchema(client) {
  if (botStateSchemaEnsured) return;
  await client.query(`
    CREATE TABLE IF NOT EXISTS public.conversaciones_bot (
      telefono TEXT PRIMARY KEY,
      mensajes JSONB NOT NULL DEFAULT '[]'::jsonb,
      derivado BOOLEAN NOT NULL DEFAULT FALSE,
      ultima_actividad TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    ALTER TABLE public.conversaciones_bot ENABLE ROW LEVEL SECURITY;
    CREATE INDEX IF NOT EXISTS idx_conversaciones_bot_ultima_actividad
      ON public.conversaciones_bot (ultima_actividad DESC);

    CREATE TABLE IF NOT EXISTS public.webhook_mensajes_procesados (
      clave_dedupe TEXT PRIMARY KEY,
      wamid TEXT NOT NULL,
      telefono TEXT NULL,
      recibido_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      expira_at TIMESTAMPTZ NOT NULL DEFAULT (CURRENT_TIMESTAMP + INTERVAL '15 minutes')
    );
    ALTER TABLE public.webhook_mensajes_procesados ENABLE ROW LEVEL SECURITY;
    CREATE INDEX IF NOT EXISTS idx_webhook_mensajes_expira_at
      ON public.webhook_mensajes_procesados (expira_at);
  `);
  botStateSchemaEnsured = true;
}

/**
 * Asegura de forma idempotente la tabla `reuniones` y su índice anti-topones ([INT-HU-23]).
 */
async function ensureReunionesSchema(client) {
  if (reunionesSchemaEnsured) return;
  await client.query(`
    CREATE TABLE IF NOT EXISTS public.reuniones (
      id SERIAL PRIMARY KEY,
      cliente_id INTEGER NULL REFERENCES public.clientes(id) ON DELETE SET NULL,
      caso_id INTEGER NULL REFERENCES public.casos_triage(id) ON DELETE SET NULL,
      cliente_nombre VARCHAR(255) NOT NULL,
      telefono VARCHAR(30) NULL,
      fecha_reunion DATE NOT NULL,
      hora_reunion VARCHAR(5) NOT NULL,
      modalidad VARCHAR(30) NOT NULL CHECK (modalidad IN ('Presencial', 'Online')),
      detalle_modalidad TEXT NULL,
      motivo TEXT NOT NULL DEFAULT 'Evaluación comercial con Benjamín Yáñez',
      origen VARCHAR(30) NOT NULL DEFAULT 'dashboard' CHECK (origen IN ('whatsapp', 'dashboard')),
      estado VARCHAR(30) NOT NULL DEFAULT 'ingresada' CHECK (estado IN ('ingresada', 'confirmada', 'reagendada', 'cancelada', 'completada')),
      duracion_bloques INTEGER NOT NULL DEFAULT 1 CHECK (duracion_bloques BETWEEN 1 AND 5),
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    ALTER TABLE public.reuniones
      ADD COLUMN IF NOT EXISTS detalle_modalidad TEXT NULL,
      ADD COLUMN IF NOT EXISTS caso_id INTEGER NULL REFERENCES public.casos_triage(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS duracion_bloques INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE public.reuniones DROP CONSTRAINT IF EXISTS reuniones_duracion_bloques_check;
    ALTER TABLE public.reuniones ADD CONSTRAINT reuniones_duracion_bloques_check
      CHECK (duracion_bloques BETWEEN 1 AND 5);
    ALTER TABLE public.reuniones DROP CONSTRAINT IF EXISTS reuniones_estado_check;
    ALTER TABLE public.reuniones ADD CONSTRAINT reuniones_estado_check
      CHECK (estado IN ('ingresada', 'confirmada', 'reagendada', 'cancelada', 'completada'));
    ALTER TABLE public.reuniones ALTER COLUMN estado SET DEFAULT 'ingresada';
    CREATE UNIQUE INDEX IF NOT EXISTS uq_reuniones_slot_activo
      ON public.reuniones (fecha_reunion, hora_reunion)
      WHERE estado <> 'cancelada';
    CREATE UNIQUE INDEX IF NOT EXISTS uq_reuniones_caso_activo
      ON public.reuniones (caso_id)
      WHERE caso_id IS NOT NULL AND estado <> 'cancelada';
    CREATE INDEX IF NOT EXISTS idx_reuniones_fecha_hora
      ON public.reuniones (fecha_reunion ASC, hora_reunion ASC);
    CREATE INDEX IF NOT EXISTS idx_reuniones_cliente_id
      ON public.reuniones (cliente_id);
  `);
  reunionesSchemaEnsured = true;
}

/**
 * Normaliza una fila de base de datos al contrato cerrado de KRON2-152 y Sprint 3.
 * Campos ausentes quedan en `null`, nunca inferidos ni inventados.
 */
function normalizarTicketRow(row) {
  if (!row) return null;
  const createdIso = row.created_at ? new Date(row.created_at).toISOString() : null;
  const updatedIso = row.updated_at ? new Date(row.updated_at).toISOString() : createdIso;
  const clienteNombre = row.cliente_nombre ?? row.nombre_completo ?? null;

  return {
    id: Number(row.id),
    created_at: createdIso,
    updated_at: updatedIso,
    cliente_nombre: clienteNombre || null,
    nombre_completo: clienteNombre || null,
    telefono: row.telefono ?? null,
    sucursal_comuna: row.sucursal_comuna ?? row.comuna ?? null,
    sucursal_direccion: row.sucursal_direccion ?? row.direccion ?? null,
    motivo_principal: row.motivo_principal ?? null,
    equipo_tipo: row.equipo_tipo ?? null,
    equipo_marca: row.equipo_marca ?? null,
    sintoma_observacion: row.sintoma_observacion ?? null,
    prioridad_sugerida: row.prioridad_sugerida ?? 'Normal',
    requiere_humano: Boolean(row.requiere_humano),
    estado: row.estado ?? 'en_proceso',
    fecha_visita: row.fecha_visita ? new Date(row.fecha_visita).toISOString() : null,
    cotizacion_neto: typeof row.cotizacion_neto === 'number' ? row.cotizacion_neto : null,
    cotizacion_iva: typeof row.cotizacion_iva === 'number' ? row.cotizacion_iva : null,
    cotizacion_total: typeof row.cotizacion_total === 'number' ? row.cotizacion_total : null,
    catalogo_verificado: Boolean(row.catalogo_verificado),
    ...(Number(row.cantidad_equipos) > 1 ? { cantidad_equipos: Number(row.cantidad_equipos) } : {}),
    ...(row.equipo_capacidad ? { equipo_capacidad: row.equipo_capacidad } : {}),
    ...(row.subtipo_mantencion && row.subtipo_mantencion !== 'No especificado'
      ? { subtipo_mantencion: row.subtipo_mantencion }
      : {}),
    ...(row.tecnico_asignado ? { tecnico_asignado: row.tecnico_asignado } : {}),
  };
}

/**
 * Codifica un cursor estable basado en `updated_at` + `id`.
 */
function encodeCursor(updatedAtIso, id) {
  if (!updatedAtIso || id === undefined || id === null) return null;
  return Buffer.from(`${updatedAtIso}|${id}`, 'utf8').toString('base64url');
}

/**
 * Decodifica un cursor (`base64url` o texto `iso|id` / `iso+id`).
 * @returns {{ updatedAt: string, id: number } | null}
 */
function decodeCursor(cursorStr) {
  if (!cursorStr || typeof cursorStr !== 'string') return null;
  let raw = cursorStr.trim();
  if (!raw.includes('|') && !raw.includes('+')) {
    try {
      raw = Buffer.from(raw, 'base64url').toString('utf8');
    } catch {
      return null;
    }
  }
  const sep = raw.includes('|') ? '|' : '+';
  const lastIdx = raw.lastIndexOf(sep);
  if (lastIdx <= 0) return null;
  const tsPart = raw.slice(0, lastIdx);
  const idPart = Number(raw.slice(lastIdx + 1));
  const parsedDate = new Date(tsPart);
  if (Number.isNaN(parsedDate.getTime()) || !Number.isInteger(idPart) || idPart <= 0) {
    return null;
  }
  // PostgreSQL compara el cursor con precisión de microsegundos.
  return { updatedAt: tsPart, id: idPart };
}

function limpiarTextoCampo(val) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\x00-\x1F\x7F\uFFFD]/g, '').trim();
}

async function resolverOCrearClienteTx(client, { telefono, nombre, comuna, direccion, esProyecto = false }) {
  const resCliente = await client.query(
    'SELECT id FROM clientes WHERE telefono = $1 LIMIT 1',
    [telefono]
  );
  if (resCliente.rows.length > 0) {
    const clientId = resCliente.rows[0].id;
    if (nombre) {
      await client.query(
        `UPDATE clientes SET nombre_completo = $1
         WHERE id = $2 AND (
           nombre_completo IS NULL
           OR nombre_completo = ''
           OR nombre_completo ~ '[\\x00-\\x1F]'
           OR strpos(nombre_completo, chr(65533)) > 0
         )`,
        [nombre, clientId]
      );
    }
    if (comuna) {
      await client.query(
        `UPDATE clientes SET comuna = $1
         WHERE id = $2 AND (comuna IS NULL OR comuna = '')`,
        [comuna, clientId]
      );
    }
    if (direccion) {
      await client.query(
        `UPDATE clientes SET direccion = $1
         WHERE id = $2 AND (direccion IS NULL OR direccion = '')`,
        [direccion, clientId]
      );
    }
    if (esProyecto && nombre) {
      await client.query(
        `UPDATE clientes SET empresa = $1
         WHERE id = $2 AND (empresa IS NULL OR empresa = '')`,
        [nombre, clientId]
      );
    }
    return clientId;
  }

  const insertCliente = await client.query(
    'INSERT INTO clientes (telefono, nombre_completo, empresa, comuna, direccion) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    [
      telefono,
      nombre || null,
      esProyecto ? (nombre || null) : null,
      comuna || null,
      direccion || null,
    ]
  );
  return insertCliente.rows[0].id;
}

/**
 * Guarda o actualiza una ficha de Triage generada por la IA en Supabase.
 * Si el cliente ya tiene un caso 'en_proceso' reciente (últimos 60 min), lo actualiza
 * in-place preservando `created_at` inmutable y actualizando `updated_at`.
 */
async function guardarCasoTriage(ficha, telefonoCliente) {
  let client;
  try {
    client = await pool.connect();
    await ensureSchema(client);
    await client.query('BEGIN');

    // 1. Verificar si el cliente existe, si no, insertarlo
    const clientId = await resolverOCrearClienteTx(client, {
      telefono: telefonoCliente,
      nombre: ficha.cliente_nombre,
      comuna: ficha.sucursal_comuna,
      direccion: ficha.sucursal_direccion,
      esProyecto: ficha.tipo_solicitud === 'Proyecto Comercial',
    });

    const estadoCaso = ficha.requiere_derivacion ? 'derivado' : 'en_proceso';
    const cantidadEquipos = normalizarCantidadEquipos(ficha.cantidad_equipos);
    const equipoCapacidad =
      typeof ficha.equipo_capacidad === 'string' && ficha.equipo_capacidad.trim()
        ? ficha.equipo_capacidad.trim()
        : null;
    const subtipoMantencion =
      typeof ficha.subtipo_mantencion === 'string' && ficha.subtipo_mantencion.trim()
        ? ficha.subtipo_mantencion.trim()
        : null;

    // Calcular borrador de cotización referencial (HU-05 / AAI-25)
    const cotizacion = calcularCotizacionBorrador({
      tipo_solicitud: ficha.tipo_solicitud,
      equipo_tipo: ficha.equipo_tipo,
      equipo_capacidad: equipoCapacidad,
      subtipo_mantencion: subtipoMantencion,
      sintoma_observacion: ficha.sintoma_observacion || '',
      equipo_marca: ficha.equipo_marca,
      prioridad: ficha.prioridad,
      cantidad_equipos: cantidadEquipos,
    });
    const cotNeto = cotizacion ? cotizacion.subtotal_neto : null;
    const cotIva = cotizacion ? cotizacion.iva : null;
    const cotTotal = cotizacion ? cotizacion.total_clp : null;
    const catalogoVerificado = Boolean(ficha.catalogo_verificado);

    // 2. Buscar si ya existe un caso activo 'en_proceso' de los últimos 60 min
    const resCasoActivo = await client.query(
      `SELECT id FROM casos_triage
       WHERE cliente_id = $1
         AND estado = 'en_proceso'
         AND created_at > NOW() - INTERVAL '60 minutes'
       ORDER BY id DESC
       LIMIT 1`,
      [clientId]
    );

    let casoId;
    if (resCasoActivo.rows.length > 0) {
      const idExistente = resCasoActivo.rows[0].id;
      // KRON2-152: created_at es INMUTABLE; solo se actualiza updated_at
      const updateCaso = `
        UPDATE casos_triage
        SET motivo_principal = COALESCE(NULLIF($1, 'Otra Consulta'), motivo_principal, $1),
            equipo_tipo = COALESCE(NULLIF($2, ''), equipo_tipo),
            equipo_marca = COALESCE(NULLIF($3, ''), equipo_marca),
            sintoma_observacion = COALESCE(NULLIF($4, ''), sintoma_observacion),
            prioridad_sugerida = COALESCE(NULLIF($5, 'Normal'), prioridad_sugerida, 'Normal'),
            disponibilidad_cliente = COALESCE(NULLIF($6, ''), disponibilidad_cliente),
            tiene_fotos = COALESCE($7, tiene_fotos),
            requiere_humano = $8,
            estado = $9,
            cotizacion_neto = $10,
            cotizacion_iva = $11,
            cotizacion_total = $12,
            catalogo_verificado = $13,
            cantidad_equipos = $14,
            equipo_capacidad = COALESCE(NULLIF($15, ''), equipo_capacidad),
            subtipo_mantencion = COALESCE(NULLIF($16, 'No especificado'), subtipo_mantencion),
            cliente_nombre = COALESCE(NULLIF($17, ''), cliente_nombre),
            sucursal_comuna = COALESCE(NULLIF($18, ''), sucursal_comuna),
            sucursal_direccion = COALESCE(NULLIF($19, ''), sucursal_direccion),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $20
        RETURNING id
      `;
      const resUpdate = await client.query(updateCaso, [
        ficha.tipo_solicitud,
        ficha.equipo_tipo || null,
        ficha.equipo_marca || null,
        ficha.sintoma_observacion || null,
        ficha.prioridad || 'Normal',
        ficha.disponibilidad_cliente || null,
        Boolean(ficha.tiene_fotos),
        Boolean(ficha.requiere_derivacion),
        estadoCaso,
        cotNeto,
        cotIva,
        cotTotal,
        catalogoVerificado,
        cantidadEquipos,
        equipoCapacidad || '',
        subtipoMantencion || 'No especificado',
        limpiarTextoCampo(ficha.cliente_nombre) || '',
        limpiarTextoCampo(ficha.sucursal_comuna) || '',
        limpiarTextoCampo(ficha.sucursal_direccion) || '',
        idExistente,
      ]);
      casoId = resUpdate.rows[0].id;
      console.log(`🔄 Caso actualizado en DB exitosamente. ID: ${casoId} (estado: ${estadoCaso})`);
    } else {
      const queryCaso = `
        INSERT INTO casos_triage (
          cliente_id,
          motivo_principal,
          equipo_tipo,
          equipo_marca,
          sintoma_observacion,
          prioridad_sugerida,
          disponibilidad_cliente,
          tiene_fotos,
          requiere_humano,
          estado,
          cotizacion_neto,
          cotizacion_iva,
          cotizacion_total,
          catalogo_verificado,
          cantidad_equipos,
          equipo_capacidad,
          subtipo_mantencion,
          cliente_nombre,
          sucursal_comuna,
          sucursal_direccion,
          updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, CURRENT_TIMESTAMP)
        RETURNING id
      `;
      const valuesCaso = [
        clientId,
        ficha.tipo_solicitud,
        ficha.equipo_tipo || null,
        ficha.equipo_marca || null,
        ficha.sintoma_observacion || null,
        ficha.prioridad || 'Normal',
        ficha.disponibilidad_cliente || null,
        ficha.tiene_fotos || false,
        ficha.requiere_derivacion || false,
        estadoCaso,
        cotNeto,
        cotIva,
        cotTotal,
        catalogoVerificado,
        cantidadEquipos,
        equipoCapacidad,
        subtipoMantencion,
        limpiarTextoCampo(ficha.cliente_nombre) || null,
        limpiarTextoCampo(ficha.sucursal_comuna) || null,
        limpiarTextoCampo(ficha.sucursal_direccion) || null,
      ];
      const resCaso = await client.query(queryCaso, valuesCaso);
      casoId = resCaso.rows[0].id;
      console.log(`✅ Caso creado en DB exitosamente. ID: ${casoId} (estado: ${estadoCaso})`);
    }

    await client.query('COMMIT');
    return casoId;
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    logError('db.guardarCasoTriage', error);
    return null;
  } finally {
    if (client) client.release();
  }
}

const MOTIVOS_TICKET_VALIDOS = new Set([
  'Mantención',
  'Falla Técnica',
  'Instalación',
  'Proyecto Comercial',
  'Cotización',
  'Otra Consulta',
]);

/**
 * Crea manualmente un ticket desde el Dashboard (llamada telefónica o ingreso comercial directo),
 * aplicando cotización referencial D01–E02 y generando siempre un folio nuevo sin fusionar casos previos.
 */
async function crearTicketManual(payload = {}) {
  const nombreRaw = limpiarTextoCampo(payload.cliente_nombre);
  if (!nombreRaw) {
    return {
      ok: false,
      error: 'missing_cliente_nombre',
      status: 400,
      message: 'El nombre del cliente o empresa es obligatorio.',
    };
  }

  const telefonoNorm = normalizarTelefonoStorage(payload.telefono);
  if (!telefonoNorm || !/^\d{8,15}$/.test(telefonoNorm)) {
    return {
      ok: false,
      error: 'invalid_telefono',
      status: 400,
      message: 'Ingresa un teléfono válido en formato Chile (+56 9 ...) o internacional (8 a 15 dígitos).',
    };
  }

  const motivoRaw = limpiarTextoCampo(payload.tipo_solicitud || payload.motivo_principal) || 'Mantención';
  const motivoFinal = MOTIVOS_TICKET_VALIDOS.has(motivoRaw) ? motivoRaw : 'Mantención';
  const equipoTipo = limpiarTextoCampo(payload.equipo_tipo) || null;
  const equipoMarca = limpiarTextoCampo(payload.equipo_marca) || null;
  const equipoCapacidad = limpiarTextoCampo(payload.equipo_capacidad) || null;
  const subtipoMantencion = limpiarTextoCampo(payload.subtipo_mantencion) || null;
  const sintoma = limpiarTextoCampo(payload.sintoma_observacion) || null;
  const comuna = limpiarTextoCampo(payload.sucursal_comuna) || null;
  const direccion = limpiarTextoCampo(payload.sucursal_direccion) || null;
  const tecnicoAsignado = limpiarTextoCampo(payload.tecnico_asignado).slice(0, 120) || null;
  const prioRaw = limpiarTextoCampo(payload.prioridad || payload.prioridad_sugerida).toLowerCase();
  const prioridadFinal = prioRaw === 'alta' ? 'Alta' : prioRaw === 'baja' ? 'Baja' : 'Normal';
  const cantidadEquipos = normalizarCantidadEquipos(payload.cantidad_equipos);

  const cotizacion = calcularCotizacionBorrador({
    tipo_solicitud: motivoFinal,
    equipo_tipo: equipoTipo,
    equipo_capacidad: equipoCapacidad,
    subtipo_mantencion: subtipoMantencion,
    equipo_marca: equipoMarca,
    prioridad: prioridadFinal,
    cantidad_equipos: cantidadEquipos,
  });
  const cotNeto = cotizacion ? cotizacion.subtotal_neto : null;
  const cotIva = cotizacion ? cotizacion.iva : null;
  const cotTotal = cotizacion ? cotizacion.total_clp : null;
  const requiereEvaluacion = Boolean(
    payload.requiere_humano ||
    cotTotal === null ||
    motivoFinal === 'Instalación' ||
    motivoFinal === 'Proyecto Comercial'
  );

  let client;
  try {
    client = await pool.connect();
    await ensureSchema(client);
    await client.query('BEGIN');

    const clientId = await resolverOCrearClienteTx(client, {
      telefono: telefonoNorm,
      nombre: nombreRaw,
      comuna,
      direccion,
      esProyecto: motivoFinal === 'Proyecto Comercial',
    });

    const insertRes = await client.query(
      `INSERT INTO casos_triage (
        cliente_id,
        motivo_principal,
        equipo_tipo,
        equipo_marca,
        sintoma_observacion,
        prioridad_sugerida,
        disponibilidad_cliente,
        tiene_fotos,
        requiere_humano,
        estado,
        cotizacion_neto,
        cotizacion_iva,
        cotizacion_total,
        catalogo_verificado,
        cantidad_equipos,
        equipo_capacidad,
        subtipo_mantencion,
        cliente_nombre,
        sucursal_comuna,
        sucursal_direccion,
        tecnico_asignado,
        updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, NULL, FALSE, $7, 'en_proceso', $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, CURRENT_TIMESTAMP)
      RETURNING id`,
      [
        clientId,
        motivoFinal,
        equipoTipo,
        equipoMarca,
        sintoma,
        prioridadFinal,
        requiereEvaluacion,
        cotNeto,
        cotIva,
        cotTotal,
        Boolean(payload.catalogo_verificado),
        cantidadEquipos,
        equipoCapacidad,
        subtipoMantencion,
        nombreRaw,
        comuna,
        direccion,
        tecnicoAsignado,
      ]
    );
    const nuevoId = insertRes.rows[0].id;
    const rowRes = await client.query(`${BASE_SELECT_TICKETS} WHERE ct.id = $1`, [nuevoId]);
    await client.query('COMMIT');
    console.log(`📋 Ticket manual creado desde Dashboard: #${nuevoId} (${motivoFinal} · ${nombreRaw})`);
    return {
      ok: true,
      status: 201,
      data: normalizarTicketRow(rowRes.rows[0]),
    };
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    logError('db.crearTicketManual', error);
    throw error;
  } finally {
    if (client) client.release();
  }
}

const BASE_SELECT_TICKETS = `
  SELECT
    ct.id,
    ct.cliente_id,
    ct.created_at,
    COALESCE(ct.updated_at, ct.created_at) AS updated_at,
    to_char(COALESCE(ct.updated_at, ct.created_at) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cursor_updated_at,
    cl.telefono,
    COALESCE(NULLIF(ct.cliente_nombre, ''), cl.nombre_completo) AS nombre_completo,
    COALESCE(NULLIF(ct.cliente_nombre, ''), cl.nombre_completo) AS cliente_nombre,
    COALESCE(NULLIF(ct.sucursal_comuna, ''), cl.comuna) AS sucursal_comuna,
    COALESCE(NULLIF(ct.sucursal_direccion, ''), cl.direccion) AS sucursal_direccion,
    ct.equipo_tipo,
    ct.equipo_marca,
    ct.sintoma_observacion,
    ct.motivo_principal,
    ct.prioridad_sugerida,
    ct.requiere_humano,
    ct.estado,
    ct.fecha_visita,
    ct.cotizacion_neto,
    ct.cotizacion_iva,
    ct.cotizacion_total,
    ct.catalogo_verificado,
    ct.cantidad_equipos,
    ct.equipo_capacidad,
    ct.subtipo_mantencion,
    ct.tecnico_asignado
  FROM casos_triage ct
  LEFT JOIN clientes cl ON ct.cliente_id = cl.id
`;

/**
 * Obtiene los últimos tickets normalizados para el Dashboard.
 */
async function getTicketsDashboard(limite = 50) {
  let client;
  try {
    client = await pool.connect();
    await ensureSchema(client);
    const limitClamped = Math.min(Math.max(Number(limite) || 50, 1), 50);
    const query = `
      ${BASE_SELECT_TICKETS}
      ORDER BY COALESCE(ct.updated_at, ct.created_at) DESC, ct.id DESC
      LIMIT $1
    `;
    const result = await client.query(query, [limitClamped]);
    return result.rows.map(normalizarTicketRow);
  } catch (error) {
    logError('db.getTicketsDashboard', error);
    return [];
  } finally {
    if (client) client.release();
  }
}

/**
 * KRON2-152: Listado paginado con cursor estable `updated_at+id` y `limit` 1–50.
 * Lanza excepción si la base de datos falla para que el endpoint devuelva 500/503 y nunca un falso "sin tickets".
 */
async function getTicketsPaginados({ limit = 50, cursor = null } = {}) {
  let client;
  try {
    client = await pool.connect();
    await ensureSchema(client);
    const limitNum = Math.min(Math.max(Number(limit) || 50, 1), 50);
    const decoded = cursor ? decodeCursor(cursor) : null;

    let result;
    if (decoded) {
      const query = `
        ${BASE_SELECT_TICKETS}
        WHERE (COALESCE(ct.updated_at, ct.created_at), ct.id) < ($1::timestamptz, $2::int)
        ORDER BY COALESCE(ct.updated_at, ct.created_at) DESC, ct.id DESC
        LIMIT $3
      `;
      result = await client.query(query, [decoded.updatedAt, decoded.id, limitNum + 1]);
    } else {
      const query = `
        ${BASE_SELECT_TICKETS}
        ORDER BY COALESCE(ct.updated_at, ct.created_at) DESC, ct.id DESC
        LIMIT $1
      `;
      result = await client.query(query, [limitNum + 1]);
    }

    const hasMore = result.rows.length > limitNum;
    const slice = hasMore ? result.rows.slice(0, limitNum) : result.rows;
    const normalized = slice.map(normalizarTicketRow);
    const last = normalized[normalized.length - 1];
    const nextCursor = hasMore && last ? encodeCursor(slice[slice.length - 1].cursor_updated_at, last.id) : null;

    return {
      data: normalized,
      nextCursor,
    };
  } finally {
    if (client) client.release();
  }
}

/**
 * Obtiene un ticket individual por su ID numérico.
 */
async function getTicketById(id) {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return null;

  let client;
  try {
    client = await pool.connect();
    await ensureSchema(client);
    const query = `
      ${BASE_SELECT_TICKETS}
      WHERE ct.id = $1
      LIMIT 1
    `;
    const result = await client.query(query, [numId]);
    if (result.rows.length === 0) return null;
    return normalizarTicketRow(result.rows[0]);
  } finally {
    if (client) client.release();
  }
}

/**
 * [INT-HU-19] (AAI-90) + KRON2-152:
 * Actualiza el estado (`en_proceso`, `derivado`, `agendado`, `resuelto`) y `fecha_visita`
 * de un ticket con control de concurrencia optimista (`expected_updated_at`).
 */
async function actualizarEstadoTicket(id, {
  estado,
  fecha_visita,
  duracion_bloques,
  detalle_modalidad,
  tecnico_asignado,
  validar_horario_benjamin = false,
  expected_updated_at,
} = {}) {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return { error: 'invalid_id', status: 400, message: 'ID de ticket inválido' };
  }
  const durBloquesNorm = normalizarDuracionBloques(duracion_bloques, { defecto: null });
  if (duracion_bloques !== undefined && !durBloquesNorm) {
    return {
      error: 'duracion_invalida',
      status: 400,
      message: 'La duración debe ser entre 1 y 5 bloques horarios de 1 hora',
    };
  }
  const durBloquesFinal = durBloquesNorm || 1;
  const hayTecnicoUpdate = tecnico_asignado !== undefined;
  const tecnicoValor = hayTecnicoUpdate
    ? (limpiarTextoCampo(tecnico_asignado).slice(0, 120) || null)
    : undefined;
  const estadoRaw = typeof estado === 'string' ? estado.trim().toLowerCase() : '';
  if (!estadoRaw && !hayTecnicoUpdate) {
    return {
      error: 'invalid_state',
      status: 400,
      message: 'Estado inválido. Valores permitidos: en_proceso, derivado, agendado, resuelto',
    };
  }
  if (estadoRaw && !ESTADOS_VALIDOS.has(estadoRaw)) {
    return {
      error: 'invalid_state',
      status: 400,
      message: 'Estado inválido. Valores permitidos: en_proceso, derivado, agendado, resuelto',
    };
  }
  const estadoNorm = estadoRaw;

  let fechaVisitaIso = null;
  if (estadoNorm === 'agendado') {
    if (!fecha_visita) {
      return {
        error: 'missing_fecha_visita',
        status: 400,
        message: 'El campo fecha_visita (ISO UTC) es obligatorio al pasar al estado agendado',
      };
    }
    const parsed = new Date(fecha_visita);
    if (Number.isNaN(parsed.getTime())) {
      return {
        error: 'invalid_fecha_visita',
        status: 400,
        message: 'El campo fecha_visita debe ser una fecha ISO 8601 válida',
      };
    }
    fechaVisitaIso = parsed.toISOString();
  } else if (fecha_visita !== undefined && fecha_visita !== null && fecha_visita !== '') {
    const parsed = new Date(fecha_visita);
    if (Number.isNaN(parsed.getTime())) {
      return {
        error: 'invalid_fecha_visita',
        status: 400,
        message: 'El campo fecha_visita debe ser una fecha ISO 8601 válida',
      };
    }
    fechaVisitaIso = parsed.toISOString();
  }

  if (estadoNorm === 'agendado' && validar_horario_benjamin && fechaVisitaIso) {
    const visitaChilePre = timestampAFechaHoraChile(fechaVisitaIso);
    const reglaBen = validarReglaHorarioBenjamin({
      fecha: visitaChilePre?.fecha || '',
      hora: visitaChilePre?.hora || '',
      duracion_bloques: durBloquesFinal,
    });
    if (!reglaBen.ok) {
      return {
        error: reglaBen.error || 'horario_invalido',
        status: reglaBen.status || 400,
        message: reglaBen.message,
      };
    }
  }

  let client;
  try {
    client = await pool.connect();
    await ensureSchema(client);
    await client.query('BEGIN');

    const currentRes = await client.query(
      `${BASE_SELECT_TICKETS} WHERE ct.id = $1 FOR UPDATE OF ct`,
      [numId]
    );
    if (currentRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return { error: 'not_found', status: 404, message: 'Ticket no encontrado' };
    }

    const rawCurrentRow = currentRes.rows[0];
    const currentTicket = normalizarTicketRow(rawCurrentRow);

    if (!expected_updated_at) {
      await client.query('ROLLBACK');
      return {
        error: 'missing_expected_updated_at',
        status: 400,
        message: 'El campo expected_updated_at es obligatorio para control de concurrencia y versiones',
      };
    }

    const expectedTime = new Date(expected_updated_at).getTime();
    const currentTime = new Date(currentTicket.updated_at).getTime();
    if (Number.isNaN(expectedTime) || expectedTime !== currentTime) {
      await client.query('ROLLBACK');
      return {
        error: 'conflict',
        status: 409,
        message: 'Conflicto de versión: el ticket fue modificado recientemente',
        current: currentTicket,
      };
    }

    const estadoFinal = estadoNorm || currentTicket.estado;
    const soloCambioTecnico =
      hayTecnicoUpdate &&
      (!estadoNorm ||
        (estadoNorm === currentTicket.estado &&
          (fecha_visita === undefined || fechaVisitaIso === currentTicket.fecha_visita)));

    if (soloCambioTecnico) {
      await client.query(
        `UPDATE casos_triage
         SET tecnico_asignado = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [tecnicoValor, numId]
      );
      const updatedTechRes = await client.query(`${BASE_SELECT_TICKETS} WHERE ct.id = $1`, [numId]);
      await client.query('COMMIT');
      return {
        ok: true,
        status: 200,
        data: normalizarTicketRow(updatedTechRes.rows[0]),
      };
    }

    const nuevaFechaVisita = estadoFinal === 'agendado'
      ? fechaVisitaIso
      : (fecha_visita === null ? null : (fechaVisitaIso || currentTicket.fecha_visita));

    const visitaChile = nuevaFechaVisita ? timestampAFechaHoraChile(nuevaFechaVisita) : null;
    const debeSincronizarAgenda =
      estadoFinal === 'agendado' ||
      currentTicket.estado === 'agendado' ||
      Boolean(currentTicket.fecha_visita);

    if (debeSincronizarAgenda) {
      await ensureReunionesSchema(client);
    }

    if (estadoNorm === 'agendado' && nuevaFechaVisita && visitaChile) {
      const visStartH = Number(visitaChile.bloque.slice(0, 2));
      const visEndH = visStartH + durBloquesFinal;
      const choqueVisita = await client.query(
        `SELECT id, 'ticket' AS origen
         FROM casos_triage
         WHERE id <> $1
           AND estado = 'agendado'
           AND fecha_visita IS NOT NULL
           AND ABS(EXTRACT(EPOCH FROM (fecha_visita - $2::timestamptz))) < 3600
         UNION ALL
         SELECT id, 'reunion' AS origen
         FROM public.reuniones
         WHERE estado <> 'cancelada'
           AND (caso_id IS NULL OR caso_id <> $1)
           AND fecha_reunion = $3::date
           AND SPLIT_PART(hora_reunion, ':', 1)::int < $5
           AND (SPLIT_PART(hora_reunion, ':', 1)::int + COALESCE(duracion_bloques, 1)) > $4
         LIMIT 1`,
        [numId, nuevaFechaVisita, visitaChile.fecha, visStartH, visEndH]
      );
      if (Array.isArray(choqueVisita?.rows) && choqueVisita.rows.length > 0) {
        const hit = choqueVisita.rows[0];
        await client.query('ROLLBACK');
        const msgChoque = hit.origen === 'reunion'
          ? `Choque de horario: Benjamín ya tiene una cita (#R-${hit.id}) el ${visitaChile.fecha} a las ${visitaChile.bloque} hrs. Elige otro bloque.`
          : `Choque de horario: el Ticket #${hit.id} ya tiene visita técnica agendada en ese bloque horario. Elige otra hora.`;
        return {
          error: 'horario_visita_ocupado',
          status: 409,
          message: msgChoque,
        };
      }
    }

    if (hayTecnicoUpdate) {
      await client.query(
        `UPDATE casos_triage
         SET estado = $1,
             fecha_visita = $2,
             tecnico_asignado = $3,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $4`,
        [estadoFinal, nuevaFechaVisita, tecnicoValor, numId]
      );
    } else {
      await client.query(
        `UPDATE casos_triage
         SET estado = $1,
             fecha_visita = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [estadoFinal, nuevaFechaVisita, numId]
      );
    }

    if (debeSincronizarAgenda) {
      if (estadoNorm === 'agendado' && visitaChile) {
        const cliNombre = currentTicket.cliente_nombre || 'Cliente InterChile';
        const telLimpio = normalizarTelefonoStorage(currentTicket.telefono);
        const direccionVisita = construirDetalleModalidad({
          modalidad: 'Presencial',
          detalle_modalidad: typeof detalle_modalidad === 'string' ? detalle_modalidad : '',
          direccion: currentTicket.sucursal_direccion,
          comuna: currentTicket.sucursal_comuna,
          usarDefectoPresencial: false,
        }) || `Visita técnica en terreno (Ticket #${numId})`;
        const resumenEquipo = [currentTicket.motivo_principal, currentTicket.equipo_tipo, currentTicket.equipo_marca]
          .filter(Boolean)
          .join(' · ') || 'Servicio técnico HVAC';
        const motivoVisita = `🔧 Visita Ticket #${numId}: ${resumenEquipo}`;

        const updReu = await client.query(
          `UPDATE public.reuniones
           SET cliente_id = COALESCE($1, cliente_id),
               cliente_nombre = $2,
               telefono = $3,
               fecha_reunion = $4::date,
               hora_reunion = $5,
               modalidad = 'Presencial',
               detalle_modalidad = $6,
               motivo = $7,
               duracion_bloques = $8,
               estado = 'confirmada',
               updated_at = CURRENT_TIMESTAMP
           WHERE caso_id = $9 AND estado <> 'cancelada'
           RETURNING id`,
          [rawCurrentRow.cliente_id || null, cliNombre, telLimpio, visitaChile.fecha, visitaChile.bloque, direccionVisita, motivoVisita, durBloquesFinal, numId]
        );
        if (!updReu || !Array.isArray(updReu.rows) || updReu.rows.length === 0) {
          await client.query(
            `INSERT INTO public.reuniones (
               cliente_id, caso_id, cliente_nombre, telefono, fecha_reunion, hora_reunion,
               modalidad, detalle_modalidad, motivo, duracion_bloques, origen, estado
             ) VALUES ($1, $2, $3, $4, $5::date, $6, 'Presencial', $7, $8, $9, 'dashboard', 'confirmada')`,
            [rawCurrentRow.cliente_id || null, numId, cliNombre, telLimpio, visitaChile.fecha, visitaChile.bloque, direccionVisita, motivoVisita, durBloquesFinal]
          );
        }
      } else if (estadoNorm === 'resuelto') {
        await client.query(
          `UPDATE public.reuniones
           SET estado = 'completada', updated_at = CURRENT_TIMESTAMP
           WHERE caso_id = $1 AND estado <> 'cancelada'`,
          [numId]
        );
      } else {
        await client.query(
          `UPDATE public.reuniones
           SET estado = 'cancelada', updated_at = CURRENT_TIMESTAMP
           WHERE caso_id = $1 AND estado <> 'cancelada'`,
          [numId]
        );
      }
    }

    const updatedRes = await client.query(`${BASE_SELECT_TICKETS} WHERE ct.id = $1`, [numId]);
    await client.query('COMMIT');

    return {
      ok: true,
      status: 200,
      data: normalizarTicketRow(updatedRes.rows[0]),
    };
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    if (error && error.code === '23505') {
      return {
        error: 'horario_visita_ocupado',
        status: 409,
        message: 'Ese bloque horario acaba de ser tomado en la Agenda de Benjamín. Elige otra hora.',
      };
    }
    logError('db.actualizarEstadoTicket', error);
    throw error;
  } finally {
    if (client) client.release();
  }
}

function normalizarReunionRow(row) {
  if (!row) return null;
  let fechaStr = null;
  if (row.fecha_reunion instanceof Date) {
    fechaStr = row.fecha_reunion.toISOString().slice(0, 10);
  } else if (typeof row.fecha_reunion === 'string') {
    fechaStr = row.fecha_reunion.slice(0, 10);
  }
  const modalidad = row.modalidad || 'Online';
  return {
    id: Number(row.id),
    cliente_id: row.cliente_id ? Number(row.cliente_id) : null,
    caso_id: row.caso_id ? Number(row.caso_id) : null,
    cliente_nombre: row.cliente_nombre || row.nombre_completo || 'Cliente InterChile',
    telefono: row.telefono || null,
    fecha_reunion: fechaStr,
    hora_reunion: row.hora_reunion || null,
    duracion_bloques: normalizarDuracionBloques(row.duracion_bloques, { defecto: 1 }) || 1,
    modalidad,
    detalle_modalidad: construirDetalleModalidad({
      modalidad,
      detalle_modalidad: row.detalle_modalidad,
      usarDefectoPresencial: true,
    }),
    motivo: row.motivo || 'Evaluación comercial con Benjamín Yáñez',
    origen: row.origen || 'dashboard',
    estado: row.estado || 'ingresada',
    created_at: row.created_at ? new Date(row.created_at).toISOString() : null,
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : null,
  };
}

/**
 * Lista reuniones agendadas con Benjamín y calcula bloques disponibles para la fecha consultada (CA-2, CA-4).
 */
async function listarReuniones({ fecha, incluirCanceladas = false, todos = false } = {}) {
  let fechaObjetivo = fechaHoyChile();
  let filtrarPorFecha = false;

  if (fecha !== undefined && fecha !== null && String(fecha).trim() !== '') {
    const norm = normalizarFechaReunion(String(fecha));
    if (!norm) {
      return {
        ok: false,
        error: 'invalid_fecha',
        status: 400,
        message: 'El parámetro fecha debe tener formato YYYY-MM-DD válido',
      };
    }
    fechaObjetivo = norm;
    filtrarPorFecha = !todos;
  }

  let client;
  try {
    client = await pool.connect();
    await ensureReunionesSchema(client);

    const conditions = [];
    const params = [];
    if (!incluirCanceladas) {
      conditions.push(`r.estado <> 'cancelada'`);
    }
    if (filtrarPorFecha) {
      params.push(fechaObjetivo);
      conditions.push(`r.fecha_reunion = $${params.length}::date`);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const listQuery = `
      SELECT
        r.id,
        r.cliente_id,
        r.caso_id,
        COALESCE(NULLIF(r.cliente_nombre, ''), c.nombre_completo, 'Cliente InterChile') AS cliente_nombre,
        COALESCE(NULLIF(r.telefono, ''), c.telefono) AS telefono,
        TO_CHAR(r.fecha_reunion, 'YYYY-MM-DD') AS fecha_reunion,
        r.hora_reunion,
        COALESCE(r.duracion_bloques, 1) AS duracion_bloques,
        r.modalidad,
        r.detalle_modalidad,
        r.motivo,
        r.origen,
        r.estado,
        r.created_at,
        r.updated_at
      FROM public.reuniones r
      LEFT JOIN public.clientes c ON r.cliente_id = c.id
      ${whereClause}
      ORDER BY r.fecha_reunion ASC, r.hora_reunion ASC, r.id ASC
    `;
    const resList = await client.query(listQuery, params);

    const resDia = await client.query(
      `SELECT hora_reunion, COALESCE(duracion_bloques, 1) AS duracion_bloques
       FROM public.reuniones
       WHERE fecha_reunion = $1::date AND estado <> 'cancelada'`,
      [fechaObjetivo]
    );
    const disponibilidad = calcularDisponibilidadDia(fechaObjetivo, resDia.rows || []);

    return {
      ok: true,
      status: 200,
      data: resList.rows.map(normalizarReunionRow),
      disponibilidad,
    };
  } catch (error) {
    logError('db.listarReuniones', error);
    throw error;
  } finally {
    if (client) client.release();
  }
}

function normalizarTelefonoStorage(raw) {
  if (raw === undefined || raw === null) return null;
  const str = String(raw).trim();
  if (!str) return null;
  const tieneMas = str.startsWith('+') || str.startsWith('00');
  const digits = (str.startsWith('00') ? str.slice(2) : str).replace(/\D/g, '');
  if (!digits) return str;
  if (!tieneMas && digits.length === 10 && digits.startsWith('09')) {
    return '56' + digits.slice(1);
  }
  if (!tieneMas && digits.length === 8) {
    return '569' + digits;
  }
  if (!tieneMas && digits.length === 9 && /^[2-9]/.test(digits)) {
    return '56' + digits;
  }
  if (digits.length === 12 && digits.startsWith('5609')) {
    return '569' + digits.slice(4);
  }
  return digits;
}

/**
 * Crea una reserva de reunión con Benjamín Yáñez validando atómicamente topones (HTTP 409) y vinculando cliente (CA-1..CA-3).
 */
async function crearReservaReunion(payload = {}) {
  const nombreRaw = typeof payload.cliente_nombre === 'string'
    ? payload.cliente_nombre.replace(/[\x00-\x1F\x7F\uFFFD]/g, '').trim()
    : '';
  const telefonoRaw = normalizarTelefonoStorage(payload.telefono);
  const modStrict = payload.modalidad !== undefined && payload.modalidad !== '';
  const modalidadNorm = normalizarModalidad(payload.modalidad, { estricto: modStrict, defecto: 'Online' });
  const motivoNorm = (typeof payload.motivo === 'string' && payload.motivo.replace(/[\x00-\x1F\x7F\uFFFD]/g, '').trim())
    ? payload.motivo.replace(/[\x00-\x1F\x7F\uFFFD]/g, '').trim()
    : 'Evaluación comercial con Benjamín Yáñez';
  const origenNorm = payload.origen === 'whatsapp' ? 'whatsapp' : 'dashboard';

  if (!nombreRaw) {
    return {
      ok: false,
      error: 'missing_cliente_nombre',
      status: 400,
      message: 'El campo cliente_nombre es obligatorio para reservar la reunión',
    };
  }
  if (!modalidadNorm) {
    return {
      ok: false,
      error: 'invalid_modalidad',
      status: 400,
      message: 'Modalidad inválida. Valores permitidos: Presencial u Online',
    };
  }

  const detalleCheck = validarDetalleModalidad({
    modalidad: modalidadNorm,
    detalle_modalidad: payload.detalle_modalidad || payload.lugar_reunion || payload.enlace_reunion || '',
    origen: origenNorm,
    requerirDetallePresencial: Boolean(payload.requerir_detalle_presencial),
  });
  if (!detalleCheck.ok) {
    return detalleCheck;
  }
  const detalleModalidadNorm = detalleCheck.detalle_modalidad;

  const reglaHorario = validarReglaHorarioBenjamin({
    fecha: String(payload.fecha_reunion || payload.fecha || ''),
    hora: String(payload.hora_reunion || payload.hora || ''),
    duracion_bloques: payload.duracion_bloques !== undefined ? payload.duracion_bloques : 1,
    hoy: payload.hoy_referencia || null,
  });
  if (!reglaHorario.ok) {
    return reglaHorario;
  }

  const fechaNorm = reglaHorario.fecha;
  const horaNorm = reglaHorario.hora;
  const durNorm = reglaHorario.duracion_bloques || 1;
  const bloquesRequeridos = reglaHorario.bloques || [horaNorm];
  const casoIdRaw = Number(payload.caso_id);
  const casoIdNum = Number.isInteger(casoIdRaw) && casoIdRaw > 0 ? casoIdRaw : null;

  let client;
  try {
    client = await pool.connect();
    await ensureReunionesSchema(client);
    await client.query('BEGIN');

    // Resolver o registrar cliente si se provee teléfono (CA-1 trazabilidad)
    let clienteId = null;
    if (telefonoRaw) {
      const resCli = await client.query(
        'SELECT id FROM public.clientes WHERE telefono = $1',
        [telefonoRaw]
      );
      if (resCli.rows.length > 0) {
        clienteId = resCli.rows[0].id;
      } else {
        const insCli = await client.query(
          `INSERT INTO public.clientes (telefono, nombre_completo)
           VALUES ($1, $2)
           RETURNING id`,
          [telefonoRaw, nombreRaw]
        );
        clienteId = insCli.rows[0].id;
      }
    }

    // Verificar bloques ocupados del día (expandiendo duraciones > 1h) y prevenir topón (CA-3)
    const ocupadasRes = await client.query(
      `SELECT hora_reunion, COALESCE(duracion_bloques, 1) AS duracion_bloques
       FROM public.reuniones
       WHERE fecha_reunion = $1::date AND estado <> 'cancelada'
       FOR UPDATE`,
      [fechaNorm]
    );
    const horasOcupadas = calcularDisponibilidadDia(fechaNorm, ocupadasRes.rows || []).ocupados;
    if (bloquesRequeridos.some((b) => horasOcupadas.includes(b))) {
      await client.query('ROLLBACK');
      const sugerencias = sugerirHorariosCercanos(horaNorm, horasOcupadas, 3, durNorm);
      return {
        ok: false,
        error: 'horario_ocupado',
        codigo: 'HORARIO_OCUPADO',
        status: 409,
        message: durNorm > 1
          ? `El rango de ${durNorm} horas desde las ${horaNorm} hrs el ${fechaNorm} choca con otra reserva de Benjamín Yáñez`
          : `El bloque ${fechaNorm} a las ${horaNorm} hrs ya se encuentra reservado con Benjamín Yáñez`,
        sugerencias,
      };
    }

    let casoIdInsert = null;
    if (casoIdNum) {
      const existingCasoReu = await client.query(
        `SELECT id FROM public.reuniones WHERE caso_id = $1 AND estado <> 'cancelada' FOR UPDATE`,
        [casoIdNum]
      );
      if (!existingCasoReu || !Array.isArray(existingCasoReu.rows) || existingCasoReu.rows.length === 0) {
        casoIdInsert = casoIdNum;
      }
    }

    const insertRes = await client.query(
      `INSERT INTO public.reuniones (
        cliente_id, caso_id, cliente_nombre, telefono, fecha_reunion, hora_reunion, duracion_bloques,
        modalidad, detalle_modalidad, motivo, origen, estado
      ) VALUES ($1, $2, $3, $4, $5::date, $6, $7, $8, $9, $10, $11, 'ingresada')
      RETURNING id, cliente_id, caso_id, cliente_nombre, telefono,
                TO_CHAR(fecha_reunion, 'YYYY-MM-DD') AS fecha_reunion,
                hora_reunion, COALESCE(duracion_bloques, 1) AS duracion_bloques,
                modalidad, detalle_modalidad, motivo, origen, estado, created_at, updated_at`,
      [clienteId, casoIdInsert, nombreRaw, telefonoRaw, fechaNorm, horaNorm, durNorm, modalidadNorm, detalleModalidadNorm, motivoNorm, origenNorm]
    );

    if (casoIdInsert) {
      const fechaVisitaIso = fechaHoraChileAIsoUTC(fechaNorm, horaNorm);
      await client.query(
        `UPDATE public.casos_triage
         SET estado = 'agendado',
             fecha_visita = $1::timestamptz,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [fechaVisitaIso, casoIdInsert]
      );
    }

    await client.query('COMMIT');
    console.log(`📅 Reunión agendada con Benjamín: #R-${insertRes.rows[0].id} (${fechaNorm} ${horaNorm}, ${modalidadNorm}${casoIdInsert ? `, Ticket #${casoIdInsert}` : ''})`);
    return {
      ok: true,
      status: 201,
      data: normalizarReunionRow(insertRes.rows[0]),
    };
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    if (error && error.code === '23505' && error.constraint !== 'uq_reuniones_caso_activo') {
      // Colisión concurrente atrapada por índice único parcial
      let sugerencias = sugerirHorariosCercanos(horaNorm, [horaNorm], 3);
      return {
        ok: false,
        error: 'horario_ocupado',
        codigo: 'HORARIO_OCUPADO',
        status: 409,
        message: `El bloque ${fechaNorm} a las ${horaNorm} hrs ya se encuentra reservado con Benjamín Yáñez`,
        sugerencias,
      };
    }
    logError('db.crearReservaReunion', error);
    throw error;
  } finally {
    if (client) client.release();
  }
}

/**
 * Actualiza el estado y/o reprograma la fecha/hora de una reunión con Benjamín (Drag & Drop o modal),
 * validando horario hábil, topones (HTTP 409) y sincronizando visitas de Tickets vinculadas (`caso_id`).
 */
async function actualizarEstadoReunion(id, { estado, fecha_reunion, hora_reunion, duracion_bloques } = {}) {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return { ok: false, error: 'invalid_id', status: 400, message: 'ID de reunión inválido' };
  }

  const quiereReprogramar =
    fecha_reunion !== undefined || hora_reunion !== undefined || duracion_bloques !== undefined;
  const estadoNorm = typeof estado === 'string' && estado.trim() ? estado.trim().toLowerCase() : '';
  if (estadoNorm && !ESTADOS_REUNION_VALIDOS.has(estadoNorm)) {
    return {
      ok: false,
      error: 'invalid_estado',
      status: 400,
      message: `Estado inválido. Valores permitidos: ${[...ESTADOS_REUNION_VALIDOS].join(', ')}`,
    };
  }
  if (!quiereReprogramar && !estadoNorm) {
    return {
      ok: false,
      error: 'invalid_estado',
      status: 400,
      message: `Estado inválido. Valores permitidos: ${[...ESTADOS_REUNION_VALIDOS].join(', ')}`,
    };
  }

  let client;
  try {
    client = await pool.connect();
    await ensureReunionesSchema(client);

    if (!quiereReprogramar) {
      const updRes = await client.query(
        `UPDATE public.reuniones
         SET estado = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING id, cliente_id, caso_id, cliente_nombre, telefono,
                   TO_CHAR(fecha_reunion, 'YYYY-MM-DD') AS fecha_reunion,
                   hora_reunion, COALESCE(duracion_bloques, 1) AS duracion_bloques,
                   modalidad, detalle_modalidad, motivo, origen, estado, created_at, updated_at`,
        [estadoNorm, numId]
      );
      if (updRes.rows.length === 0) {
        return { ok: false, error: 'not_found', status: 404, message: 'Reunión no encontrada' };
      }
      const updatedRow = updRes.rows[0];
      if (updatedRow.caso_id && estadoNorm === 'completada') {
        await client.query(
          `UPDATE public.casos_triage
           SET estado = 'resuelto', updated_at = CURRENT_TIMESTAMP
           WHERE id = $1`,
          [updatedRow.caso_id]
        );
      } else if (updatedRow.caso_id && estadoNorm === 'cancelada') {
        await client.query(
          `UPDATE public.casos_triage
           SET estado = 'en_proceso', fecha_visita = NULL, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1 AND estado = 'agendado'`,
          [updatedRow.caso_id]
        );
      }
      return { ok: true, status: 200, data: normalizarReunionRow(updatedRow) };
    }

    // Modo Reprogramación (Drag & Drop o Selector): valida día hábil + topón con bloqueo FOR UPDATE
    await client.query('BEGIN');
    const curRes = await client.query(
      `SELECT id, cliente_id, caso_id, cliente_nombre, telefono,
              TO_CHAR(fecha_reunion, 'YYYY-MM-DD') AS fecha_reunion,
              hora_reunion, COALESCE(duracion_bloques, 1) AS duracion_bloques,
              modalidad, detalle_modalidad, motivo, origen, estado, created_at, updated_at
       FROM public.reuniones
       WHERE id = $1
       FOR UPDATE`,
      [numId]
    );
    if (curRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return { ok: false, error: 'not_found', status: 404, message: 'Reunión no encontrada' };
    }
    const actual = curRes.rows[0];
    if (actual.estado === 'cancelada' || actual.estado === 'completada') {
      await client.query('ROLLBACK');
      return {
        ok: false,
        error: 'estado_no_movible',
        status: 400,
        message: `No se puede reprogramar una cita en estado "${actual.estado}"`,
      };
    }

    const fechaObjetivo = fecha_reunion !== undefined ? String(fecha_reunion) : actual.fecha_reunion;
    const horaObjetivo = hora_reunion !== undefined ? String(hora_reunion) : actual.hora_reunion;
    const durObjetivo = duracion_bloques !== undefined ? duracion_bloques : (actual.duracion_bloques || 1);
    const regla = validarReglaHorarioBenjamin({
      fecha: fechaObjetivo,
      hora: horaObjetivo,
      duracion_bloques: durObjetivo,
    });
    if (!regla.ok) {
      await client.query('ROLLBACK');
      return regla;
    }

    const fechaNorm = regla.fecha;
    const horaNorm = regla.hora;
    const durNorm = regla.duracion_bloques || 1;
    const durActual = Number(actual.duracion_bloques || 1);
    const fechaHoraCambio = actual.fecha_reunion !== fechaNorm || actual.hora_reunion !== horaNorm;
    if (!fechaHoraCambio && durActual === durNorm && !estadoNorm) {
      await client.query('COMMIT');
      return { ok: true, status: 200, data: normalizarReunionRow(actual) };
    }

    const ocupRes = await client.query(
      `SELECT hora_reunion, COALESCE(duracion_bloques, 1) AS duracion_bloques
       FROM public.reuniones
       WHERE fecha_reunion = $1::date AND estado <> 'cancelada' AND id <> $2
       FOR UPDATE`,
      [fechaNorm, numId]
    );
    const ocupadas = calcularDisponibilidadDia(fechaNorm, ocupRes.rows || []).ocupados;
    if ((regla.bloques || [horaNorm]).some((b) => ocupadas.includes(b))) {
      await client.query('ROLLBACK');
      return {
        ok: false,
        error: 'horario_ocupado',
        codigo: 'HORARIO_OCUPADO',
        status: 409,
        message: durNorm > 1
          ? `El rango de ${durNorm} horas desde las ${horaNorm} hrs el ${fechaNorm} choca con otra cita de Benjamín`
          : `El bloque ${fechaNorm} a las ${horaNorm} hrs ya está ocupado con Benjamín`,
        sugerencias: sugerirHorariosCercanos(horaNorm, ocupadas, 3, durNorm),
      };
    }

    const estadoFinal = fechaHoraCambio
      ? (estadoNorm || 'reagendada')
      : (estadoNorm || actual.estado || 'ingresada');
    const updRes = await client.query(
      `UPDATE public.reuniones
       SET fecha_reunion = $1::date,
           hora_reunion = $2,
           duracion_bloques = $3,
           estado = $4,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING id, cliente_id, caso_id, cliente_nombre, telefono,
                 TO_CHAR(fecha_reunion, 'YYYY-MM-DD') AS fecha_reunion,
                 hora_reunion, COALESCE(duracion_bloques, 1) AS duracion_bloques,
                 modalidad, detalle_modalidad, motivo, origen, estado, created_at, updated_at`,
      [fechaNorm, horaNorm, durNorm, estadoFinal, numId]
    );
    const updatedRow = updRes.rows[0];

    if (updatedRow.caso_id) {
      const nuevaFechaVisitaIso = fechaHoraChileAIsoUTC(fechaNorm, horaNorm);
      await client.query(
        `UPDATE public.casos_triage
         SET fecha_visita = $1::timestamptz,
             estado = 'agendado',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [nuevaFechaVisitaIso, updatedRow.caso_id]
      );
    }

    await client.query('COMMIT');
    console.log(`🔄 Cita #R-${numId} movida a ${fechaNorm} ${horaNorm} (${estadoFinal})`);
    return { ok: true, status: 200, data: normalizarReunionRow(updatedRow) };
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    if (error && error.code === '23505') {
      return {
        ok: false,
        error: 'horario_ocupado',
        codigo: 'HORARIO_OCUPADO',
        status: 409,
        message: 'Ese bloque horario acaba de ser tomado con Benjamín',
      };
    }
    logError('db.actualizarEstadoReunion', error);
    throw error;
  } finally {
    if (client) client.release();
  }
}

/**
 * Elimina definitivamente una reunión histórica o descartada (`cancelada` / `completada`).
 * Impide borrar citas activas (`ingresada`, `confirmada`, `reagendada`) por trazabilidad.
 */
async function eliminarReunion(id) {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return {
      ok: false,
      error: 'invalid_id',
      status: 400,
      message: 'ID de reunión inválido',
    };
  }

  let client;
  try {
    client = await pool.connect();
    await ensureReunionesSchema(client);
    await client.query('BEGIN');

    const curRes = await client.query(
      `SELECT id, caso_id, cliente_nombre, estado
       FROM public.reuniones
       WHERE id = $1
       FOR UPDATE`,
      [numId]
    );
    if (!curRes || !Array.isArray(curRes.rows) || curRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return { ok: false, error: 'not_found', status: 404, message: 'Reunión no encontrada' };
    }

    const row = curRes.rows[0];
    if (row.estado !== 'cancelada' && row.estado !== 'completada') {
      await client.query('ROLLBACK');
      return {
        ok: false,
        error: 'estado_no_eliminable',
        codigo: 'ESTADO_NO_ELIMINABLE',
        status: 400,
        message: 'Solo se pueden eliminar definitivamente citas canceladas o completadas. Cancela la cita primero si deseas descartarla.',
      };
    }

    await client.query(`DELETE FROM public.reuniones WHERE id = $1`, [numId]);
    await client.query('COMMIT');
    console.log(`🗑️ Reunión #R-${numId} eliminada definitivamente (${row.estado})`);
    return { ok: true, status: 200, data: { deleted: true, id: numId } };
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    logError('db.eliminarReunion', error);
    throw error;
  } finally {
    if (client) client.release();
  }
}

/**
 * Cierra los casos `en_proceso` vigentes de un teléfono cuando el usuario ejecuta `/reset`,
 * asegurando que el siguiente flujo cree un Ticket nuevo limpio en el Dashboard.
 */
async function cerrarCasosEnProcesoPorTelefono(telefonoCliente) {
  if (!telefonoCliente) return 0;
  let client;
  try {
    client = await pool.connect();
    await ensureSchema(client);
    const res = await client.query(
      `UPDATE casos_triage ct
       SET estado = 'resuelto',
           updated_at = CURRENT_TIMESTAMP
       FROM clientes cl
       WHERE ct.cliente_id = cl.id
         AND cl.telefono = $1
         AND ct.estado = 'en_proceso'`,
      [telefonoCliente]
    );
    if (res.rowCount > 0) {
      console.log(`🔄 [Reset] ${res.rowCount} caso(s) en_proceso cerrado(s) para ${telefonoCliente}`);
    }
    return res.rowCount || 0;
  } catch (error) {
    logError('db.cerrarCasosEnProcesoPorTelefono', error);
    return 0;
  } finally {
    if (client) client.release();
  }
}

/**
 * Recupera el estado conversacional persistido para un teléfono si existe en Postgres.
 * Retorna null si no existe registro o si la consulta falla (falla abierta sin romper RAM).
 */
async function obtenerEstadoConversacion(telefono) {
  if (!telefono) return null;
  let client;
  try {
    client = await pool.connect();
    await ensureBotStateSchema(client);
    const res = await client.query(
      `SELECT mensajes, derivado, ultima_actividad
       FROM public.conversaciones_bot
       WHERE telefono = $1
       LIMIT 1`,
      [String(telefono)]
    );
    if (res.rows.length === 0) return null;
    const row = res.rows[0];
    return {
      mensajes: Array.isArray(row.mensajes) ? row.mensajes : [],
      derivado: Boolean(row.derivado),
      ultima_actividad: row.ultima_actividad ? new Date(row.ultima_actividad).getTime() : Date.now(),
    };
  } catch (error) {
    logError('db.obtenerEstadoConversacion', error);
    return null;
  } finally {
    if (client) client.release();
  }
}

/**
 * Persiste o actualiza (UPSERT) la memoria de conversación y bandera de derivación.
 */
async function guardarEstadoConversacion(telefono, { mensajes = [], derivado = false } = {}) {
  if (!telefono) return false;
  let client;
  try {
    client = await pool.connect();
    await ensureBotStateSchema(client);
    await client.query(
      `INSERT INTO public.conversaciones_bot (telefono, mensajes, derivado, ultima_actividad, updated_at)
       VALUES ($1, $2::jsonb, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       ON CONFLICT (telefono) DO UPDATE SET
         mensajes = EXCLUDED.mensajes,
         derivado = EXCLUDED.derivado,
         ultima_actividad = CURRENT_TIMESTAMP,
         updated_at = CURRENT_TIMESTAMP`,
      [String(telefono), JSON.stringify(Array.isArray(mensajes) ? mensajes : []), Boolean(derivado)]
    );
    return true;
  } catch (error) {
    logError('db.guardarEstadoConversacion', error);
    return false;
  } finally {
    if (client) client.release();
  }
}

/**
 * Elimina el historial y estado de derivación persistido de un teléfono (usado en `/reset`).
 */
async function limpiarEstadoConversacion(telefono) {
  if (!telefono) return false;
  let client;
  try {
    client = await pool.connect();
    await ensureBotStateSchema(client);
    await client.query('DELETE FROM public.conversaciones_bot WHERE telefono = $1', [String(telefono)]);
    return true;
  } catch (error) {
    logError('db.limpiarEstadoConversacion', error);
    return false;
  } finally {
    if (client) client.release();
  }
}

/**
 * Registra atómicamente una clave de deduplicación de webhook WhatsApp (`wamid` + hash).
 * Retorna `true` si es nueva (o expirada) y debe procesarse; `false` si es un reintento duplicado.
 */
async function registrarMensajeWebhookSiNuevo(claveDedupe, { wamid = '', telefono = null, ttlSegundos = 900 } = {}) {
  if (!claveDedupe) return true;
  const ttlSec = Math.max(60, Math.min(Number(ttlSegundos) || 900, 86400));
  let client;
  try {
    client = await pool.connect();
    await ensureBotStateSchema(client);
    const res = await client.query(
      `INSERT INTO public.webhook_mensajes_procesados (clave_dedupe, wamid, telefono, recibido_at, expira_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + ($4::text || ' seconds')::interval)
       ON CONFLICT (clave_dedupe) DO UPDATE SET
         recibido_at = CURRENT_TIMESTAMP,
         expira_at = EXCLUDED.expira_at
       WHERE public.webhook_mensajes_procesados.expira_at < CURRENT_TIMESTAMP
       RETURNING clave_dedupe`,
      [String(claveDedupe), String(wamid || ''), telefono ? String(telefono) : null, String(ttlSec)]
    );
    return res.rowCount > 0;
  } catch (error) {
    logError('db.registrarMensajeWebhookSiNuevo', error);
    return true;
  } finally {
    if (client) client.release();
  }
}

module.exports = {
  guardarCasoTriage,
  crearTicketManual,
  cerrarCasosEnProcesoPorTelefono,
  obtenerEstadoConversacion,
  guardarEstadoConversacion,
  limpiarEstadoConversacion,
  registrarMensajeWebhookSiNuevo,
  getTicketsDashboard,
  getTicketsPaginados,
  getTicketById,
  actualizarEstadoTicket,
  normalizarTicketRow,
  listarReuniones,
  crearReservaReunion,
  actualizarEstadoReunion,
  eliminarReunion,
  normalizarReunionRow,
  normalizarTelefonoStorage,
  encodeCursor,
  decodeCursor,
  ESTADOS_VALIDOS,
  TECNICOS_INTERCHILE,
};
