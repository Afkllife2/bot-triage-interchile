/**
 * src/arneses.js
 *
 * 🛡️ ARNESES DE IA — Sistema de Validación y Control de Respuestas
 *
 * Intercepta las fichas generadas por Gemini ANTES de que se envíen
 * al cliente o se guarden en base de datos, verificando que los datos
 * mencionados existan en el catálogo de InterChile (Kronos).
 *
 * HU-21 + KRON2-152:
 * - CA-1: Validación ejecutada ANTES de enviar al cliente
 * - CA-2: Datos no encontrados, timeout o catálogo oficial no disponible → reemplazados por [dato por confirmar]
 * - CA-3: Función retorna { valido, motivo, fichaCorregida, catalogo_verificado }
 * - Distingue respaldo local (`catalogo_verificado: false`) de validación oficial Kronos (`catalogo_verificado: true`).
 */

const fs = require('fs');
const path = require('path');
const {
  validarMarca,
  validarTipoEquipo,
  validarRepuesto,
  normalizarTextoCatalogo,
  MARCAS_VALIDAS,
  TIPOS_EQUIPO_VALIDOS,
  REPUESTOS_VALIDOS,
} = require('./kronos');
const { registrarEventoArnes } = require('./metricsStore');

// Palabras de redacción común en español (no son nombres de repuestos inventados)
const PALABRAS_CONTEXTO_NO_REPUESTO = new Set([
  'necesita', 'necesito', 'requiere', 'cambio', 'cambiar', 'reemplazo', 'reemplazar',
  'repuesto', 'repuestos', 'pieza', 'piezas', 'parte', 'partes', 'componente', 'componentes',
  'reparar', 'reparacion', 'revisar', 'revision', 'chequeo', 'diagnostico', 'mantencion',
  'instalacion', 'cliente', 'equipo', 'equipos', 'sistema', 'unidad', 'problema', 'falla',
  'urgente', 'urgentemente', 'emergencia', 'posible', 'solicita', 'solicitado', 'original',
  'nuevo', 'nueva', 'viejo', 'vieja', 'danado', 'danada', 'averiado', 'quemado', 'quemada',
  'roto', 'rota', 'sucio', 'sucia', 'ruido', 'goteo', 'gotera', 'enfria', 'calienta',
  'funciona', 'enciende', 'apaga', 'marca', 'modelo', 'codigo', 'serie', 'visita', 'tecnico',
  'tecnica', 'disponibilidad', 'oficina', 'local', 'clinica', 'sucursal', 'comuna',
]);

// ============================================================
// 📝 Logger de alucinaciones detectadas (sin exponer secretos)
// ============================================================
const LOG_PATH = path.join(__dirname, '..', 'logs', 'alucinaciones.log');

function logAlucinacion(ficha, motivo, campoAfectado, valorOriginal) {
  const entry = {
    timestamp: new Date().toISOString(),
    alucinacion_detectada: true,
    motivo,
    campo_afectado: campoAfectado,
    valor_original: valorOriginal,
    telefono: ficha._telefono || 'desconocido',
  };
  const line = JSON.stringify(entry) + '\n';
  fs.mkdirSync(path.dirname(LOG_PATH), { recursive: true });
  fs.appendFile(LOG_PATH, line, () => {});
  console.warn(`⚠️ [HU-21 Arnés] ALUCINACIÓN O DATO NO VERIFICADO — ${motivo}: "${valorOriginal}"`);
}

/**
 * Extrae las palabras pertenecientes a frases válidas de repuestos presentes en el síntoma
 * (por ejemplo "filtro de aire" o "gas refrigerante") para no marcarlas individualmente.
 */
function palabrasEnFrasesRepuestoValidas(sintomaNorm) {
  const palabrasValidas = new Set();
  for (const rep of REPUESTOS_VALIDOS) {
    const repNorm = normalizarTextoCatalogo(rep);
    if (repNorm && sintomaNorm.includes(repNorm)) {
      for (const p of repNorm.split(/\s+/)) {
        palabrasValidas.add(p);
      }
    }
  }
  return palabrasValidas;
}

// ============================================================
// 🔍 VALIDADOR PRINCIPAL
// ============================================================

/**
 * Valida una ficha de triage contra el catálogo de Kronos.
 *
 * @param {Object} ficha - Ficha estructurada generada por Gemini
 * @returns {Promise<{valido: boolean, motivo: string|null, fichaCorregida: Object, catalogo_verificado: boolean}>}
 */
async function validarFichaConKronos(ficha) {
  const fichaCorregida = { ...ficha };
  let valido = true;
  let motivo = null;
  let huboChequeoCatalogo = false;
  let todosVerificadosPorKronosOficial = true;

  // --- CA-1: Validar marca del equipo ---
  if (ficha.equipo_marca && ficha.equipo_marca.trim() !== '') {
    huboChequeoCatalogo = true;
    const resultMarca = await validarMarca(ficha.equipo_marca);
    if (!resultMarca.catalogo_verificado) {
      todosVerificadosPorKronosOficial = false;
    }
    if (!resultMarca.existe) {
      logAlucinacion(ficha, 'marca_no_encontrada', 'equipo_marca', ficha.equipo_marca);
      fichaCorregida.equipo_marca = '[dato por confirmar]'; // CA-2
      valido = false;
      motivo = 'marca_no_encontrada';
    } else if (resultMarca.marcaSugerida) {
      fichaCorregida.equipo_marca = resultMarca.marcaSugerida;
    }
  }

  // --- CA-1: Validar tipo de equipo ---
  if (ficha.equipo_tipo && ficha.equipo_tipo.trim() !== '') {
    huboChequeoCatalogo = true;
    const resultTipo = await validarTipoEquipo(ficha.equipo_tipo);
    if (!resultTipo.catalogo_verificado) {
      todosVerificadosPorKronosOficial = false;
    }
    if (!resultTipo.existe) {
      logAlucinacion(ficha, 'tipo_equipo_no_encontrado', 'equipo_tipo', ficha.equipo_tipo);
      fichaCorregida.equipo_tipo = '[dato por confirmar]'; // CA-2
      if (valido) {
        valido = false;
        motivo = 'tipo_equipo_no_encontrado';
      }
    } else if (resultTipo.tipoSugerido && ficha.equipo_tipo.trim().split(/\s+/).length === 1) {
      fichaCorregida.equipo_tipo = resultTipo.tipoSugerido;
    }
  }

  // --- CA-1: Detectar repuestos alucinados en el síntoma/observación ---
  if (
    ficha.sintoma_observacion &&
    ficha.sintoma_observacion.trim() !== '' &&
    /\b(repuesto|repuestos|pieza|piezas|parte|partes|componente|componentes)\b/i.test(ficha.sintoma_observacion)
  ) {
    const sintomaNorm = normalizarTextoCatalogo(ficha.sintoma_observacion);
    const palabrasFraseRepuesto = palabrasEnFrasesRepuestoValidas(sintomaNorm);
    const palabrasRaw = ficha.sintoma_observacion.split(/\s+/);

    for (const palabraRaw of palabrasRaw) {
      const palabraLimpia = palabraRaw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      const palabraNorm = normalizarTextoCatalogo(palabraLimpia);
      if (!palabraLimpia || palabraNorm.length <= 5) continue;
      if (
        PALABRAS_CONTEXTO_NO_REPUESTO.has(palabraNorm) ||
        palabrasFraseRepuesto.has(palabraNorm) ||
        MARCAS_VALIDAS.has(palabraNorm) ||
        TIPOS_EQUIPO_VALIDOS.has(palabraNorm)
      ) {
        continue;
      }

      const resultRepuesto = await validarRepuesto(palabraLimpia);
      if (!resultRepuesto.existe) {
        todosVerificadosPorKronosOficial = false;
        logAlucinacion(ficha, 'repuesto_no_encontrado', 'sintoma_observacion', palabraLimpia);
        fichaCorregida.sintoma_observacion = ficha.sintoma_observacion.replace(
          palabraLimpia,
          '[repuesto por confirmar]'
        );
        if (valido) {
          valido = false;
          motivo = 'repuesto_no_encontrado';
        }
        break;
      }
    }
  }

  const catalogoVerificado = Boolean(huboChequeoCatalogo && valido && todosVerificadosPorKronosOficial);
  fichaCorregida.catalogo_verificado = catalogoVerificado;

  registrarEventoArnes(!valido);

  if (valido) {
    console.log(
      `✅ [HU-21 Arnés] Ficha validada (catalogo_verificado=${catalogoVerificado}). Sin alucinaciones detectadas.`
    );
  }

  // CA-3: Retorna siempre { valido, motivo, fichaCorregida, catalogo_verificado }
  return { valido, motivo, fichaCorregida, catalogo_verificado: catalogoVerificado };
}

/**
 * Aplica el arnés completo: valida y corrige la ficha.
 *
 * @param {Object} ficha - Ficha original de Gemini
 * @param {string} telefono - Para logging
 * @returns {Promise<Object>} fichaCorregida
 */
async function aplicarArnes(ficha, telefono) {
  const fichaConTel = { ...ficha, _telefono: telefono };

  try {
    const { valido, motivo, fichaCorregida } = await validarFichaConKronos(fichaConTel);

    if (!valido) {
      console.warn(`🔧 [HU-21 Arnés] Ficha corregida. Motivo: ${motivo}`);
    }

    const { _telefono, ...fichaFinal } = fichaCorregida;
    return fichaFinal;
  } catch (error) {
    console.error('❌ [Arnés] Error al consultar Kronos, marcando datos por confirmar:', error.message);
    return {
      ...ficha,
      equipo_marca: ficha.equipo_marca ? '[dato por confirmar]' : '',
      equipo_tipo: ficha.equipo_tipo ? '[dato por confirmar]' : '',
      catalogo_verificado: false,
    };
  }
}

module.exports = { validarFichaConKronos, aplicarArnes };
