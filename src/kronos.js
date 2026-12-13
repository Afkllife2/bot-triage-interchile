/**
 * src/kronos.js
 *
 * Cliente del catálogo de inventario de Kronos 2.0 (InterChile) + Respaldo Local.
 *
 * Contrato KRON2-152 + HU-18 / HU-21:
 * - Si está configurado `KRONOS_API_BASE_URL` (o mediante `configurarClienteKronos`),
 *   consulta `GET /api/kronos/catalogo` con Bearer token privado y timeout estricto de 5 s.
 * - Si el catálogo oficial responde `{ available: false, source: "kronos", ... }`,
 *   sufre timeout o el dato no existe en el catálogo oficial:
 *   => retorna `existe: false` y `catalogo_verificado: false` (para que el arnés marque
 *      `[dato por confirmar]` y `catalogo_verificado = false`).
 * - La lista local de respaldo (`MARCAS_VALIDAS`, etc.) puede asistir la conversación en modo
 *   prototipo/local, pero NUNCA se presenta como dato validado oficialmente por Kronos
 *   (`catalogo_verificado: false`, `source: "local_fallback"`).
 */

const DEFAULT_TIMEOUT_MS = 5000;

let runtimeConfig = {
  baseUrl: process.env.KRONOS_API_BASE_URL || '',
  token: process.env.KRONOS_CATALOGO_TOKEN || process.env.KRONOS_CATALOG_TOKEN || '',
  timeoutMs: Number(process.env.KRONOS_CATALOGO_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS,
  fetchImpl: typeof global.fetch === 'function' ? global.fetch.bind(global) : null,
};

/**
 * Permite configurar o inyectar en tests el cliente HTTP hacia Kronos.
 * @param {Object} overrides
 */
function configurarClienteKronos(overrides = {}) {
  runtimeConfig = {
    ...runtimeConfig,
    ...overrides,
  };
}

/**
 * Restaura la configuración por defecto desde variables de entorno.
 */
function resetClienteKronos() {
  runtimeConfig = {
    baseUrl: process.env.KRONOS_API_BASE_URL || '',
    token: process.env.KRONOS_CATALOGO_TOKEN || process.env.KRONOS_CATALOG_TOKEN || '',
    timeoutMs: Number(process.env.KRONOS_CATALOGO_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS,
    fetchImpl: typeof global.fetch === 'function' ? global.fetch.bind(global) : null,
  };
}

// ============================================================
// 📦 LISTA LOCAL DE RESPALDO CONVERSACIONAL (NO OFICIAL KRONOS)
// ============================================================

const MARCAS_VALIDAS = new Set([
  'samsung', 'lg', 'carrier', 'midea', 'daikin', 'mitsubishi',
  'hitachi', 'fujitsu', 'haier', 'gree', 'anwo', 'inverter',
  'panasonic', 'toshiba', 'york', 'lennox', 'rheem', 'bg',
  'electrolux', 'whirlpool', 'mabe', 'klimapal', 'rowa',
]);

const MODELOS_VALIDOS = new Set([
  'windfree', 'wind-free', 'ar09', 'ar12', 'ar18', 'ar24',
  'dualcool', 'dual', 'cool', 'artcool', 'inverter',
  'vrv', 'vrf', 'eco', 'aurora', 'blanc', 'xpower',
  'sensira', 'kirigamine', 'msz',
]);

const TIPOS_EQUIPO_VALIDOS = new Set([
  'split', 'split muro', 'ventana', 'portatil',
  'multisplit', 'multisplit 2', 'multisplit 3', 'bisplit', 'trisplit',
  'cassette', 'split cassette', 'cassette 360', 'equipo 360', 'tipo 360',
  'piso techo', 'piso cielo', 'split piso cielo', 'ducto', 'split ducto',
  'vrv', 'vrf', 'unidad interior vrv', 'unidad exterior vrv', 'unidad interior vrf', 'unidad exterior vrf',
  'fancoil', 'fan coil', 'fan coil accesible', 'fan coil oculto', 'fan coil ductado',
  'split enfriado por agua', 'equipo de precision', 'close control',
  'rooftop', 'compacto', 'uma', 'unidad manejadora', 'manejadora de aire',
  'chiller', 'chiller aire', 'chiller agua', 'chiller centrifugo',
  'dry cooler', 'torre de enfriamiento',
  'extractor industrial', 'inyector industrial', 'extractor pequeno', 'inyector pequeno',
  'extractor', 'inyector', 'cortina de aire', 'recuperador de calor',
  'uma compacta', 'uma industrial',
  'bomba recirculadora', 'bomba climatizacion', 'tablero electrico', 'control centralizado',
  'consola', 'split invertido',
]);

const REPUESTOS_VALIDOS = new Set([
  'compresor', 'filtro de aire', 'control remoto', 'placa pcb',
  'condensador', 'evaporador', 'termostato', 'capacitor',
  'motor ventilador', 'valvula de expansion', 'sensor temperatura',
  'gas refrigerante', 'r22', 'r410a', 'r32', 'r134a',
  'ventilador', 'turbina', 'bobina', 'relay', 'contactor',
  'display', 'panel frontal', 'drenaje', 'bomba de agua',
  'intercambiador de calor', 'valvula solenoide',
]);

// Descriptores técnicos válidos que no representan marcas o modelos falsos (ej. "Daikin 18.000 BTU")
const DESCRIPTORES_TECNICOS = new Set([
  'btu', 'btus', 'btuh', 'btu/h', 'frigorias', 'w', 'kw', 'hp', 'tr', 'ton', 'toneladas', 'hz', 'v', 'vac',
  'muro', 'cielo', 'techo', 'wifi', 'wi-fi', 'monofasico', 'trifasico', 'on/off', 'onoff',
  'residencial', 'comercial', 'industrial', 'hogareno', 'casa', 'oficina', 'mall',
  'interiores', 'interior', 'exterior', 'ui', 'ue', 'agua', 'aire', 'compacta', 'compacto',
  'oculto', 'accesible', 'ductado', 'secciones', 'precision', 'enfriado', 'centrifugo',
  'recirculadora', 'centralizado', 'pequeno', 'grande', 'hasta', 'mas', 'mayor',
  'r22', 'r410a', 'r32', 'r134a', 'de', 'con', 'para', 'por', 'marca', 'modelo', 'equipo',
  'aire', 'acondicionado', 'climatizador', 'climatizacion', 'ventilacion', 'calor',
]);

/**
 * Normaliza texto eliminando tildes/diacríticos y compactando espacios.
 */
function normalizarTextoCatalogo(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Simula latencia de red al usar respaldo local (20-50ms)
 */
function simularLatencia() {
  return new Promise(resolve => setTimeout(resolve, 20));
}

/**
 * Distancia de Levenshtein iterativa para tolerancia controlada de typos reales.
 */
function distanciaLevenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const tmp = prev[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + cost);
      diag = tmp;
    }
  }
  return prev[b.length];
}

function soloDigitos(texto) {
  return texto.replace(/\D/g, '');
}

/**
 * Busca coincidencia exacta o por typo controlado dentro de un Set normalizado.
 * Exige que tokens cortos (< 5 chars) o con códigos numéricos coincidan sin ambigüedad.
 */
function buscarEnSetConTolerancia(token, conjunto) {
  if (!token) return null;
  if (conjunto.has(token)) return token;
  if (token.length < 5) return null;

  const digitosToken = soloDigitos(token);
  const umbralMax = token.length >= 9 ? 2 : 1;
  let mejor = null;
  let mejorDist = umbralMax + 1;

  for (const candRaw of conjunto) {
    const cand = normalizarTextoCatalogo(candRaw);
    if (cand.includes(' ') || cand.length < 5) continue;
    if (Math.abs(cand.length - token.length) > 1) continue;
    if (soloDigitos(cand) !== digitosToken) continue;

    const dist = distanciaLevenshtein(token, cand);
    if (dist <= umbralMax && dist < mejorDist) {
      mejorDist = dist;
      mejor = cand;
      if (dist === 1) break;
    }
  }
  return mejor;
}

/**
 * Indica si un token corresponde a capacidad térmica / especificación técnica legítima
 * (por ejemplo "18000", "12.000", "24k", "18000btu", "btu", "3tr") y no a un modelo inventado.
 */
function esDescriptorCapacidadOTecnico(token, siguienteToken = '') {
  if (!token) return false;
  const sinPuntosNum = token.replace(/^(\d+)[.,](\d+)$/, '$1$2');
  if (DESCRIPTORES_TECNICOS.has(sinPuntosNum)) return true;

  if (/^\d+([.,]\d+)?(btu|btuh|k|kw|hp|tr|ton|w|hz|vac|v)$/.test(sinPuntosNum)) {
    return true;
  }

  if (/^\d+$/.test(sinPuntosNum)) {
    const n = Number(sinPuntosNum);
    const sigNorm = normalizarTextoCatalogo(siguienteToken);
    if (DESCRIPTORES_TECNICOS.has(sigNorm)) return true;
    if (n >= 6000 && n <= 120000) return true;
  }

  return false;
}

/**
 * Evalúa marca (+ modelo / capacidad opcional) contra un catálogo de marcas, modelos y tipos.
 */
function evaluarMarcaEnConjuntos(marcaRaw, marcasSet, modelosSet, tiposSet = TIPOS_EQUIPO_VALIDOS) {
  const marcaNorm = normalizarTextoCatalogo(marcaRaw);
  if (!marcaNorm) {
    return { existe: false, marcaCanon: null, corregidaPorTypo: false };
  }

  const exacta = buscarEnSetConTolerancia(marcaNorm, marcasSet);
  if (exacta) {
    return { existe: true, marcaCanon: exacta, corregidaPorTypo: exacta !== marcaNorm };
  }

  const tokens = marcaNorm
    .replace(/-/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  let tieneMarcaValida = false;
  let corregidaPorTypo = false;
  const tokensCanons = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    const sig = tokens[i + 1] || '';

    const matchMarca = buscarEnSetConTolerancia(t, marcasSet);
    if (matchMarca) {
      tieneMarcaValida = true;
      if (matchMarca !== t) corregidaPorTypo = true;
      tokensCanons.push(matchMarca);
      continue;
    }

    const matchModelo = buscarEnSetConTolerancia(t, modelosSet);
    if (matchModelo) {
      if (matchModelo !== t) corregidaPorTypo = true;
      tokensCanons.push(matchModelo);
      continue;
    }

    // Permitir combinación de dos palabras de un modelo compuesto (ej. "Wind Free" -> "windfree")
    if (sig && modelosSet.has(`${t}${sig}`)) {
      tokensCanons.push(`${t}${sig}`);
      i += 1;
      continue;
    }

    // Permitir descriptores de capacidad o tipo de equipo junto a la marca (ej. "Split Daikin 18000 BTU")
    if (esDescriptorCapacidadOTecnico(t, sig) || tiposSet.has(t)) {
      tokensCanons.push(tokens[i]);
      continue;
    }

    return { existe: false, marcaCanon: null, corregidaPorTypo: false };
  }

  if (!tieneMarcaValida) {
    return { existe: false, marcaCanon: null, corregidaPorTypo: false };
  }

  return {
    existe: true,
    marcaCanon: tokensCanons.join(' '),
    corregidaPorTypo,
  };
}

/**
 * Evalúa coincidencia en las listas locales de respaldo.
 */
function coincideMarcaEnRespaldoLocal(marcaNorm) {
  return evaluarMarcaEnConjuntos(marcaNorm, MARCAS_VALIDAS, MODELOS_VALIDOS, TIPOS_EQUIPO_VALIDOS).existe;
}

/**
 * Consulta el contrato oficial `GET /api/kronos/catalogo` en Kronos 2.0 con timeout de 5 s.
 * Nunca registra tokens ni cabeceras en logs.
 *
 * @returns {Promise<{ok: boolean, available: boolean, source: string, marcas: string[], modelos: string[], tipos: string[], repuestos: string[], error?: string}>}
 */
async function consultarCatalogoRemotoKronos() {
  const baseUrl = (runtimeConfig.baseUrl || '').trim().replace(/\/+$/, '');
  if (!baseUrl || typeof runtimeConfig.fetchImpl !== 'function') {
    return {
      ok: false,
      available: false,
      source: 'local_fallback',
      marcas: [],
      modelos: [],
      tipos: [],
      repuestos: [],
      error: 'not_configured',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), runtimeConfig.timeoutMs || DEFAULT_TIMEOUT_MS);

  try {
    const headers = { Accept: 'application/json' };
    if (runtimeConfig.token) {
      headers.Authorization = `Bearer ${runtimeConfig.token}`;
    }

    const res = await runtimeConfig.fetchImpl(`${baseUrl}/api/kronos/catalogo`, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        ok: false,
        available: false,
        source: 'kronos',
        marcas: [],
        modelos: [],
        tipos: [],
        repuestos: [],
        error: `http_${res.status}`,
      };
    }

    const payload = await res.json();
    const available = Boolean(payload && payload.available === true);
    return {
      ok: true,
      available,
      source: (payload && payload.source) || 'kronos',
      marcas: Array.isArray(payload?.marcas) ? payload.marcas.map(s => String(s).toLowerCase().trim()) : [],
      modelos: Array.isArray(payload?.modelos) ? payload.modelos.map(s => String(s).toLowerCase().trim()) : [],
      tipos: Array.isArray(payload?.tipos) ? payload.tipos.map(s => String(s).toLowerCase().trim()) : [],
      repuestos: Array.isArray(payload?.repuestos) ? payload.repuestos.map(s => String(s).toLowerCase().trim()) : [],
    };
  } catch (err) {
    const isTimeout = err && (err.name === 'AbortError' || /abort|timeout/i.test(err.message || ''));
    return {
      ok: false,
      available: false,
      source: 'kronos',
      marcas: [],
      modelos: [],
      tipos: [],
      repuestos: [],
      error: isTimeout ? 'timeout' : 'network_error',
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Evalúa coincidencia de tipo de equipo contra un catálogo normalizado (exacto, compuesto o typo controlado).
 */
function evaluarTipoEnConjuntos(tipoRaw, tiposList) {
  const tipoNorm = normalizarTextoCatalogo(tipoRaw).replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  if (!tipoNorm) return { existe: false, tipoCanon: null, corregidaPorTypo: false };

  const tiposNorm = [...tiposList].map(normalizarTextoCatalogo).filter(Boolean);
  const tiposSet = new Set(tiposNorm);

  if (tiposSet.has(tipoNorm)) {
    return { existe: true, tipoCanon: tipoNorm, corregidaPorTypo: false };
  }

  for (const t of tiposNorm) {
    if (tipoNorm.includes(t) || (tipoNorm.length >= 3 && t.includes(tipoNorm))) {
      return { existe: true, tipoCanon: t, corregidaPorTypo: false };
    }
  }

  const tokens = tipoNorm.split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    const match = buscarEnSetConTolerancia(tok, tiposSet);
    if (match) {
      return { existe: true, tipoCanon: match, corregidaPorTypo: match !== tok };
    }
  }

  return { existe: false, tipoCanon: null, corregidaPorTypo: false };
}

/**
 * Evalúa coincidencia de repuesto contra un catálogo normalizado.
 */
function evaluarRepuestoEnConjuntos(repRaw, repuestosList) {
  const repNorm = normalizarTextoCatalogo(repRaw).replace(/[.,;:!?()]+/g, '').trim();
  if (!repNorm) return { existe: false };

  const repNormSet = new Set([...repuestosList].map(normalizarTextoCatalogo).filter(Boolean));
  for (const r of repNormSet) {
    if (repNorm.includes(r) || (repNorm.length >= 4 && r.includes(repNorm))) {
      return { existe: true };
    }
  }
  return { existe: Boolean(buscarEnSetConTolerancia(repNorm, repNormSet)) };
}

/**
 * Formatea una marca/tipo canónico para mostrar limpio al cliente cuando se corrigió un typo.
 */
function capitalizarTermino(texto) {
  if (!texto) return texto;
  return texto
    .split(/\s+/)
    .map(p => (p.length <= 3 ? p.toUpperCase() : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(' ');
}

/**
 * Verifica si una marca (y modelo/capacidad opcional) existe.
 * - Si hay cliente remoto Kronos configurado, exige que el catálogo oficial esté `available: true`
 *   y contenga la marca/modelo; de lo contrario retorna `existe: false, catalogo_verificado: false`.
 * - En modo respaldo local (sin URL remota configurada), usa la lista local pero marca siempre
 *   `catalogo_verificado: false` y `source: 'local_fallback'`.
 *
 * @param {string} marca
 * @returns {Promise<{existe: boolean, marcaNormalizada: string|null, marcaSugerida?: string|null, catalogo_verificado: boolean, source: string, coincideRespaldoLocal: boolean}>}
 */
async function validarMarca(marca) {
  const marcaNorm = normalizarTextoCatalogo(marca);
  const evalLocal = evaluarMarcaEnConjuntos(marca, MARCAS_VALIDAS, MODELOS_VALIDOS, TIPOS_EQUIPO_VALIDOS);
  const coincideLocal = evalLocal.existe;

  if (!marcaNorm) {
    return {
      existe: false,
      marcaNormalizada: null,
      marcaSugerida: null,
      catalogo_verificado: false,
      source: 'none',
      coincideRespaldoLocal: false,
    };
  }

  if ((runtimeConfig.baseUrl || '').trim()) {
    const remoto = await consultarCatalogoRemotoKronos();
    if (!remoto.ok || !remoto.available) {
      return {
        existe: false,
        marcaNormalizada: null,
        marcaSugerida: null,
        catalogo_verificado: false,
        source: 'kronos_unavailable',
        motivoRemoto: remoto.error || 'catalogo_no_disponible',
        coincideRespaldoLocal: coincideLocal,
      };
    }

    const marcasSet = new Set(remoto.marcas.map(normalizarTextoCatalogo));
    const modelosSet = new Set(remoto.modelos.map(normalizarTextoCatalogo));
    const tiposSet = new Set(remoto.tipos.map(normalizarTextoCatalogo));
    const evalRemoto = evaluarMarcaEnConjuntos(marca, marcasSet, modelosSet, tiposSet);

    return {
      existe: evalRemoto.existe,
      marcaNormalizada: evalRemoto.existe ? evalRemoto.marcaCanon : null,
      marcaSugerida: evalRemoto.existe && evalRemoto.corregidaPorTypo ? capitalizarTermino(evalRemoto.marcaCanon) : null,
      catalogo_verificado: evalRemoto.existe,
      source: 'kronos',
      coincideRespaldoLocal: coincideLocal,
    };
  }

  await simularLatencia();
  return {
    existe: coincideLocal,
    marcaNormalizada: coincideLocal ? evalLocal.marcaCanon : null,
    marcaSugerida: coincideLocal && evalLocal.corregidaPorTypo ? capitalizarTermino(evalLocal.marcaCanon) : null,
    catalogo_verificado: false,
    source: 'local_fallback',
    coincideRespaldoLocal: coincideLocal,
  };
}

/**
 * Verifica si un tipo de equipo existe.
 * @param {string} tipo
 * @returns {Promise<{existe: boolean, tipoSugerido?: string|null, catalogo_verificado: boolean, source: string, coincideRespaldoLocal: boolean}>}
 */
async function validarTipoEquipo(tipo) {
  const tipoNorm = normalizarTextoCatalogo(tipo);
  const evalLocal = evaluarTipoEnConjuntos(tipo, TIPOS_EQUIPO_VALIDOS);
  const coincideLocal = evalLocal.existe;

  if (!tipoNorm) {
    return { existe: false, tipoSugerido: null, catalogo_verificado: false, source: 'none', coincideRespaldoLocal: false };
  }

  if ((runtimeConfig.baseUrl || '').trim()) {
    const remoto = await consultarCatalogoRemotoKronos();
    if (!remoto.ok || !remoto.available) {
      return {
        existe: false,
        tipoSugerido: null,
        catalogo_verificado: false,
        source: 'kronos_unavailable',
        motivoRemoto: remoto.error || 'catalogo_no_disponible',
        coincideRespaldoLocal: coincideLocal,
      };
    }

    const evalRemoto = evaluarTipoEnConjuntos(tipo, remoto.tipos);
    return {
      existe: evalRemoto.existe,
      tipoSugerido: evalRemoto.existe && evalRemoto.corregidaPorTypo ? capitalizarTermino(evalRemoto.tipoCanon) : null,
      catalogo_verificado: evalRemoto.existe,
      source: 'kronos',
      coincideRespaldoLocal: coincideLocal,
    };
  }

  await simularLatencia();
  return {
    existe: coincideLocal,
    tipoSugerido: coincideLocal && evalLocal.corregidaPorTypo ? capitalizarTermino(evalLocal.tipoCanon) : null,
    catalogo_verificado: false,
    source: 'local_fallback',
    coincideRespaldoLocal: coincideLocal,
  };
}

/**
 * Verifica si un repuesto o componente existe.
 * @param {string} repuesto
 * @returns {Promise<{existe: boolean, catalogo_verificado: boolean, source: string, coincideRespaldoLocal: boolean}>}
 */
async function validarRepuesto(repuesto) {
  const repNorm = normalizarTextoCatalogo(repuesto);
  const coincideLocal = evaluarRepuestoEnConjuntos(repuesto, REPUESTOS_VALIDOS).existe;

  if (!repNorm) {
    return { existe: false, catalogo_verificado: false, source: 'none', coincideRespaldoLocal: false };
  }

  if ((runtimeConfig.baseUrl || '').trim()) {
    const remoto = await consultarCatalogoRemotoKronos();
    if (!remoto.ok || !remoto.available) {
      return {
        existe: false,
        catalogo_verificado: false,
        source: 'kronos_unavailable',
        motivoRemoto: remoto.error || 'catalogo_no_disponible',
        coincideRespaldoLocal: coincideLocal,
      };
    }

    const existeRemoto = evaluarRepuestoEnConjuntos(repuesto, remoto.repuestos).existe;
    return {
      existe: existeRemoto,
      catalogo_verificado: existeRemoto,
      source: 'kronos',
      coincideRespaldoLocal: coincideLocal,
    };
  }

  await simularLatencia();
  return {
    existe: coincideLocal,
    catalogo_verificado: false,
    source: 'local_fallback',
    coincideRespaldoLocal: coincideLocal,
  };
}

/**
 * Obtiene la lista local de respaldo (para debugging y tests unitarios).
 */
function obtenerCatalogo() {
  return {
    available: false,
    source: 'local_fallback',
    marcas: [...MARCAS_VALIDAS],
    modelos: [...MODELOS_VALIDOS],
    tipos: [...TIPOS_EQUIPO_VALIDOS],
    repuestos: [...REPUESTOS_VALIDOS],
  };
}

module.exports = {
  validarMarca,
  validarTipoEquipo,
  validarRepuesto,
  obtenerCatalogo,
  consultarCatalogoRemotoKronos,
  configurarClienteKronos,
  resetClienteKronos,
  normalizarTextoCatalogo,
  MARCAS_VALIDAS,
  MODELOS_VALIDOS,
  TIPOS_EQUIPO_VALIDOS,
  REPUESTOS_VALIDOS,
};
