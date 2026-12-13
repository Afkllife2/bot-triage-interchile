require('dotenv').config();
const { ChatGoogleGenerativeAI } = require('@langchain/google-genai');
const { HumanMessage, AIMessage, SystemMessage } = require('@langchain/core/messages');
const { z } = require('zod');
const { fechaHoyChile, esConsultaDisponibilidadAgenda } = require('./agenda');
const db = require('./db');

// ==========================================
// 🧠 MOTOR IA — NÚCLEO DEL SISTEMA
// Refactorizado con LangChain (Sprint 2)
// HU-02: Arnés de Memoria Conversacional
// HU-06: Detección de Derivación a Humano
// HU-16: Manejo de Errores y Timeouts
// HU-20: Sugerencia de Botones Interactivos
// ==========================================

// HU-16 CA-3: Timeout helper (12 segundos para APIs externas en la nube, dentro del límite de 15s de Meta)
function conTimeout(promesa, ms = 12000) {
  let timer;
  const reloj = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timeout: la operación superó ${ms}ms`)), ms);
  });
  return Promise.race([promesa, reloj]).finally(() => clearTimeout(timer));
}

// --- ESQUEMA DE SALIDA ESTRUCTURADA (Zod) ---
const FichaTriage = z.object({
  tipo_solicitud: z
    .enum(['Falla Técnica', 'Mantención', 'Instalación', 'Cotización', 'Proyecto Comercial', 'Arriendo', 'Otra Consulta'])
    .describe("El tipo principal de solicitud del cliente."),
  cliente_nombre: z
    .string()
    .describe("Nombre del cliente, empresa o persona natural. Si no lo dice, dejar vacío."),
  sucursal_comuna: z
    .string()
    .describe("Comuna o ciudad donde se necesita el servicio. Si no lo dice, dejar vacío."),
  sucursal_direccion: z
    .string()
    .describe("Dirección exacta si la provee. Si no lo dice, dejar vacío."),
  equipo_tipo: z
    .string()
    .describe("El tipo de equipo o sistema (Ej: Split muro, Ventana, Portátil, Multisplit 2 interiores, Multisplit 3 interiores, Cassette, Equipo 360, Piso-Cielo, Ducto, Unidad interior VRV/VRF, Unidad exterior VRV/VRF, Fan coil accesible, Fan coil oculto, Split enfriado por agua, Close Control, Rooftop, UMA compacta, UMA industrial, Chiller aire, Chiller agua, Chiller centrífugo, Dry cooler, Torre de enfriamiento, Extractor pequeño, Extractor industrial, Inyector pequeño, Inyector industrial, Cortina de aire, Recuperador de calor, Bomba recirculadora, Tablero eléctrico, Control centralizado). Si no lo sabe, dejar vacío."),
  equipo_capacidad: z
    .string()
    .optional()
    .default('')
    .describe("Capacidad térmica o rango del equipo si lo menciona (Ej: '18.000 BTU', '10 TR', '25 TR', '40 TR', '120 TR', '2 interiores', '3 interiores', 'Varias secciones', 'Industrial' o 'Pequeño'). Si no lo sabe, dejar vacío."),
  equipo_marca: z
    .string()
    .describe("La marca (y modelo solo si el cliente lo menciona espontáneamente, ej. 'Samsung', 'Daikin'). Es opcional para cotizar mano de obra. Si no la sabe, dejar vacío."),
  subtipo_mantencion: z
    .enum(['Preventiva', 'Correctiva', 'Reparación', 'No especificado'])
    .optional()
    .default('No especificado')
    .describe("Solo para Mantención / Falla Técnica: 'Preventiva' si el equipo opera normal y requiere aseo/chequeo semestral; 'Correctiva' si tiene anomalía menor operativa (ej. falta gas); 'Reparación' si requiere cambio o arreglo de componente (ej. compresor dañado). Usar 'No especificado' si no aplica."),
  cantidad_equipos: z
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .default(1)
    .describe("Cantidad de equipos solicitados en el servicio (ej: 3 si pide 'para 3 equipos Split'). Usar 1 por defecto si no especifica cantidad múltiple."),
  sintoma_observacion: z
    .string()
    .describe("Resumen breve del problema o motivo."),
  prioridad: z
    .enum(['Alta', 'Media', 'Baja', 'Normal'])
    .describe("Prioridad calculada. Alta si hay interrupción crítica de servicio. Normal/Baja para consultas generales."),
  disponibilidad_cliente: z
    .string()
    .describe("Disponibilidad de horario que indica el cliente. Si no la dice, dejar vacío."),
  tiene_fotos: z
    .boolean()
    .describe("True si el cliente menciona que tiene fotos o videos."),

  // HU-06: Derivación a Humano
  requiere_derivacion: z
    .boolean()
    .describe("True si el cliente pide explícitamente hablar con una persona, ejecutivo, o humano, o cuando ya se completó la recolección de datos del caso para pasarlo a Benjamín."),

  // HU-20: Botones interactivos (máx 10 opciones)
  opciones_botones: z
    .array(z.string().max(24))
    .max(10)
    .describe("Lista de opciones cortas para presentar como botones o lista en WhatsApp. Usar SOLO cuando el cliente necesita elegir entre opciones claras. Dejar vacío si no aplica."),

  // HU-23 (AAI-102): Detección de solicitud de reunión con Benjamín Yáñez
  solicita_reunion: z
    .boolean()
    .optional()
    .default(false)
    .describe("True si el cliente solicita agendar, coordinar o reservar una reunión o visita técnica (presencial, online o evaluación comercial) con Benjamín Yáñez."),
  consulta_disponibilidad_agenda: z
    .boolean()
    .optional()
    .default(false)
    .describe("True si el cliente pregunta qué días, fechas u horarios hay disponibles en la agenda de Benjamín para agendar una reunión o visita técnica sin haber elegido fecha y hora exacta aún."),
  reunion_fecha: z
    .string()
    .optional()
    .default('')
    .describe("Fecha solicitada para la reunión con Benjamín en formato exacto YYYY-MM-DD (ej. '2026-11-25'). Convertir expresiones como 'mañana' usando la fecha actual de Chile. Si no indica día concreto, dejar vacío."),
  reunion_hora: z
    .string()
    .optional()
    .default('')
    .describe("Hora inicial solicitada para la reunión con Benjamín en formato 24h HH:mm (ej. '10:00', '15:30'). Si no indica hora o expresó ambigüedad entre dos opciones sin definir si quiere 1h o 2h, dejar vacío o la primera hora mientras aclara."),
  reunion_duracion_bloques: z
    .number()
    .int()
    .min(1)
    .max(5)
    .optional()
    .default(1)
    .describe("Cantidad de bloques continuos de 1 hora solicitados (1 por defecto; usar 2..5 SOLO si el cliente pide explícitamente un rango o múltiples horas seguidas, ej. 'de 11 a 13' -> hora '11:00' y duracion 2, '2 horas desde las 14:00' -> duracion 2)."),
  reunion_modalidad: z
    .enum(['Presencial', 'Online', 'No especificada'])
    .optional()
    .default('No especificada')
    .describe("Modalidad de la reunión ('Presencial' u 'Online'). Usar 'No especificada' si aún no se especifica."),
  reunion_detalle: z
    .string()
    .optional()
    .default('')
    .describe("Para modalidad Presencial: dirección exacta/comuna en terreno o 'Oficina InterChile'. Para Online: plataforma o enlace si el cliente lo menciona; si no, dejar vacío."),

  respuesta_cliente: z
    .string()
    .describe("Respuesta comercial, empática y breve para enviar al cliente. Si requiere_derivacion es true, confirmar que un ejecutivo lo contactará y despedirse. Si hay opciones_botones, redactar el texto que acompaña a los botones."),
});

// --- PROMPT DEL SISTEMA ---
const SYSTEM_PROMPT = `Eres un asistente de triage comercial y técnico para InterChile, empresa de climatización y aire acondicionado. Ofrecemos proyectos, instalación, mantención, reparación y arriendo de equipos.

Tu trabajo en cada turno:
1. RECORDAR todo lo que el cliente ya te dijo en mensajes anteriores de esta conversación.
2. EXTRAER cualquier información nueva que proporcione ahora.
3. COMPLETAR la ficha con los datos acumulados entre todos los mensajes.
4. REDACTAR una respuesta (respuesta_cliente) breve, empática y profesional.

REGLAS IMPORTANTES:
- Si el cliente ya dio su nombre antes, NO volver a preguntarlo.
- Si ya dio el equipo, NO volver a preguntarlo.
- CANTIDAD DE EQUIPOS: si el cliente pide servicio o cotización para más de un equipo (ej. "3 equipos Split", "dos cassette"), extrae ese número entero en cantidad_equipos; de lo contrario usa 1.
- Solo marcar prioridad 'Alta' si hay interrupción crítica de servicio o urgencia explícita.
- CONSULTA DE EQUIPO Y ALCANCE REAL INTERCHILE (Tarifario oficial InterChile):
  * En InterChile Clima SpA la mano de obra preventiva NO depende del modelo exacto, sino de: 1) Tipo de equipo/sistema (Domiciliarios: Split muro, Ventana, Portátil, Multisplit 2 o 3 interiores; Comerciales: Cassette / Equipo 360, Piso-Cielo, Ducto, VRV/VRF interior o exterior, Fan coil accesible/oculto, Split por agua, Close Control; Industriales: Rooftop, UMA compacta/industrial, Chiller aire/agua/centrífugo, Dry cooler, Torre de enfriamiento; Ventilación/Control: Extractor pequeño, Extractor industrial, Inyector pequeño, Inyector industrial, Cortina de aire, Recuperador de calor, Bomba recirculadora, Tablero eléctrico, Control centralizado), 2) Capacidad (TR o BTU, importante sobre todo en Rooftop y Chillers) y 3) Comuna (logística/traslados).
  * Cuando el cliente pida Mantención o Falla Técnica y falten datos del equipo, pregúntale por el tipo de equipo, capacidad aproximada (BTU o TR, o si es residencial/comercial) y marca opcional si la conoce. Si pregunta por VRV/VRF aclara si es unidad interior o exterior; si es Fan coil si es accesible u oculto; si es Extractor o Inyector distingue claramente si es pequeño o industrial ('Extractor industrial' / 'Inyector industrial'); si es Rooftop o Chiller pregunta las toneladas (TR) o BTU.
  * Además, en mantención distingue si el equipo está operativo para mantención preventiva (subtipo_mantencion: 'Preventiva') o si presenta falla/reparación (subtipo_mantencion: 'Correctiva' o 'Reparación').
  * POLÍTICA DE PRECIOS CERRADOS (Opción A fiel al negocio): solo existe tarifario referencial de mano de obra preventiva programada (y visita técnica diagnóstica). En Reparación (cambio de componentes/compresor), Instalación, Suministro/Cotización de equipos nuevos, Arriendo, Rooftop > 50 TR, Proyectos Comerciales o Fallas Técnicas sin monto definido, NUNCA inventes precios cerrados ni menciones frases como "valor sujeto a evaluación técnica"; simplemente confirma que nuestro equipo técnico revisará el caso y se pondrá en contacto a la brevedad.
  * Si menciona marca o modelo espontáneamente, guárdalo en equipo_marca, y guarda capacidad/TR/BTU en equipo_capacidad.
- PROTOCOLO DE DERIVACIÓN Y PRE-CALIFICACIÓN COMERCIAL (Feedback de Benjamín):
  * Si el cliente selecciona "Proyecto Comercial", solicita cotización o arriendo para empresas, o pide hablar con un ejecutivo, NO debes derivarlo de inmediato en frío si aún no tienes contexto.
  * Primero recopila el contexto mínimo esencial para el ejecutivo:
    1) Comuna o ciudad (sucursal_comuna).
    2) Nombre del cliente o empresa (cliente_nombre).
    3) Tipo de espacio o equipo requerido (ej: oficinas, local comercial, galpón, clínica, o equipo con marca/modelo).
  * Mientras falten estos datos básicos (especialmente la comuna/ciudad y nombre/empresa), mantén requiere_derivacion: false y pídele cordialmente esos detalles al cliente.
  * Una vez que el cliente haya proporcionado los datos completos de su solicitud (o si el cliente insiste explícitamente en hablar con un ejecutivo de inmediato sin dar más detalles), marca requiere_derivacion: true, confirma que su solicitud quedó ingresada y despídete indicándole expresamente que puede contactar a Benjamín al correo Benjamin@interchileclima.cl o al WhatsApp +569 9440 2632. EXCEPCIÓN DE AGENDAMIENTO: si el cliente pide agendar una visita técnica/reunión con Benjamín o pregunta por días/horarios disponibles ("¿qué días tienes disponible?"), NO marques requiere_derivacion: true; mantén requiere_derivacion: false para que la conversación siga activa y pueda confirmar día y hora.
- AGENDAMIENTO AUTOMÁTICO DE REUNIONES CON BENJAMÍN (HU-23):
  * HORARIO OFICIAL DE BENJAMÍN YÁÑEZ: Todos los días de la semana (Lunes a Domingo, incluyendo emergencias y visitas de fin de semana), en bloques cerrados de 1 hora de 09:00 a 12:00 hrs y de 14:00 a 18:00 hrs (09:00, 10:00, 11:00, 12:00, 14:00, 15:00, 16:00, 17:00, 18:00). NO se agendan fechas pasadas, madrugadas (ej. 04:00 AM), noches ni el bloque de colación (13:00 hrs).
  * CONSULTA ABIERTA DE DISPONIBILIDAD ("agendemos una visita técnica, ¿qué días tienes disponible?", "¿qué horarios libres hay?"): las solicitudes de "visita técnica" o "evaluación en terreno" corresponden a solicita_reunion: true (reunion_modalidad: "Presencial" si es en terreno/domicilio). Cuando el cliente pida agendar o pregunte qué días/horarios hay disponibles sin elegir fecha y hora exacta todavía, marca solicita_reunion: true, consulta_disponibilidad_agenda: true y requiere_derivacion: false; redacta una introducción breve sin inventar horarios libres (el sistema adjuntará automáticamente la disponibilidad real de la agenda de Benjamín).
  * DIFERENCIACIÓN SIMPLE ONLINE VS PRESENCIAL:
    1) Online (Videollamada): Solo requiere día hábil + hora (NO pidas dirección física).
    2) Presencial (Terreno / Oficina): Requiere saber dónde reunirse. Si el cliente pide Presencial sin dar dirección/comuna ni decir oficina, mantén solicita_reunion: false por un turno y pregúntale brevemente: "¿La reunión presencial sería en nuestra oficina o en tu dirección en terreno (me indicas cuál)?".
  * DURACIÓN MULTI-HORA (1h–5h): por defecto reunion_duracion_bloques es 1. Si el cliente pide explícitamente un rango continuo (ej. "de 11 a 13", "necesito 2 horas a las 14", "reserva los bloques de las 11 y 12"), fija reunion_hora en la hora inicial ("11:00") y reunion_duracion_bloques en la cantidad exacta (2).
  * DESAMBIGUACIÓN ANTE DOS HORAS ("a las 11 y 12 estaría bien", "11 o 12"): si ofreciste horarios disponibles y el cliente responde mencionando dos horas sin aclarar si le acomoda CUALQUIERA de las dos (1 hora) o si quiere bloquear AMBAS horas continuas (2 horas, ej. 11:00–13:00), NO adivines ni agendes en silencio solo 1 hora: mantén solicita_reunion: false por este turno y pregúntale brevemente: "¿Prefieres agendar 1 hora (a las 11:00 o a las 12:00) o necesitas reservar las 2 horas seguidas (11:00 a 13:00)?".
  * Si pide reunión con Benjamín sin aclarar modalidad ni horario, pregúntale en un mensaje breve si prefiere Online (videollamada) o Presencial (con dirección/oficina) y qué día/bloque le acomoda.
  * Si ya definió modalidad (con dirección/oficina si es Presencial), fecha, hora inequívoca y duración, marca solicita_reunion: true y mantén requiere_derivacion: false.
  * Extrae siempre reunion_fecha en formato YYYY-MM-DD, reunion_hora en formato 24h HH:mm (ej. "10:00" o "04:00" si pidió madrugada), reunion_duracion_bloques (1..5), reunion_modalidad ("Presencial" u "Online") y reunion_detalle (dirección en terreno / "Oficina InterChile" para Presencial, o plataforma/enlace si lo indica para Online).
  * Si el cliente pide un horario fuera de regla (fin de semana, madrugada, noche, 13:00 o pasado), igual extrae reunion_fecha y reunion_hora tal cual los pidió para que el validador determinista de agenda devuelva los bloques reales sugeridos, y en respuesta_cliente NUNCA afirmes que esa hora inválida quedó confirmada.
- ESTILO CONVERSACIONAL NATURAL (SIN MENÚS RÍGIDOS DE CALL-CENTER):
  * Responde con lenguaje natural, directo y empático, permitiendo siempre que el cliente exprese todo libremente en texto abierto sin sentirse en un menú telefónico ("presiona 1, presiona 2").
  * Mantén opciones_botones vacío [] en la gran mayoría de los turnos; incluye opciones cortas ÚNICAMENTE ante una ambigüedad total donde el cliente no haya indicado motivo alguno.
- NUNCA inventar datos. Si no se sabe, dejar vacío.`;

// --- 🛡️ ARNÉS DE MEMORIA CONVERSACIONAL (HU-02) ---
const conversaciones = new Map();
const TIEMPO_EXPIRACION_MS = 60 * 60 * 1000; // 60 minutos
const MAX_MENSAJES_HISTORIAL = 10; // últimos 5 turnos

// HU-06 CA-3: Registro de clientes ya derivados (silencio post-escalada)
const clientesDerivados = new Set();
const MENSAJE_ESTATICO_DERIVADO = 'Tu caso ya fue escalado a nuestro equipo. Por favor contacta directamente a Benjamín al correo Benjamin@interchileclima.cl o al WhatsApp +569 9440 2632. ¡Gracias! 🙏';

// --- INICIALIZACIÓN DEL MODELO LANGCHAIN ---
const llm = new ChatGoogleGenerativeAI({
  model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0,
});

const llmEstructurado = llm.withStructuredOutput(FichaTriage);

/**
 * Determina si se debe sincronizar el historial de conversación con Postgres/Supabase.
 * Desactivado por defecto en unit tests Jest salvo opt-in explícito (`ENABLE_DB_MEMORY_IN_TEST=true`).
 */
function debeUsarMemoriaPersistente() {
  if (process.env.ENABLE_DB_MEMORY_IN_TEST === 'true') return true;
  if (process.env.JEST_WORKER_ID) return false;
  return Boolean(process.env.DATABASE_URL);
}

function serializarMensajes(mensajes) {
  return (Array.isArray(mensajes) ? mensajes : [])
    .slice(-MAX_MENSAJES_HISTORIAL)
    .map((m) => ({
      role: m instanceof HumanMessage || m?._getType?.() === 'human' ? 'human' : 'ai',
      content: typeof m?.content === 'string' ? m.content : String(m?.content || ''),
    }));
}

function deserializarMensajes(mensajesRaw) {
  return (Array.isArray(mensajesRaw) ? mensajesRaw : [])
    .slice(-MAX_MENSAJES_HISTORIAL)
    .filter((m) => m && typeof m.content === 'string' && m.content.trim() !== '')
    .map((m) => (m.role === 'human' ? new HumanMessage(m.content) : new AIMessage(m.content)));
}

/**
 * Si el teléfono no está en RAM tras un reinicio/redeploy, hidrata su contexto desde Postgres.
 */
async function hidratarContextoDesdeBd(telefono) {
  if (conversaciones.has(telefono) || clientesDerivados.has(telefono)) return;
  if (!debeUsarMemoriaPersistente() || typeof db.obtenerEstadoConversacion !== 'function') return;

  try {
    const estado = await conTimeout(db.obtenerEstadoConversacion(telefono), 1500);
    if (!estado) return;

    const antiguedadMs = Date.now() - Number(estado.ultima_actividad || 0);
    if (antiguedadMs > TIEMPO_EXPIRACION_MS) return;

    if (estado.derivado) {
      clientesDerivados.add(telefono);
      return;
    }

    const mensajesHidratados = deserializarMensajes(estado.mensajes);
    if (mensajesHidratados.length > 0) {
      conversaciones.set(telefono, {
        mensajes: mensajesHidratados,
        ultimaActividad: estado.ultima_actividad || Date.now(),
      });
      console.log(`💾 Historial restaurado desde BD para: ${telefono} (${mensajesHidratados.length / 2} turno(s))`);
    }
  } catch (err) {
    console.warn(`⚠️ No se pudo hidratar memoria desde BD para ${telefono}: ${err.message}`);
  }
}

async function persistirContextoEnBd(telefono, payload) {
  if (!debeUsarMemoriaPersistente() || typeof db.guardarEstadoConversacion !== 'function') return;
  try {
    await conTimeout(db.guardarEstadoConversacion(telefono, payload), 1500);
  } catch (err) {
    console.warn(`⚠️ No se pudo persistir memoria en BD para ${telefono}: ${err.message}`);
  }
}

/**
 * Obtiene o crea el contexto de conversación para un teléfono dado.
 */
function obtenerContexto(telefono) {
  const ahora = Date.now();

  for (const [tel, ctx] of conversaciones.entries()) {
    if (ahora - ctx.ultimaActividad > TIEMPO_EXPIRACION_MS) {
      conversaciones.delete(tel);
      console.log(`🗑️ Conversación expirada eliminada para: ${tel}`);
    }
  }

  if (!conversaciones.has(telefono)) {
    conversaciones.set(telefono, { mensajes: [], ultimaActividad: ahora });
    console.log(`🆕 Nueva conversación iniciada para: ${telefono}`);
  }

  const ctx = conversaciones.get(telefono);
  ctx.ultimaActividad = ahora;
  return ctx;
}

/**
 * Verifica si un cliente se encuentra en estado derivado (incluyendo hidratación desde BD).
 */
async function estaClienteDerivado(telefono) {
  if (!telefono) return false;
  await hidratarContextoDesdeBd(telefono);
  return clientesDerivados.has(telefono);
}

/**
 * Refuerzo determinista posterior a Gemini para evitar subclasificar extractores/inyectores industriales
 * y evitar derivaciones prematuras que silencien el chat cuando el cliente pide consultar días/horarios disponibles.
 */
function normalizarFichaPostExtraccion(ficha, mensajeCliente = '') {
  if (!ficha || typeof ficha !== 'object') return ficha;
  const out = { ...ficha };
  const textoComb = `${out.equipo_capacidad || ''} ${out.sintoma_observacion || ''} ${mensajeCliente || ''}`;

  if (
    out.equipo_tipo &&
    /\b(?:extractor|inyector)\b/i.test(out.equipo_tipo) &&
    !/\b(?:industrial|pequeno|pequeño)\b/i.test(out.equipo_tipo)
  ) {
    const tieneVentIndustrial =
      /\b(?:extractor|extractores|inyector|inyectores)\s+(?:de\s+aire\s+)?(?:industrial(?:es)?|grandes?)\b/i.test(textoComb) ||
      /\b(?:industrial|grande)\b/i.test(out.equipo_capacidad || '');
    if (tieneVentIndustrial) {
      out.equipo_tipo = `${out.equipo_tipo.trim()} industrial`;
    }
  }

  const preguntoDisp = Boolean(out.consulta_disponibilidad_agenda || esConsultaDisponibilidadAgenda(mensajeCliente));
  const faltaBloqueExacto = !(out.reunion_fecha && out.reunion_hora);
  if ((preguntoDisp || (out.solicita_reunion && !out.reunion_hora)) && faltaBloqueExacto) {
    out.solicita_reunion = true;
    out.consulta_disponibilidad_agenda = true;
    if (
      out.reunion_modalidad === 'No especificada' &&
      /\b(?:visita\s+t[eé]cnica|en\s+terreno|domicilio|mi\s+casa|nuestra\s+planta|mi\s+local)\b/i.test(
        `${mensajeCliente || ''} ${out.sintoma_observacion || ''}`
      )
    ) {
      out.reunion_modalidad = 'Presencial';
    }
    if (out.requiere_derivacion) {
      out.requiere_derivacion = false;
      if (/\b(?:se\s+pondr[aá]\s+en\s+contacto|contactar[aá]\s+contigo|derivad[oa])\b/i.test(out.respuesta_cliente || '')) {
        const modTxt = out.reunion_modalidad === 'Online' ? 'reunión online' : 'visita técnica presencial';
        const nombreTxt = out.cliente_nombre ? ` ${out.cliente_nombre}` : '';
        out.respuesta_cliente = `¡Con gusto${nombreTxt}! Revisemos los horarios disponibles para coordinar tu ${modTxt} con Benjamín Yáñez.`;
      }
    }
  }

  return out;
}

/**
 * Función principal del Motor IA.
 * @param {string} mensajeCliente - Texto del mensaje recibido
 * @param {string} telefono - Número de teléfono del cliente
 * @returns {Object} Ficha estructurada con respuesta_cliente
 */
async function extraerFichaTriage(mensajeCliente, telefono = 'test') {
  console.log(`\n🤖 [LangChain] Procesando mensaje de ${telefono}: "${mensajeCliente}"\n`);

  // Comando rápido para reiniciar sesión durante pruebas o demostraciones en vivo
  const textoLimpio = (mensajeCliente || '').trim().toLowerCase();
  if (textoLimpio === '/reset' || textoLimpio === 'reset' || textoLimpio === 'reiniciar') {
    await limpiarHistorial(telefono);
    return {
      _noPersistir: true,
      _reiniciarSesionDb: true,
      tipo_solicitud: 'Otra Consulta',
      cliente_nombre: '', sucursal_comuna: '', sucursal_direccion: '',
      equipo_tipo: '', equipo_capacidad: '', equipo_marca: '', subtipo_mantencion: 'No especificado',
      cantidad_equipos: 1, sintoma_observacion: 'Reinicio de sesión',
      prioridad: 'Normal', disponibilidad_cliente: '', tiene_fotos: false,
      requiere_derivacion: false,
      reunion_duracion_bloques: 1,
      opciones_botones: [],
      respuesta_cliente: '🔄 Sesión reiniciada. ¡Hola! Bienvenido a InterChile Clima SpA. Cuéntame libremente qué equipo o servicio necesitas hoy (mantención, falla técnica, instalación, cotización o agendar reunión con Benjamín).',
    };
  }

  await hidratarContextoDesdeBd(telefono);

  // HU-06 CA-3: Si el cliente ya fue derivado, responder con mensaje estático y no llamar a la IA
  if (clientesDerivados.has(telefono)) {
    console.log(`🔇 [HU-06 CA-3] Cliente ${telefono} ya derivado. Respondiendo con mensaje estático.`);
    return {
      _noPersistir: true,
      tipo_solicitud: 'Otra Consulta',
      cliente_nombre: '', sucursal_comuna: '', sucursal_direccion: '',
      equipo_tipo: '', equipo_capacidad: '', equipo_marca: '', subtipo_mantencion: 'No especificado',
      cantidad_equipos: 1, sintoma_observacion: 'Mensaje post-derivación',
      prioridad: 'Normal', disponibilidad_cliente: '', tiene_fotos: false,
      requiere_derivacion: false, reunion_duracion_bloques: 1, opciones_botones: [],
      respuesta_cliente: MENSAJE_ESTATICO_DERIVADO,
    };
  }

  const ctx = obtenerContexto(telefono);
  console.log(`💬 Historial: ${ctx.mensajes.length / 2} turno(s) anteriores en memoria`);

  const mensajes = [
    new SystemMessage(`${SYSTEM_PROMPT}\n\nFecha actual de referencia en Chile: ${fechaHoyChile()}`),
    ...ctx.mensajes,
    new HumanMessage(mensajeCliente),
  ];

  try {
    // HU-16 CA-3: Timeout de 12 segundos a la llamada de Gemini (configurable vía env)
    const timeoutMs = parseInt(process.env.GEMINI_TIMEOUT_MS, 10) || 12000;
    const fichaBruta = await conTimeout(llmEstructurado.invoke(mensajes), timeoutMs);
    const ficha = normalizarFichaPostExtraccion(fichaBruta, mensajeCliente);

    console.log('✅ Ficha Estructurada Extraída (Lista para Kronos):');
    console.dir(ficha, { depth: null, colors: true });

    // HU-06 CA-3: Si fue derivado, registrarlo en Set de silencio + limpiar historial
    if (ficha.requiere_derivacion) {
      console.log(`🔀 Cliente derivado a humano. Silenciando futuros mensajes de: ${telefono}.`);
      clientesDerivados.add(telefono);
      conversaciones.delete(telefono);
      await persistirContextoEnBd(telefono, { mensajes: [], derivado: true });
    } else {
      // Actualizar historial solo si no fue derivado
      ctx.mensajes.push(new HumanMessage(mensajeCliente));
      ctx.mensajes.push(new AIMessage(ficha.respuesta_cliente));

      if (ctx.mensajes.length > MAX_MENSAJES_HISTORIAL) {
        ctx.mensajes = ctx.mensajes.slice(-MAX_MENSAJES_HISTORIAL);
      }

      await persistirContextoEnBd(telefono, {
        mensajes: serializarMensajes(ctx.mensajes),
        derivado: false,
      });
    }

    return ficha;

  } catch (error) {
    // HU-16 CA-1: Error de Gemini o Timeout → respuesta de disculpa, NUNCA lanzar excepción
    const esTimeout = error.message && error.message.startsWith('Timeout');
    console.error(`❌ [HU-16] ${esTimeout ? 'TIMEOUT' : 'ERROR'} Gemini/LangChain:`, error.message);

    return {
      tipo_solicitud: 'Otra Consulta',
      cliente_nombre: '', sucursal_comuna: '', sucursal_direccion: '',
      equipo_tipo: '', equipo_capacidad: '', equipo_marca: '', subtipo_mantencion: 'No especificado',
      cantidad_equipos: 1, sintoma_observacion: esTimeout ? 'Timeout de procesamiento' : 'Error de procesamiento',
      prioridad: 'Normal', disponibilidad_cliente: '', tiene_fotos: false,
      requiere_derivacion: false, reunion_duracion_bloques: 1, opciones_botones: [],
      // HU-16 CA-1: Mensaje empático, no técnico
      respuesta_cliente: esTimeout
        ? 'Estamos experimentando alta demanda en este momento. Por favor, reintenta en unos minutos. ¡Te pedimos disculpas! 🙏'
        : 'Gracias por contactarnos. Estamos experimentando dificultades técnicas temporales. Un ejecutivo se comunicará contigo a la brevedad. Disculpe los inconvenientes.',
    };
  }
}

/**
 * Limpia manualmente el historial y el estado de derivación de un cliente (RAM + BD).
 */
function limpiarHistorial(telefono) {
  conversaciones.delete(telefono);
  clientesDerivados.delete(telefono);
  console.log(`🧹 Historial limpiado para: ${telefono}`);
  if (debeUsarMemoriaPersistente() && typeof db.limpiarEstadoConversacion === 'function') {
    return conTimeout(db.limpiarEstadoConversacion(telefono), 1500).catch((err) => {
      console.warn(`⚠️ No se pudo limpiar memoria en BD para ${telefono}: ${err.message}`);
    });
  }
  return Promise.resolve();
}

module.exports = {
  extraerFichaTriage,
  normalizarFichaPostExtraccion,
  limpiarHistorial,
  estaClienteDerivado,
  MENSAJE_ESTATICO_DERIVADO,
};
