/**
 * src/cotizador.js
 *
 * 💰 [INT-HU-05] (AAI-25 / AAI-86): Motor Determinista de Estimación Comercial (CLP + IVA 19%)
 *
 * Basado en el Tarifario de Mano de Obra Preventiva de InterChile Clima SpA
 * (34 ítems D01–E02, 30 de noviembre de 2026) bajo Opción A comercial:
 * - Mantención Preventiva: calcula mano de obra neta por tipo de equipo + capacidad (TR/BTU) + 19% IVA.
 * - Falla Técnica (diagnóstico): entrega valor referencial de visita técnica inspectiva (si no es Reparación).
 * - Instalación, Suministro (Cotización), Arriendo, Reparación, Proyecto Comercial y Rooftop > 50 TR:
 *   retornan `null` para derivar a evaluación y visita técnica sin inventar montos cerrados.
 */

const IVA_RATE = 0.19;
const CONTACTO_COMERCIAL = 'Benjamín Yáñez · Benjamin@interchileclima.cl · +56 9 9440 2632';
const NOTA_ALCANCE_PREVENTIVA =
  'Solo mano de obra preventiva programada (insumos, repuestos, refrigerante, traslados, alzahombre y correctivos se cotizan aparte)';

/**
 * Formatea un monto numérico en pesos chilenos (ej: 60000 -> "$60.000 CLP").
 * @param {number|null|undefined} monto
 * @returns {string}
 */
function formatearCLP(monto) {
  if (typeof monto !== 'number' || Number.isNaN(monto)) {
    return 'Sin estimacion';
  }
  return '$' + monto.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' CLP';
}

// Tarifario oficial de Mano de Obra Preventiva (valores netos CLP por equipo/visita)
const TARIFAS_PREVENTIVAS = {
  D01: { codigo: 'D01', equipo: 'Split muro', neto: 60000, estado: 'Confirmado', grupoDiagnostico: 'split', descripcion: 'Mantención preventiva Split muro (D01)' },
  D02: { codigo: 'D02', equipo: 'Aire acondicionado de ventana', neto: 60000, estado: 'Referencial', grupoDiagnostico: 'split', descripcion: 'Mantención preventiva equipo de ventana (D02)' },
  D03: { codigo: 'D03', equipo: 'Aire acondicionado portátil', neto: 45000, estado: 'Referencial', grupoDiagnostico: 'split', descripcion: 'Mantención preventiva equipo portátil (D03)' },
  D04: { codigo: 'D04', equipo: 'Multisplit de 2 interiores', neto: 120000, estado: 'Referencial', grupoDiagnostico: 'cassette', descripcion: 'Mantención preventiva Multisplit 2 interiores + 1 exterior (D04)' },
  D05: { codigo: 'D05', equipo: 'Multisplit de 3 interiores', neto: 180000, estado: 'Referencial', grupoDiagnostico: 'ducto', descripcion: 'Mantención preventiva Multisplit 3 interiores + 1 exterior (D05)' },

  C01: { codigo: 'C01', equipo: 'Split cassette / Equipo 360', neto: 90000, estado: 'Referencial', grupoDiagnostico: 'cassette', descripcion: 'Mantención preventiva Cassette / Equipo 360 UI + UE (C01)' },
  C02: { codigo: 'C02', equipo: 'Split piso cielo / piso techo', neto: 90000, estado: 'Referencial', grupoDiagnostico: 'piso techo', descripcion: 'Mantención preventiva Split Piso-Cielo / Piso-Techo UI + UE (C02)' },
  C03: { codigo: 'C03', equipo: 'Split ducto', neto: 105000, estado: 'Referencial', grupoDiagnostico: 'ducto', descripcion: 'Mantención preventiva Split Ducto UI + UE (C03, sin red de ductos)' },
  C04: { codigo: 'C04', equipo: 'Unidad interior VRV o VRF', neto: 60000, estado: 'Referencial', grupoDiagnostico: 'vrv', descripcion: 'Mantención preventiva unidad interior VRV/VRF (C04)' },
  C05: { codigo: 'C05', equipo: 'Unidad exterior VRV o VRF', neto: 150000, estado: 'Referencial', grupoDiagnostico: 'vrv', descripcion: 'Mantención preventiva unidad exterior VRV/VRF (C05)' },
  C06: { codigo: 'C06', equipo: 'Fan coil accesible', neto: 60000, estado: 'Referencial', grupoDiagnostico: 'ducto', descripcion: 'Mantención preventiva Fan coil accesible (C06)' },
  C07: { codigo: 'C07', equipo: 'Fan coil oculto o ductado', neto: 90000, estado: 'Referencial', grupoDiagnostico: 'ducto', descripcion: 'Mantención preventiva Fan coil oculto/ductado (C07)' },
  C08: { codigo: 'C08', equipo: 'Split enfriado por agua', neto: 120000, estado: 'Referencial', grupoDiagnostico: 'cassette', descripcion: 'Mantención preventiva Split enfriado por agua (C08)' },
  C09: { codigo: 'C09', equipo: 'Equipo de precisión o close control', neto: 240000, estado: 'Referencial', grupoDiagnostico: 'chiller', descripcion: 'Mantención preventiva equipo de precisión / Close Control (C09)' },

  I01: { codigo: 'I01', equipo: 'Rooftop o compacto hasta 10 TR', neto: 180000, estado: 'Referencial', grupoDiagnostico: 'chiller', descripcion: 'Mantención preventiva Rooftop / compacto hasta 10 TR (I01)' },
  I02: { codigo: 'I02', equipo: 'Rooftop de más de 10 a 25 TR', neto: 300000, estado: 'Referencial', grupoDiagnostico: 'chiller', descripcion: 'Mantención preventiva Rooftop > 10 a 25 TR (I02)' },
  I03: { codigo: 'I03', equipo: 'Rooftop de más de 25 a 50 TR', neto: 480000, estado: 'Referencial', grupoDiagnostico: 'chiller', descripcion: 'Mantención preventiva Rooftop > 25 a 50 TR (I03)' },
  I04: { codigo: 'I04', equipo: 'UMA compacta de una sección', neto: 180000, estado: 'Referencial', grupoDiagnostico: 'chiller', descripcion: 'Mantención preventiva UMA compacta 1 sección (I04)' },
  I05: { codigo: 'I05', equipo: 'UMA industrial de varias secciones', neto: 360000, estado: 'Referencial', grupoDiagnostico: 'chiller', descripcion: 'Mantención preventiva UMA industrial multi-sección (I05)' },
  I06: { codigo: 'I06', equipo: 'Chiller aire hasta 30 TR', neto: 360000, estado: 'Referencial', grupoDiagnostico: 'chiller', descripcion: 'Mantención preventiva externa Chiller aire hasta 30 TR (I06)' },
  I07: { codigo: 'I07', equipo: 'Chiller aire > 30 a 100 TR', neto: 600000, estado: 'Referencial', grupoDiagnostico: 'chiller', descripcion: 'Mantención preventiva externa Chiller aire > 30 a 100 TR (I07)' },
  I08: { codigo: 'I08', equipo: 'Chiller aire > 100 a 300 TR', neto: 960000, estado: 'Referencial', grupoDiagnostico: 'chiller', descripcion: 'Mantención preventiva Chiller aire > 100 a 300 TR (I08)' },
  I09: { codigo: 'I09', equipo: 'Chiller agua hasta 300 TR', neto: 1200000, estado: 'Referencial', grupoDiagnostico: 'chiller', descripcion: 'Mantención preventiva Chiller agua hasta 300 TR (I09)' },
  I10: { codigo: 'I10', equipo: 'Chiller centrífugo o > 300 TR', neto: 1800000, estado: 'Referencial', grupoDiagnostico: 'chiller', descripcion: 'Mantención preventiva Chiller centrífugo / > 300 TR (I10)' },
  I11: { codigo: 'I11', equipo: 'Dry cooler', neto: 240000, estado: 'Referencial', grupoDiagnostico: 'chiller', descripcion: 'Mantención preventiva Dry cooler (I11)' },
  I12: { codigo: 'I12', equipo: 'Torre de enfriamiento', neto: 300000, estado: 'Referencial', grupoDiagnostico: 'chiller', descripcion: 'Mantención preventiva mecánica Torre de enfriamiento (I12)' },

  V01: { codigo: 'V01', equipo: 'Extractor o inyector pequeño', neto: 60000, estado: 'Referencial', grupoDiagnostico: 'split', descripcion: 'Mantención preventiva extractor/inyector pequeño (V01)' },
  V02: { codigo: 'V02', equipo: 'Extractor o inyector industrial', neto: 120000, estado: 'Referencial', grupoDiagnostico: 'ducto', descripcion: 'Mantención preventiva extractor/inyector industrial (V02)' },
  V03: { codigo: 'V03', equipo: 'Cortina de aire', neto: 45000, estado: 'Referencial', grupoDiagnostico: 'split', descripcion: 'Mantención preventiva Cortina de aire (V03)' },
  V04: { codigo: 'V04', equipo: 'Recuperador de calor de ventilación', neto: 120000, estado: 'Referencial', grupoDiagnostico: 'ducto', descripcion: 'Mantención preventiva Recuperador de calor (V04)' },

  H01: { codigo: 'H01', equipo: 'Bomba recirculadora de climatización', neto: 60000, estado: 'Referencial', grupoDiagnostico: 'split', descripcion: 'Mantención preventiva Bomba recirculadora (H01)' },
  E01: { codigo: 'E01', equipo: 'Tablero eléctrico de climatización', neto: 120000, estado: 'Referencial', grupoDiagnostico: 'ducto', descripcion: 'Mantención preventiva Tablero eléctrico climatización (E01)' },
  E02: { codigo: 'E02', equipo: 'Control centralizado de climatización', neto: 180000, estado: 'Referencial', grupoDiagnostico: 'vrv', descripcion: 'Mantención preventiva Control centralizado (E02)' },
};

// Tarifas base para diagnóstico en visita técnica + backward-compat de categorías principales
const TARIFAS_BASE_POR_EQUIPO = {
  split: {
    'Mantención': { neto: TARIFAS_PREVENTIVAS.D01.neto, descripcion: TARIFAS_PREVENTIVAS.D01.descripcion },
    'Falla Técnica': { neto: 35000, descripcion: 'Visita diagnóstico técnico especializado unidad residencial / Split' },
  },
  cassette: {
    'Mantención': { neto: TARIFAS_PREVENTIVAS.C01.neto, descripcion: TARIFAS_PREVENTIVAS.C01.descripcion },
    'Falla Técnica': { neto: 45000, descripcion: 'Diagnóstico técnico correctivo unidad Cassette / Equipo 360 comercial' },
  },
  'piso techo': {
    'Mantención': { neto: TARIFAS_PREVENTIVAS.C02.neto, descripcion: TARIFAS_PREVENTIVAS.C02.descripcion },
    'Falla Técnica': { neto: 45000, descripcion: 'Diagnóstico técnico correctivo unidad Piso-Cielo / Piso-Techo' },
  },
  ducto: {
    'Mantención': { neto: TARIFAS_PREVENTIVAS.C03.neto, descripcion: TARIFAS_PREVENTIVAS.C03.descripcion },
    'Falla Técnica': { neto: 55000, descripcion: 'Diagnóstico técnico sistema por Ducto / Fan coil / Ventilación' },
  },
  vrv: {
    'Mantención': { neto: TARIFAS_PREVENTIVAS.C05.neto, descripcion: TARIFAS_PREVENTIVAS.C05.descripcion },
    'Falla Técnica': { neto: 90000, descripcion: 'Diagnóstico electrónico y presiones sistema VRV/VRF / Control' },
  },
  chiller: {
    'Mantención': { neto: TARIFAS_PREVENTIVAS.I06.neto, descripcion: TARIFAS_PREVENTIVAS.I06.descripcion },
    'Falla Técnica': { neto: 110000, descripcion: 'Diagnóstico especializado en planta Chiller / Rooftop / UMA industrial' },
  },
};

// Alias para normalizar tipos de equipos hacia las 6 categorías diagnósticas principales
const ALIAS_EQUIPOS = {
  'split invertido': 'split',
  'split muro': 'split',
  multisplit: 'cassette',
  bisplit: 'cassette',
  trisplit: 'ducto',
  ventana: 'split',
  consola: 'split',
  portatil: 'split',
  'cortina de aire': 'split',
  'extractor pequeno': 'split',
  'bomba recirculadora': 'split',
  'bomba climatizacion': 'split',
  'cassette 360': 'cassette',
  'equipo 360': 'cassette',
  'tipo 360': 'cassette',
  'split enfriado por agua': 'cassette',
  'piso cielo': 'piso techo',
  'split piso cielo': 'piso techo',
  fancoil: 'ducto',
  'fan coil': 'ducto',
  'extractor industrial': 'ducto',
  extractor: 'split',
  inyector: 'split',
  'recuperador de calor': 'ducto',
  'tablero electrico': 'ducto',
  vrf: 'vrv',
  'control centralizado': 'vrv',
  'close control': 'chiller',
  'equipo de precision': 'chiller',
  rooftop: 'chiller',
  compacto: 'chiller',
  uma: 'chiller',
  manejadora: 'chiller',
  'dry cooler': 'chiller',
  'torre de enfriamiento': 'chiller',
};

/**
 * Normaliza texto eliminando diacríticos para matchear categorías como "portátil" o "piso-cielo".
 */
function normalizarClave(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normaliza la cantidad numérica de equipos solicitados (entero entre 1 y 100, defecto 1).
 * @param {number|string|null|undefined} valor
 * @returns {number}
 */
function normalizarCantidadEquipos(valor) {
  const num = Number(valor);
  if (!Number.isFinite(num) || num < 1) return 1;
  return Math.min(Math.floor(num), 100);
}

/**
 * Extrae capacidad estimada en TR (Toneladas de Refrigeración; 1 TR = 12.000 BTU/h)
 * a partir del tipo de equipo o campo `equipo_capacidad`.
 * @returns {number|null}
 */
function extraerCapacidadEnTR(equipoTipo = '', equipoCapacidad = '') {
  const combinado = normalizarClave(`${equipoTipo} ${equipoCapacidad}`);
  if (!combinado) return null;

  const matchTR = /(\d+(?:[.,]\d+)?)\s*(?:tr|ton|toneladas?)\b/.exec(combinado);
  if (matchTR) {
    const val = Number(matchTR[1].replace(',', '.'));
    return Number.isFinite(val) && val > 0 ? val : null;
  }

  const matchBtu = /(\d[\d.,]*)\s*(?:k\s*)?(?:btu|btuh|btu\/h)\b/.exec(combinado);
  if (matchBtu) {
    const rawNum = matchBtu[1].replace(/\./g, '').replace(',', '.');
    let btu = Number(rawNum);
    if (!Number.isFinite(btu) || btu <= 0) return null;
    if (/^\d+(?:[.,]\d+)?\s*k\b/i.test(matchBtu[0]) || btu < 1000) {
      btu *= 1000;
    }
    return Number((btu / 12000).toFixed(2));
  }

  return null;
}

/**
 * Resuelve el ítem preventivo exacto (D01–E02) según el tipo y capacidad ingresada.
 * Retorna `{ requiereEvaluacion: true }` para casos fuera de rango plano (ej. Rooftop > 50 TR).
 */
function resolverTarifaPreventiva(equipoTipo, equipoCapacidad = '') {
  const limpio = normalizarClave(`${equipoTipo || ''} ${equipoCapacidad || ''}`);
  if (!limpio || limpio.includes('dato por confirmar')) return null;

  const tr = extraerCapacidadEnTR(equipoTipo, equipoCapacidad);

  if (limpio.includes('close control') || limpio.includes('precision')) {
    return TARIFAS_PREVENTIVAS.C09;
  }
  if (limpio.includes('rooftop') || limpio.includes('compacto')) {
    if (tr !== null && tr > 50) {
      return { requiereEvaluacion: true, codigo: 'I03+', motivo: 'Rooftop > 50 TR requiere cotización específica' };
    }
    if (tr !== null && tr > 25) return TARIFAS_PREVENTIVAS.I03;
    if (tr !== null && tr > 10) return TARIFAS_PREVENTIVAS.I02;
    return TARIFAS_PREVENTIVAS.I01;
  }
  if (limpio.includes('uma') || limpio.includes('manejadora')) {
    if (
      limpio.includes('industrial') ||
      limpio.includes('varias secciones') ||
      limpio.includes('multiseccion') ||
      (tr !== null && tr > 15)
    ) {
      return TARIFAS_PREVENTIVAS.I05;
    }
    return TARIFAS_PREVENTIVAS.I04;
  }
  if (limpio.includes('dry cooler')) return TARIFAS_PREVENTIVAS.I11;
  if (limpio.includes('torre') && limpio.includes('enfriamiento')) return TARIFAS_PREVENTIVAS.I12;
  if (limpio.includes('chiller')) {
    if (limpio.includes('centrifug') || (tr !== null && tr > 300)) return TARIFAS_PREVENTIVAS.I10;
    if (limpio.includes('agua')) return TARIFAS_PREVENTIVAS.I09;
    if (tr !== null && tr > 100) return TARIFAS_PREVENTIVAS.I08;
    if (tr !== null && tr > 30) return TARIFAS_PREVENTIVAS.I07;
    return TARIFAS_PREVENTIVAS.I06;
  }
  if (limpio.includes('vrv') || limpio.includes('vrf')) {
    if (limpio.includes('interior') || /\bui\b/.test(limpio)) return TARIFAS_PREVENTIVAS.C04;
    return TARIFAS_PREVENTIVAS.C05;
  }
  if (limpio.includes('fan coil') || limpio.includes('fancoil')) {
    if (limpio.includes('ocult') || limpio.includes('ductad')) return TARIFAS_PREVENTIVAS.C07;
    return TARIFAS_PREVENTIVAS.C06;
  }
  if (limpio.includes('multisplit') || limpio.includes('bisplit') || limpio.includes('trisplit')) {
    if (/\b3\b/.test(limpio) || limpio.includes('tres') || limpio.includes('trisplit')) {
      return TARIFAS_PREVENTIVAS.D05;
    }
    return TARIFAS_PREVENTIVAS.D04;
  }
  if (limpio.includes('cortina de aire')) return TARIFAS_PREVENTIVAS.V03;
  if (limpio.includes('recuperador')) return TARIFAS_PREVENTIVAS.V04;
  if (limpio.includes('extractor') || limpio.includes('inyector')) {
    if (limpio.includes('industrial') || limpio.includes('grande')) return TARIFAS_PREVENTIVAS.V02;
    return TARIFAS_PREVENTIVAS.V01;
  }
  if (limpio.includes('bomba')) return TARIFAS_PREVENTIVAS.H01;
  if (limpio.includes('tablero')) return TARIFAS_PREVENTIVAS.E01;
  if (limpio.includes('control centralizado')) return TARIFAS_PREVENTIVAS.E02;
  if (limpio.includes('cassette') || limpio.includes('equipo 360') || limpio.includes('tipo 360')) {
    return TARIFAS_PREVENTIVAS.C01;
  }
  if (limpio.includes('piso techo') || limpio.includes('piso cielo')) {
    return TARIFAS_PREVENTIVAS.C02;
  }
  if (limpio.includes('ducto')) return TARIFAS_PREVENTIVAS.C03;
  if (limpio.includes('split') && limpio.includes('agua')) return TARIFAS_PREVENTIVAS.C08;
  if (limpio.includes('portatil')) return TARIFAS_PREVENTIVAS.D03;
  if (limpio.includes('ventana')) return TARIFAS_PREVENTIVAS.D02;
  if (limpio.includes('split') || limpio.includes('consola')) return TARIFAS_PREVENTIVAS.D01;

  return null;
}

/**
 * Normaliza la clave del equipo a una de las categorías diagnósticas conocidas.
 * @param {string|null|undefined} equipoTipo
 * @returns {string|null}
 */
function normalizarCategoriaEquipo(equipoTipo) {
  if (!equipoTipo || typeof equipoTipo !== 'string') return null;
  const limpio = normalizarClave(equipoTipo);
  if (!limpio || limpio.includes('dato por confirmar')) return null;

  for (const [alias, destino] of Object.entries(ALIAS_EQUIPOS)) {
    if (limpio.includes(alias)) return destino;
  }
  for (const key of Object.keys(TARIFAS_BASE_POR_EQUIPO)) {
    if (limpio.includes(key)) return key;
  }
  return null;
}

function normalizarSubtipoMantencion(valor) {
  if (!valor || typeof valor !== 'string') return 'No especificado';
  const norm = normalizarClave(valor);
  if (norm.includes('reparacion')) return 'Reparación';
  if (norm.includes('correctiva')) return 'Correctiva';
  if (norm.includes('preventiva')) return 'Preventiva';
  return 'No especificado';
}

/**
 * Calcula el borrador de cotización referencial para una ficha o ticket de triage.
 *
 * @param {Object} params
 * @returns {Object|null}
 */
function calcularCotizacionBorrador(params = {}) {
  const motivo = (params.tipo_solicitud || params.motivo_principal || '').trim();
  const subtipoMantencion = normalizarSubtipoMantencion(params.subtipo_mantencion);
  const equipoCapacidad =
    typeof params.equipo_capacidad === 'string' && params.equipo_capacidad.trim()
      ? params.equipo_capacidad.trim()
      : null;

  const sintomaNorm = normalizarClave(params.sintoma_observacion || '');
  const tipoNorm = normalizarClave(params.equipo_tipo || '');
  const inferirIndustrialVent =
    (tipoNorm.includes('extractor') || tipoNorm.includes('inyector')) &&
    !tipoNorm.includes('industrial') &&
    /\b(?:extractor|extractores|inyector|inyectores)\s+(?:de\s+aire\s+)?(?:industrial(?:es)?|grandes?)\b/i.test(sintomaNorm);
  const equipoTipoEfectivo = inferirIndustrialVent
    ? `${params.equipo_tipo} industrial`.trim()
    : params.equipo_tipo;
  const categoriaEquipo = normalizarCategoriaEquipo(equipoTipoEfectivo);

  // Opción A comercial + CA-3: no inventar montos en Instalación, Suministro, Arriendo, Proyectos o Reparación
  if (
    !categoriaEquipo ||
    !motivo ||
    motivo === 'Otra Consulta' ||
    motivo === 'Proyecto Comercial' ||
    motivo === 'Instalación' ||
    motivo === 'Cotización' ||
    motivo === 'Arriendo' ||
    subtipoMantencion === 'Reparación' ||
    (typeof params.equipo_marca === 'string' && params.equipo_marca.toLowerCase().includes('dato por confirmar'))
  ) {
    return null;
  }

  let base = null;
  let codigoTarifario = null;
  let estadoValor = 'Referencial';

  if (motivo === 'Mantención') {
    const tarifaPrev = resolverTarifaPreventiva(equipoTipoEfectivo, equipoCapacidad || '');
    if (!tarifaPrev || tarifaPrev.requiereEvaluacion) {
      return null;
    }
    base = { neto: tarifaPrev.neto, descripcion: tarifaPrev.descripcion };
    codigoTarifario = tarifaPrev.codigo;
    estadoValor = tarifaPrev.estado;
  } else {
    const tablaEquipo = TARIFAS_BASE_POR_EQUIPO[categoriaEquipo];
    if (!tablaEquipo || !tablaEquipo[motivo]) {
      return null;
    }
    base = tablaEquipo[motivo];
  }

  const cantidad = normalizarCantidadEquipos(params.cantidad_equipos ?? params.cantidad);
  const netoEquipos = base.neto * cantidad;
  const descCapacidad = equipoCapacidad ? ` · ${equipoCapacidad}` : '';
  const descripcionItem =
    cantidad > 1
      ? `${base.descripcion}${descCapacidad} (${cantidad} unidades x ${formatearCLP(base.neto)} c/u)`
      : `${base.descripcion}${descCapacidad}`;

  const items = [
    {
      descripcion: descripcionItem,
      neto: netoEquipos,
    },
  ];

  // Recargo de urgencia técnica cuando prioridad es Alta en Falla Técnica
  const prioridad = (params.prioridad || params.prioridad_sugerida || 'Normal').toLowerCase();
  if (motivo === 'Falla Técnica' && prioridad === 'alta') {
    items.push({
      descripcion: 'Recargo atención de urgencia prioridad Alta (SLA preferente)',
      neto: 15000,
    });
  }

  const subtotal_neto = items.reduce((acc, item) => acc + item.neto, 0);
  const iva = Math.round(subtotal_neto * IVA_RATE);
  const total_clp = subtotal_neto + iva;

  return {
    subtotal_neto,
    iva,
    total_clp,
    items,
    cantidad_equipos: cantidad,
    valor_unitario_neto: base.neto,
    codigo_tarifario: codigoTarifario,
    estado_valor: estadoValor,
    subtipo_mantencion: subtipoMantencion,
    equipo_capacidad: equipoCapacidad,
    alcance_nota: motivo === 'Mantención' ? NOTA_ALCANCE_PREVENTIVA : 'Solo visita diagnóstico técnica; repuestos/correctivos aparte',
    moneda: 'CLP',
    es_referencial: true,
  };
}

/**
 * Inyecta en la respuesta de WhatsApp el valor estimado determinista y contacto comercial
 * cuando el cliente completa datos tarifables o solicita derivación (AAI-25 CA-3 / CA-4).
 *
 * @param {string} respuestaBase
 * @param {Object} ficha
 * @param {number|string|null} [casoId]
 * @returns {string}
 */
function enriquecerRespuestaConCotizacion(respuestaBase, ficha = {}, casoId = null) {
  const textoBase = typeof respuestaBase === 'string' ? respuestaBase.trim() : '';
  if (!textoBase || ficha._noPersistir) return textoBase;

  const tieneOpcionesSinDerivacion =
    !ficha.requiere_derivacion && Array.isArray(ficha.opciones_botones) && ficha.opciones_botones.length > 0;
  if (tieneOpcionesSinDerivacion) return textoBase;

  const cotizacion = calcularCotizacionBorrador(ficha);
  const motivo = (ficha.tipo_solicitud || ficha.motivo_principal || '').trim();
  const subtipo = normalizarSubtipoMantencion(ficha.subtipo_mantencion);
  const datosCompletos = Boolean(ficha.requiere_derivacion || (ficha.cliente_nombre && ficha.sucursal_comuna));

  if (!datosCompletos) return textoBase;

  const contacto = textoBase.includes('Benjamin@interchileclima.cl')
    ? ''
    : `\n📞 Contacto comercial: ${CONTACTO_COMERCIAL}`;

  if (cotizacion) {
    const partes = [];
    if (casoId) partes.push(`Folio #${casoId}`);
    if (cotizacion.codigo_tarifario) partes.push(cotizacion.codigo_tarifario);
    if (cotizacion.cantidad_equipos > 1) partes.push(`${cotizacion.cantidad_equipos} equipos`);
    const folioTxt = partes.length > 0 ? ` (${partes.join(' · ')})` : '';
    const notaAlcance =
      motivo === 'Mantención'
        ? '(Solo mano de obra preventiva; insumos, repuestos, refrigerante, traslados y correctivos aparte · no es presupuesto oficial)'
        : '(Estimación referencial del bot; traslados y reparaciones se cotizan aparte · no es presupuesto oficial)';
    return (
      `${textoBase}\n\n` +
      `💰 Estimación referencial${folioTxt}: Neto ${formatearCLP(cotizacion.subtotal_neto)} + ` +
      `IVA (19%) ${formatearCLP(cotizacion.iva)} = Total estimado ${formatearCLP(cotizacion.total_clp)}.\n` +
      `${notaAlcance}` +
      contacto
    );
  }

  const requiereEvaluacionTecnica =
    motivo === 'Proyecto Comercial' ||
    motivo === 'Instalación' ||
    motivo === 'Cotización' ||
    motivo === 'Arriendo' ||
    subtipo === 'Reparación' ||
    String(ficha.equipo_tipo || '').includes('dato por confirmar') ||
    String(ficha.equipo_marca || '').includes('dato por confirmar') ||
    /rooftop|compacto/i.test(String(ficha.equipo_tipo || ''));

  if (requiereEvaluacionTecnica) {
    return (
      `${textoBase}\n\n` +
      `📋 Valor sujeto a evaluación y visita técnica por ejecutivo comercial.` +
      contacto
    );
  }

  return textoBase;
}

module.exports = {
  calcularCotizacionBorrador,
  enriquecerRespuestaConCotizacion,
  normalizarCategoriaEquipo,
  normalizarCantidadEquipos,
  normalizarSubtipoMantencion,
  extraerCapacidadEnTR,
  resolverTarifaPreventiva,
  formatearCLP,
  IVA_RATE,
  CONTACTO_COMERCIAL,
  NOTA_ALCANCE_PREVENTIVA,
  TARIFAS_PREVENTIVAS,
  TARIFAS_BASE_POR_EQUIPO,
};
