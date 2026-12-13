/**
 * src/agenda.js
 *
 * Lógica determinista de validación de agenda, bloques horarios y prevención de topones
 * para reuniones comerciales con Benjamín Yáñez ([INT-HU-23] / AAI-102).
 */

const BLOQUES_MANANA = ['09:00', '10:00', '11:00', '12:00'];
const BLOQUES_TARDE = ['14:00', '15:00', '16:00', '17:00', '18:00'];
const BLOQUES_HORARIOS_BENJAMIN = [...BLOQUES_MANANA, ...BLOQUES_TARDE];
const MAX_DURACION_BLOQUES = 5;

const MODALIDADES_VALIDAS = new Set(['Presencial', 'Online']);
const ESTADOS_REUNION_VALIDOS = new Set([
  'ingresada',
  'confirmada',
  'reagendada',
  'cancelada',
  'completada',
]);

/**
 * Obtiene la fecha actual en zona horaria de Chile (`America/Santiago`) en formato `YYYY-MM-DD`.
 */
function fechaHoyChile(now = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Santiago',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch (_) {
    return now.toISOString().slice(0, 10);
  }
}

/**
 * Convierte un timestamp ISO UTC / Date a { fecha: 'YYYY-MM-DD', hora: 'HH:mm', bloque: 'HH:00' } en zona Chile.
 */
function timestampAFechaHoraChile(isoOrDate) {
  const dt = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(dt.getTime())) return null;
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Santiago',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(dt);
    const get = (t) => parts.find((p) => p.type === t)?.value || '00';
    const hh = get('hour') === '24' ? '00' : get('hour');
    const mm = get('minute');
    return {
      fecha: `${get('year')}-${get('month')}-${get('day')}`,
      hora: `${hh}:${mm}`,
      bloque: `${hh}:00`,
    };
  } catch (_) {
    const iso = dt.toISOString();
    return {
      fecha: iso.slice(0, 10),
      hora: iso.slice(11, 16),
      bloque: `${iso.slice(11, 13)}:00`,
    };
  }
}

/**
 * Convierte fecha ('YYYY-MM-DD') y hora ('HH:mm') en zona Chile (`America/Santiago`) a ISO UTC exacto.
 */
function fechaHoraChileAIsoUTC(fechaIso, horaHHmm) {
  const f = normalizarFechaReunion(String(fechaIso || ''));
  const h = normalizarHoraReunion(String(horaHHmm || ''));
  if (!f || !h) return null;
  const [y, m, d] = f.split('-').map(Number);
  const [hh, mm] = h.split(':').map(Number);
  const guessUtc = Date.UTC(y, m - 1, d, hh, mm, 0);
  for (const offsetHours of [3, 4, 5, 2]) {
    const candidate = new Date(guessUtc + offsetHours * 3600000);
    const chk = timestampAFechaHoraChile(candidate);
    if (chk && chk.fecha === f && chk.hora === h) {
      return candidate.toISOString();
    }
  }
  return new Date(`${f}T${h}:00-03:00`).toISOString();
}

/**
 * Valida estrictamente formato calendario `YYYY-MM-DD`.
 */
function normalizarFechaReunion(valor) {
  if (typeof valor !== 'string') return null;
  const trimmed = valor.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return trimmed;
}

/**
 * Normaliza horas como "9", "9:00", "09:00", "15:30 hrs" a formato 24h `HH:mm`.
 * Acepta horario laboral 08:00–19:00 inclusive.
 */
function normalizarHoraReunion(valor) {
  if (typeof valor !== 'string') return null;
  const clean = valor.trim().toLowerCase().replace(/\s*(hrs?|horas?|h)\s*$/i, '').trim();
  const match = /^(\d{1,2})(?::(\d{2}))?$/.exec(clean);
  if (!match) return null;

  const hh = Number(match[1]);
  const mm = match[2] !== undefined ? Number(match[2]) : 0;
  if (!Number.isInteger(hh) || !Number.isInteger(mm)) return null;
  if (hh < 8 || hh > 19 || mm < 0 || mm > 59) return null;
  if (hh === 19 && mm > 0) return null;

  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Normaliza la modalidad a `Presencial` o `Online`.
 * Si `estricto` es true, retorna null frente a valores vacíos o desconocidos.
 */
function normalizarModalidad(valor, { estricto = false, defecto = 'Online' } = {}) {
  if (!valor || typeof valor !== 'string' || !valor.trim()) {
    return estricto ? null : defecto;
  }
  const low = valor.trim().toLowerCase();
  if (low.includes('presencial') || low.includes('oficina') || low.includes('terreno')) {
    return 'Presencial';
  }
  if (low.includes('online') || low.includes('virtual') || low.includes('meet') || low.includes('zoom') || low.includes('videollamada')) {
    return 'Online';
  }
  return estricto ? null : defecto;
}

function horaAMinutos(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

const DETALLE_ONLINE_DEFECTO = 'Google Meet (enlace se envía al confirmar)';
const DETALLE_PRESENCIAL_OFICINA = 'Oficina InterChile Clima SpA (Santiago)';
const DETALLE_PRESENCIAL_DEFECTO = 'Por confirmar dirección en terreno / Oficina InterChile';

/**
 * Construye el detalle operativo según la modalidad (`Online` -> enlace/plataforma; `Presencial` -> dirección o sede).
 */
function construirDetalleModalidad({
  modalidad,
  detalle_modalidad,
  direccion,
  comuna,
  usarDefectoPresencial = true,
} = {}) {
  const mod = normalizarModalidad(modalidad, { defecto: 'Online' });
  const rawDetalle = typeof detalle_modalidad === 'string' ? detalle_modalidad.trim() : '';
  if (rawDetalle) return rawDetalle;

  if (mod === 'Presencial') {
    const ubicacionCliente = [direccion, comuna]
      .map((v) => (typeof v === 'string' ? v.trim() : ''))
      .filter(Boolean)
      .join(', ');
    if (ubicacionCliente) return ubicacionCliente;
    return usarDefectoPresencial ? DETALLE_PRESENCIAL_DEFECTO : '';
  }

  return DETALLE_ONLINE_DEFECTO;
}

/**
 * Valida reglas específicas según modalidad: una reserva `Presencial` creada desde
 * Dashboard exige dirección en terreno o confirmación de Oficina InterChile.
 */
function validarDetalleModalidad({
  modalidad,
  detalle_modalidad,
  origen = 'dashboard',
  requerirDetallePresencial = false,
} = {}) {
  const mod = normalizarModalidad(modalidad, { defecto: 'Online' });
  const detalleTrim = typeof detalle_modalidad === 'string' ? detalle_modalidad.trim() : '';

  if (mod === 'Presencial' && (origen === 'dashboard' || requerirDetallePresencial)) {
    if (!detalleTrim || detalleTrim.length < 4 || detalleTrim === DETALLE_PRESENCIAL_DEFECTO) {
      return {
        ok: false,
        status: 400,
        error: 'missing_detalle_presencial',
        codigo: 'LUGAR_PRESENCIAL_REQUERIDO',
        message: 'Para una reunión Presencial debes indicar la dirección exacta en terreno o seleccionar Oficina InterChile.',
      };
    }
  }

  return {
    ok: true,
    detalle_modalidad: construirDetalleModalidad({
      modalidad: mod,
      detalle_modalidad: detalleTrim,
      usarDefectoPresencial: true,
    }),
  };
}

/**
 * Determina si una fecha `YYYY-MM-DD` cae en día hábil laboral (lunes=1 a viernes=5).
 */
function esDiaHabilReunion(fechaStr) {
  const norm = normalizarFechaReunion(fechaStr);
  if (!norm) return false;
  const [y, m, d] = norm.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow >= 1 && dow <= 5;
}

/**
 * Retorna el próximo día hábil (`YYYY-MM-DD`) posterior a la fecha indicada.
 */
function siguienteDiaHabil(fechaStr) {
  const norm = normalizarFechaReunion(fechaStr) || fechaHoyChile();
  const [y, m, d] = norm.split('-').map(Number);
  const cursor = new Date(Date.UTC(y, m - 1, d));
  do {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  } while (cursor.getUTCDay() === 0 || cursor.getUTCDay() === 6);
  return cursor.toISOString().slice(0, 10);
}

/**
 * Normaliza la duración en bloques de 1 hora (1 a 5 bloques consecutivos dentro de la misma jornada).
 */
function normalizarDuracionBloques(valor, { defecto = 1 } = {}) {
  if (valor === undefined || valor === null || valor === '') return defecto;
  const n = Number(valor);
  if (!Number.isInteger(n) || n < 1 || n > MAX_DURACION_BLOQUES) {
    return null;
  }
  return n;
}

/**
 * Expande una hora de inicio y duración (`duracionBloques`) en los bloques horarios ocupados,
 * validando que no cruce la colación (13:00–14:00) ni exceda el cierre de jornada (18:00 → 19:00).
 */
function expandirBloquesReunion(horaInicio, duracionBloques = 1) {
  const horaNorm = normalizarHoraReunion(String(horaInicio || ''));
  const dur = normalizarDuracionBloques(duracionBloques, { defecto: null });
  if (!dur) {
    return {
      ok: false,
      status: 400,
      error: 'duracion_invalida',
      codigo: 'DURACION_INVALIDA',
      bloques: [],
      message: `La duración debe ser entre 1 y ${MAX_DURACION_BLOQUES} bloques horarios de 1 hora.`,
    };
  }
  if (!horaNorm || !BLOQUES_HORARIOS_BENJAMIN.includes(horaNorm)) {
    return {
      ok: false,
      status: 400,
      error: 'fuera_de_horario',
      codigo: 'FUERA_DE_HORARIO',
      bloques: [],
      message: `El horario solicitado (${String(horaInicio || '').trim() || 'inválido'}) está fuera de los bloques de atención de Benjamín Yáñez (09:00–12:00 y 14:00–18:00).`,
    };
  }

  const esManana = BLOQUES_MANANA.includes(horaNorm);
  const turno = esManana ? BLOQUES_MANANA : BLOQUES_TARDE;
  const idx = turno.indexOf(horaNorm);
  if (idx + dur > turno.length) {
    const limiteTxt = esManana ? 'la hora de colación (13:00–14:00 hrs)' : 'el cierre de jornada (19:00 hrs)';
    return {
      ok: false,
      status: 400,
      error: 'duracion_excede_jornada',
      codigo: 'DURACION_EXCEDE_JORNADA',
      bloques: [],
      message: `Una reserva de ${dur} hora(s) comenzando a las ${horaNorm} hrs sobrepasa ${limiteTxt}. Elige un bloque más temprano.`,
    };
  }

  return {
    ok: true,
    duracion_bloques: dur,
    bloques: turno.slice(idx, idx + dur),
  };
}

/**
 * Formatea rango legible ("10:00–12:00") para un bloque de inicio y duración.
 */
function formatearRangoHorarioReunion(horaInicio, duracionBloques = 1) {
  const horaNorm = normalizarHoraReunion(String(horaInicio || '')) || String(horaInicio || '');
  if (!/^\d{2}:\d{2}$/.test(horaNorm)) return horaNorm;
  const dur = normalizarDuracionBloques(duracionBloques, { defecto: 1 }) || 1;
  const startH = Number(horaNorm.slice(0, 2));
  const endH = startH + dur;
  return `${horaNorm}–${String(endH).padStart(2, '0')}:00`;
}

/**
 * Valida reglas operativas reales de la agenda de Benjamín Yáñez:
 * - Solo días hábiles (lunes a viernes).
 * - Sin fechas pasadas respecto a `hoy` (zona Chile).
 * - Exclusivamente dentro de `BLOQUES_HORARIOS_BENJAMIN` y sin cruzar colación / cierre.
 */
function validarReglaHorarioBenjamin({ fecha, hora, duracion_bloques = 1, hoy = null } = {}) {
  const dur = normalizarDuracionBloques(duracion_bloques, { defecto: null });
  if (!dur) {
    return {
      ok: false,
      status: 400,
      error: 'duracion_invalida',
      codigo: 'DURACION_INVALIDA',
      message: `La duración debe ser entre 1 y ${MAX_DURACION_BLOQUES} bloques horarios de 1 hora.`,
    };
  }

  const fechaNorm = normalizarFechaReunion(String(fecha || ''));
  if (!fechaNorm) {
    return {
      ok: false,
      status: 400,
      error: 'invalid_fecha_reunion',
      codigo: 'FECHA_INVALIDA',
      message: 'El campo fecha_reunion debe tener formato YYYY-MM-DD válido',
    };
  }

  const hoyRef = hoy ? normalizarFechaReunion(String(hoy)) : fechaHoyChile();
  if (hoyRef && fechaNorm < hoyRef) {
    const proximo = esDiaHabilReunion(hoyRef) ? hoyRef : siguienteDiaHabil(hoyRef);
    return {
      ok: false,
      status: 400,
      error: 'fecha_pasada',
      codigo: 'FECHA_PASADA',
      proximo_dia_habil: proximo,
      sugerencias: ['09:00', '10:00', '11:00'],
      message: `No es posible agendar reuniones en fechas pasadas (${fechaNorm}). Próximo día hábil disponible: ${proximo}.`,
    };
  }

  if (!esDiaHabilReunion(fechaNorm)) {
    const proximo = siguienteDiaHabil(fechaNorm);
    return {
      ok: false,
      status: 400,
      error: 'dia_inhabil',
      codigo: 'DIA_INHABIL',
      proximo_dia_habil: proximo,
      sugerencias: ['09:00', '10:00', '11:00'],
      message: `Benjamín Yáñez atiende reuniones exclusivamente de lunes a viernes (09:00–12:00 y 14:00–18:00 hrs). El ${fechaNorm} es fin de semana; próximo día hábil: ${proximo}.`,
    };
  }

  const horaNorm = normalizarHoraReunion(String(hora || ''));
  if (!horaNorm || !BLOQUES_HORARIOS_BENJAMIN.includes(horaNorm)) {
    const rawMatch = /^(\d{1,2})(?::(\d{2}))?/.exec(String(hora || '').trim());
    const minSolicitado = rawMatch
      ? Math.min(Number(rawMatch[1]), 23) * 60 + Math.min(Number(rawMatch[2] || 0), 59)
      : 9 * 60;
    const sugs = BLOQUES_HORARIOS_BENJAMIN
      .filter((b) => expandirBloquesReunion(b, dur).ok)
      .sort((a, b) => Math.abs(horaAMinutos(a) - minSolicitado) - Math.abs(horaAMinutos(b) - minSolicitado))
      .slice(0, 3);
    return {
      ok: false,
      status: 400,
      error: 'fuera_de_horario',
      codigo: 'FUERA_DE_HORARIO',
      sugerencias: sugs,
      message: `El horario solicitado (${String(hora || '').trim() || 'inválido'}) está fuera de los bloques de atención de Benjamín Yáñez (lunes a viernes de 09:00 a 12:00 y 14:00 a 18:00 hrs; 13:00 colación).`,
    };
  }

  const exp = expandirBloquesReunion(horaNorm, dur);
  if (!exp.ok) {
    return {
      ...exp,
      sugerencias: sugerirHorariosCercanos(horaNorm, [], 3, dur),
    };
  }

  return {
    ok: true,
    fecha: fechaNorm,
    hora: horaNorm,
    duracion_bloques: dur,
    bloques: exp.bloques,
  };
}

/**
 * Calcula bloques disponibles y ocupados para una fecha determinada,
 * expandiendo cada cita activa según su `duracion_bloques`.
 */
function calcularDisponibilidadDia(fecha, horasOReunionesOcupadas = []) {
  const ocupadosSet = new Set();
  for (const item of horasOReunionesOcupadas || []) {
    if (typeof item === 'string') {
      const h = normalizarHoraReunion(item) || item;
      ocupadosSet.add(h);
    } else if (item && typeof item === 'object') {
      const hIni = normalizarHoraReunion(String(item.hora_reunion || item.hora || ''));
      const dur = normalizarDuracionBloques(item.duracion_bloques, { defecto: 1 }) || 1;
      const exp = hIni ? expandirBloquesReunion(hIni, dur) : null;
      if (exp && exp.ok) {
        exp.bloques.forEach((b) => ocupadosSet.add(b));
      } else if (hIni) {
        ocupadosSet.add(hIni);
      }
    }
  }
  const disponibles = BLOQUES_HORARIOS_BENJAMIN.filter((b) => !ocupadosSet.has(b));
  const ocupados = [...ocupadosSet].sort();

  return {
    fecha,
    bloques_totales: [...BLOQUES_HORARIOS_BENJAMIN],
    ocupados,
    disponibles,
  };
}

/**
 * Sugiere los bloques libres más cercanos en minutos a la hora solicitada donde quepa `duracionBloques` (CA-3).
 */
function sugerirHorariosCercanos(horaSolicitada, horasOcupadas = [], max = 3, duracionBloques = 1) {
  const ocupadosSet = new Set(horasOcupadas || []);
  const normHora = normalizarHoraReunion(horaSolicitada) || '10:00';
  const dur = normalizarDuracionBloques(duracionBloques, { defecto: 1 }) || 1;
  const targetMin = horaAMinutos(normHora);

  return BLOQUES_HORARIOS_BENJAMIN
    .filter((b) => {
      if (b === normHora) return false;
      const exp = expandirBloquesReunion(b, dur);
      return exp.ok && exp.bloques.every((slot) => !ocupadosSet.has(slot));
    })
    .sort((a, b) => Math.abs(horaAMinutos(a) - targetMin) - Math.abs(horaAMinutos(b) - targetMin))
    .slice(0, max);
}

/**
 * Redacta la confirmación o el aviso de horario ocupado para WhatsApp (CA-1 / CA-3).
 */
function construirMensajeReunionWhatsApp(respuestaBase, resultadoReserva, { fecha, hora, modalidad, duracion_bloques = 1 } = {}) {
  if (!resultadoReserva) return respuestaBase;

  if (resultadoReserva.ok && resultadoReserva.data) {
    const r = resultadoReserva.data;
    const estadoLegible = r.estado === 'confirmada'
      ? 'Confirmada'
      : 'Ingresada (pendiente de confirmación comercial)';
    const modNorm = normalizarModalidad(r.modalidad, { defecto: 'Online' });
    const detalleMod = construirDetalleModalidad({
      modalidad: modNorm,
      detalle_modalidad: r.detalle_modalidad,
      usarDefectoPresencial: true,
    });
    const lineaModalidad = modNorm === 'Presencial'
      ? `• Modalidad: 📍 Presencial — Lugar: ${detalleMod}`
      : `• Modalidad: 💻 Online — ${detalleMod}`;
    const durBloques = normalizarDuracionBloques(r.duracion_bloques, { defecto: 1 }) || 1;
    const fechaHoraLinea = durBloques > 1
      ? `• Fecha: ${r.fecha_reunion} de ${formatearRangoHorarioReunion(r.hora_reunion, durBloques)} hrs (${durBloques}h)`
      : `• Fecha: ${r.fecha_reunion} a las ${r.hora_reunion} hrs`;
    const bloqueConfirmacion = [
      `📅 *Solicitud de reunión registrada con Benjamín Yáñez* (Reserva #R-${r.id})`,
      `• Estado: ${estadoLegible}`,
      fechaHoraLinea,
      lineaModalidad,
      `• Contacto: Benjamin@interchileclima.cl / +56 9 9440 2632`,
    ].join('\n');

    const base = (respuestaBase || '').trim();
    return base ? `${base}\n\n${bloqueConfirmacion}` : bloqueConfirmacion;
  }

  const durReq = normalizarDuracionBloques(duracion_bloques, { defecto: 1 }) || 1;
  const rangoSolicitado = durReq > 1 && hora
    ? `de ${formatearRangoHorarioReunion(hora, durReq)} hrs (${durReq}h)`
    : `a las ${hora || 'la hora indicada'} hrs`;

  if (resultadoReserva.status === 409) {
    const sugerencias = Array.isArray(resultadoReserva.sugerencias) ? resultadoReserva.sugerencias : [];
    const opcionesTxt = sugerencias.length > 0
      ? `Horarios disponibles más cercanos para el ${fecha}: ${sugerencias.map((h) => durReq > 1 ? `${formatearRangoHorarioReunion(h, durReq)} hrs` : `${h} hrs`).join(', ')}.`
      : `No quedan bloques libres para el ${fecha}; por favor indícame otro día hábil.`;

    return (
      `⚠️ El horario ${fecha} ${rangoSolicitado} (${modalidad || 'Online'}) con Benjamín Yáñez ya se encuentra ocupado.\n` +
      `${opcionesTxt}\n` +
      `Indícame cuál prefieres para registrar tu solicitud.`
    );
  }

  if (resultadoReserva.status === 400) {
    const detalle = resultadoReserva.message || 'El horario indicado está fuera de la jornada hábil de atención.';
    const sugerencias = Array.isArray(resultadoReserva.sugerencias) ? resultadoReserva.sugerencias : [];
    const diaSug = resultadoReserva.proximo_dia_habil || fecha || 'un día hábil';
    const sugTxt = sugerencias.length > 0
      ? `\nBloques disponibles sugeridos (${diaSug}): ${sugerencias.map((h) => durReq > 1 ? `${formatearRangoHorarioReunion(h, durReq)} hrs` : `${h} hrs`).join(', ')}.`
      : '';

    return (
      `⚠️ No fue posible agendar la reunión para ${fecha || 'la fecha indicada'} ${hora ? rangoSolicitado : 'en la hora indicada'}.\n` +
      `${detalle}${sugTxt}\n` +
      `Indícame qué día hábil (lunes a viernes) y bloque horario prefieres para dejar ingresada tu reunión.`
    );
  }

  return respuestaBase;
}

/**
 * Detecta si el mensaje consulta por días u horarios disponibles para agendar visita/reunión
 * sin haber fijado un bloque horario concreto.
 */
function esConsultaDisponibilidadAgenda(texto) {
  if (typeof texto !== 'string' || !texto.trim()) return false;
  const norm = texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  return (
    /\b(?:que|cual(?:es)?)\s+(?:dias?|fechas?|horarios?|horas?|bloques?)\b[\s\S]{0,40}\b(?:disponib|libres?|tienes?|tiene|hay|puedes?)\b/i.test(norm) ||
    /\b(?:dias?|horarios?|horas?|bloques?|fechas?)\s+(?:disponibles?|libres?)\b/i.test(norm) ||
    /\bcuando\s+(?:tienes?|tiene|hay|puedes?|podemos)\b[\s\S]{0,30}\b(?:disponib|hora|reunion|visita|ir|agend)/i.test(norm) ||
    /\bdisponibilidad\s+(?:de\s+)?(?:benjamin|agenda|visita|reunion|horarios?|dias?)\b/i.test(norm) ||
    /\bque\s+disponibilidad\s+(?:tienes?|hay|tienen)\b/i.test(norm)
  );
}

/**
 * Formatea una fecha YYYY-MM-DD como etiqueta legible en español chileno (ej. "Lunes 14/12").
 */
function formatearEtiquetaDiaReunion(fechaIso) {
  const norm = normalizarFechaReunion(fechaIso);
  if (!norm) return String(fechaIso || '');
  const [y, m, d] = norm.split('-').map(Number);
  try {
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const parts = new Intl.DateTimeFormat('es-CL', {
      timeZone: 'UTC',
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
    }).formatToParts(dt);
    const weekdayRaw = parts.find((p) => p.type === 'weekday')?.value || '';
    const day = parts.find((p) => p.type === 'day')?.value || String(d).padStart(2, '0');
    const month = parts.find((p) => p.type === 'month')?.value || String(m).padStart(2, '0');
    const weekday = weekdayRaw
      ? weekdayRaw.charAt(0).toUpperCase() + weekdayRaw.slice(1)
      : '';
    return weekday ? `${weekday} ${day}/${month}` : `${day}/${month}`;
  } catch (_) {
    return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
  }
}

/**
 * Calcula bloques libres para una fecha puntual descontando reuniones activas,
 * horas ya transcurridas de hoy y bloques donde no quepa `duracionBloques`.
 */
function calcularBloquesLibresFecha(fechaNorm, reunionesDia, { hoyRef, horaActual, duracionBloques }) {
  const disp = calcularDisponibilidadDia(fechaNorm, reunionesDia);
  const libresSet = new Set(disp.disponibles);

  return disp.disponibles.filter((bloque) => {
    if (hoyRef && fechaNorm === hoyRef && horaActual && bloque <= horaActual) {
      return false;
    }
    if (duracionBloques <= 1) return true;
    const exp = expandirBloquesReunion(bloque, duracionBloques);
    return exp.ok && exp.bloques.every((slot) => libresSet.has(slot));
  });
}

/**
 * Obtiene los próximos días hábiles con disponibilidad real en la agenda de Benjamín Yáñez.
 */
function obtenerProximosDiasDisponibles({
  reuniones = [],
  desdeFecha = null,
  horaActual = undefined,
  diasObjetivo = 3,
  fechaEspecifica = null,
  duracionBloques = 1,
} = {}) {
  const ahoraChile = timestampAFechaHoraChile(new Date());
  const hoyRef = normalizarFechaReunion(desdeFecha || '') || ahoraChile?.fecha || fechaHoyChile();
  const horaRef =
    horaActual !== undefined
      ? horaActual
      : desdeFecha
        ? null
        : (ahoraChile?.hora || null);
  const dur = normalizarDuracionBloques(duracionBloques, { defecto: 1 }) || 1;
  const maxDias = Math.max(1, Math.min(7, Number(diasObjetivo) || 3));

  const porFecha = new Map();
  for (const r of Array.isArray(reuniones) ? reuniones : []) {
    if (!r || String(r.estado || '').toLowerCase() === 'cancelada') continue;
    const f = normalizarFechaReunion(String(r.fecha_reunion || ''));
    if (!f) continue;
    if (!porFecha.has(f)) porFecha.set(f, []);
    porFecha.get(f).push(r);
  }

  const fechaEspNorm = normalizarFechaReunion(String(fechaEspecifica || ''));
  const dias = [];

  if (fechaEspNorm && fechaEspNorm >= hoyRef && esDiaHabilReunion(fechaEspNorm)) {
    const libres = calcularBloquesLibresFecha(fechaEspNorm, porFecha.get(fechaEspNorm) || [], {
      hoyRef,
      horaActual: horaRef,
      duracionBloques: dur,
    });
    if (libres.length > 0) {
      dias.push({
        fecha: fechaEspNorm,
        etiqueta: formatearEtiquetaDiaReunion(fechaEspNorm),
        disponibles: libres,
        duracion_bloques: dur,
      });
    }
  }

  if (dias.length === 0) {
    const [y, m, d] = hoyRef.split('-').map(Number);
    const cursor = new Date(Date.UTC(y, m - 1, d));
    for (let i = 0; i < 14 && dias.length < maxDias; i += 1) {
      const f = cursor.toISOString().slice(0, 10);
      if (esDiaHabilReunion(f)) {
        const libres = calcularBloquesLibresFecha(f, porFecha.get(f) || [], {
          hoyRef,
          horaActual: horaRef,
          duracionBloques: dur,
        });
        if (libres.length > 0) {
          dias.push({
            fecha: f,
            etiqueta: formatearEtiquetaDiaReunion(f),
            disponibles: libres,
            duracion_bloques: dur,
          });
        }
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }

  return {
    ok: true,
    desde_fecha: hoyRef,
    fecha_consultada: fechaEspNorm || null,
    duracion_bloques: dur,
    dias,
  };
}

/**
 * Redacta en WhatsApp los días y bloques horarios realmente disponibles de Benjamín Yáñez.
 */
function construirMensajeDisponibilidadWhatsApp(
  respuestaBase,
  resumenDisponibilidad,
  { modalidad = 'No especificada', duracion_bloques = 1, necesitaDireccionPresencial = false } = {}
) {
  const dias = Array.isArray(resumenDisponibilidad?.dias) ? resumenDisponibilidad.dias : [];
  if (dias.length === 0) return respuestaBase;

  const dur = normalizarDuracionBloques(duracion_bloques, { defecto: 1 }) || 1;
  const modLabel =
    modalidad === 'Online'
      ? ' (Online)'
      : modalidad === 'Presencial'
        ? ' (Presencial)'
        : '';

  const lineasDias = dias.map((dia) => {
    const slotsTxt = dia.disponibles
      .map((h) => (dur > 1 ? formatearRangoHorarioReunion(h, dur) : h))
      .join(', ');
    return `• *${dia.etiqueta}* (${dia.fecha}): ${slotsTxt} hrs`;
  });

  const preguntaCierre =
    modalidad === 'Presencial' && necesitaDireccionPresencial
      ? `👉 Indícame qué día, horario${modLabel} y tu dirección exacta en terreno (o si prefieres Oficina InterChile) te acomoda para dejar registrada tu visita.`
      : `👉 Indícame qué día y horario${modLabel} te acomoda para dejar registrada tu reunión de inmediato.`;

  const bloqueDisponibilidad = [
    `📅 *Disponibilidad real de Benjamín Yáñez (Lunes a Viernes)*:`,
    ...lineasDias,
    '',
    preguntaCierre,
  ].join('\n');

  const base = (respuestaBase || '').trim();
  return base ? `${base}\n\n${bloqueDisponibilidad}` : bloqueDisponibilidad;
}

module.exports = {
  BLOQUES_MANANA,
  BLOQUES_TARDE,
  BLOQUES_HORARIOS_BENJAMIN,
  MAX_DURACION_BLOQUES,
  MODALIDADES_VALIDAS,
  ESTADOS_REUNION_VALIDOS,
  DETALLE_ONLINE_DEFECTO,
  DETALLE_PRESENCIAL_OFICINA,
  DETALLE_PRESENCIAL_DEFECTO,
  fechaHoyChile,
  timestampAFechaHoraChile,
  fechaHoraChileAIsoUTC,
  normalizarFechaReunion,
  normalizarHoraReunion,
  normalizarDuracionBloques,
  expandirBloquesReunion,
  formatearRangoHorarioReunion,
  normalizarModalidad,
  construirDetalleModalidad,
  validarDetalleModalidad,
  esDiaHabilReunion,
  siguienteDiaHabil,
  validarReglaHorarioBenjamin,
  calcularDisponibilidadDia,
  sugerirHorariosCercanos,
  construirMensajeReunionWhatsApp,
  esConsultaDisponibilidadAgenda,
  formatearEtiquetaDiaReunion,
  obtenerProximosDiasDisponibles,
  construirMensajeDisponibilidadWhatsApp,
};
