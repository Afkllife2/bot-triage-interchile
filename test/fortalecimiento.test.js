/**
 * test/fortalecimiento.test.js
 *
 * Pruebas unitarias e integración para el endurecimiento operativo del bot:
 * 1) Tolerancia a BTU/capacidades, acentos y typos controlados en `kronos.js` + `arneses.js`
 *    sin relajar la detección de marcas/modelos/repuestos inventados.
 * 2) Soporte de `cantidad_equipos` en `cotizador.js` y `pdfGenerator.js`.
 * 3) Deduplicación de webhooks (`wamid`) y respuesta ante multimedia (`image`, `audio`, `video`, `document`, `location`, `reaction`) en `server.js`.
 */
process.env.META_APP_SECRET = 'secreto_fortalecimiento_test';
process.env.META_VERIFY_TOKEN = 'verify_fortalecimiento_test';
process.env.TRIAGE_API_TOKEN = 'triage_token_fortalecimiento_test';

jest.mock('../src/brain', () => ({
  extraerFichaTriage: jest.fn(),
  estaClienteDerivado: jest.fn().mockResolvedValue(false),
  MENSAJE_ESTATICO_DERIVADO: 'Tu caso ya fue escalado a nuestro equipo.',
}));

jest.mock('../src/db', () => ({
  guardarCasoTriage: jest.fn().mockResolvedValue(501),
  getTicketsDashboard: jest.fn().mockResolvedValue([]),
  registrarMensajeWebhookSiNuevo: jest.fn().mockResolvedValue(true),
}));

jest.mock('../src/whatsapp', () => ({
  enviarMensajeWhatsApp: jest.fn().mockResolvedValue(undefined),
  enviarMensajeConBotones: jest.fn().mockResolvedValue(undefined),
}));

const crypto = require('crypto');
const request = require('supertest');
const app = require('../src/server');
const { extraerFichaTriage } = require('../src/brain');
const db = require('../src/db');
const { enviarMensajeWhatsApp } = require('../src/whatsapp');
const { validarFichaConKronos } = require('../src/arneses');
const { calcularCotizacionBorrador, enriquecerRespuestaConCotizacion } = require('../src/cotizador');
const { generarFichaCotizacionPDF } = require('../src/pdfGenerator');

const TEL = '56981112222';

function payloadWebhook(message, tel = TEL) {
  return {
    object: 'whatsapp_business_account',
    entry: [{ changes: [{ value: { contacts: [{ wa_id: tel }], messages: [message] } }] }],
  };
}

function firmar(body) {
  const raw = JSON.stringify(body);
  const sig = 'sha256=' + crypto.createHmac('sha256', process.env.META_APP_SECRET).update(raw).digest('hex');
  return { raw, sig };
}

function postWebhook(body) {
  const { raw, sig } = firmar(body);
  return request(app)
    .post('/webhooks/meta')
    .set('Content-Type', 'application/json')
    .set('x-hub-signature-256', sig)
    .send(raw);
}

describe('Pilar 1 — Tolerancia real en Kronos y Arnés sin perder control anti-alucinación', () => {
  test('Acepta marcas/modelos con capacidad térmica (BTU, kW, TR) y acentos reales', async () => {
    const res1 = await validarFichaConKronos({
      tipo_solicitud: 'Mantención',
      equipo_marca: 'Daikin 18.000 BTU',
      equipo_tipo: 'Split portátil',
      sintoma_observacion: 'Limpieza anual',
    });
    expect(res1.valido).toBe(true);
    expect(res1.fichaCorregida.equipo_marca).toBe('Daikin 18.000 BTU');
    expect(res1.fichaCorregida.equipo_tipo).toBe('Split portátil');

    const res2 = await validarFichaConKronos({
      tipo_solicitud: 'Instalación',
      equipo_marca: 'Samsung WindFree 12000 BTU',
      equipo_tipo: 'Piso-Techo',
      sintoma_observacion: 'Equipo nuevo en oficina',
    });
    expect(res2.valido).toBe(true);
  });

  test('Corrige typos frecuentes de marca/tipo sin marcar falso positivo como inventado', async () => {
    const res = await validarFichaConKronos({
      tipo_solicitud: 'Falla Técnica',
      equipo_marca: 'Mitsubichi',
      equipo_tipo: 'Casette',
      sintoma_observacion: 'No enfría',
    });
    expect(res.valido).toBe(true);
    expect(res.fichaCorregida.equipo_marca).toBe('Mitsubishi');
    expect(res.fichaCorregida.equipo_tipo).toBe('Cassette');
  });

  test('Rechaza modelos o repuestos inventados con precisión (no culpa verbos como "Necesita")', async () => {
    const resFalsoRep = await validarFichaConKronos({
      tipo_solicitud: 'Falla Técnica',
      equipo_marca: 'Daikin',
      equipo_tipo: 'Split',
      sintoma_observacion: 'Necesita cambio de repuesto NanoCore Z47 del compresor.',
    });
    expect(resFalsoRep.valido).toBe(false);
    expect(resFalsoRep.motivo).toBe('repuesto_no_encontrado');
    expect(resFalsoRep.fichaCorregida.sintoma_observacion).toBe(
      'Necesita cambio de repuesto [repuesto por confirmar] Z47 del compresor.'
    );

    const resValidoRep = await validarFichaConKronos({
      tipo_solicitud: 'Falla Técnica',
      equipo_marca: 'Daikin',
      equipo_tipo: 'Split',
      sintoma_observacion: 'Necesita cambio urgente de repuesto filtro de aire y gas refrigerante.',
    });
    expect(resValidoRep.valido).toBe(true);
    expect(resValidoRep.motivo).toBeNull();
  });
});

describe('Pilar 2 — Tarifario oficial InterChile (D01-E02), Opción A y multi-equipo', () => {
  test('Multiplica tarifa unitaria D01 ($60.000) por cantidad_equipos manteniendo IVA 19% exacto', () => {
    const cot = calcularCotizacionBorrador({
      tipo_solicitud: 'Mantención',
      equipo_tipo: 'Split',
      equipo_marca: 'Daikin 18000 BTU',
      cantidad_equipos: 3,
    });
    expect(cot).not.toBeNull();
    expect(cot.codigo_tarifario).toBe('D01');
    expect(cot.estado_valor).toBe('Confirmado');
    expect(cot.cantidad_equipos).toBe(3);
    expect(cot.valor_unitario_neto).toBe(60000);
    expect(cot.subtotal_neto).toBe(180000);
    expect(cot.iva).toBe(34200);
    expect(cot.total_clp).toBe(214200);
    expect(cot.items[0].descripcion).toContain('3 unidades');

    const texto = enriquecerRespuestaConCotizacion(
      'Confirmado.',
      {
        tipo_solicitud: 'Mantención',
        equipo_tipo: 'Split',
        cantidad_equipos: 3,
        cliente_nombre: 'Empresa Alfa',
        sucursal_comuna: 'Providencia',
      },
      77
    );
    expect(texto).toContain('Folio #77 · D01 · 3 equipos');
    expect(texto).toContain('$214.200 CLP');

    const cotEmergencia = calcularCotizacionBorrador({
      tipo_solicitud: 'Falla Técnica',
      equipo_tipo: 'Cassette',
      equipo_marca: 'Daikin',
      prioridad: 'Alta',
      cantidad_equipos: 2,
    });
    expect(cotEmergencia.subtotal_neto).toBe(45000 * 2 + 15000);
    expect(cotEmergencia.iva).toBe(Math.round(105000 * 0.19));
    expect(cotEmergencia.total_clp).toBe(124950);

    const cotFallbackCantidad = calcularCotizacionBorrador({
      tipo_solicitud: 'Mantención',
      equipo_tipo: 'Split',
      cantidad_equipos: -3,
    });
    expect(cotFallbackCantidad.cantidad_equipos).toBe(1);
    expect(cotFallbackCantidad.total_clp).toBe(71400);

    const pdf = generarFichaCotizacionPDF({
      id: 77,
      cliente_nombre: 'Empresa Alfa',
      motivo_principal: 'Mantención',
      equipo_tipo: 'Split',
      equipo_marca: 'Daikin',
      cantidad_equipos: 3,
      cotizacion_neto: 180000,
      cotizacion_iva: 34200,
      cotizacion_total: 214200,
    })
      .toString('latin1')
      .replace(/\\([()])/g, '$1');
    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(pdf).toContain('Split (x3)');
    expect(pdf).toContain('$214.200 CLP');
  });

  test('Valida 34 ítems preventivos (D01-E02), bandas TR y Opción A sin precios inventados', async () => {
    const arnes360 = await validarFichaConKronos({
      tipo_solicitud: 'Mantención',
      equipo_tipo: 'Equipo 360',
      equipo_capacidad: '36.000 BTU',
      equipo_marca: 'Samsung',
      subtipo_mantencion: 'Preventiva',
      sintoma_observacion: 'Mantención preventiva semestral mall',
    });
    expect(arnes360.valido).toBe(true);

    // C01: Equipo 360 / Cassette ($90.000 netos)
    const cot360 = calcularCotizacionBorrador({
      tipo_solicitud: 'Mantención',
      equipo_tipo: 'Equipo 360',
      equipo_capacidad: '36.000 BTU',
      subtipo_mantencion: 'Preventiva',
    });
    expect(cot360).not.toBeNull();
    expect(cot360.codigo_tarifario).toBe('C01');
    expect(cot360.subtotal_neto).toBe(90000);
    expect(cot360.total_clp).toBe(107100);

    // D04/D05: Multisplit 2 y 3 interiores; I01-I03: Rooftop por TR (> 50 TR evalúa en terreno)
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Multisplit de 2 interiores' }).subtotal_neto).toBe(120000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Multisplit de 3 interiores' }).subtotal_neto).toBe(180000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Unidad interior VRV' }).subtotal_neto).toBe(60000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Unidad exterior VRF' }).subtotal_neto).toBe(150000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Fan coil oculto' }).subtotal_neto).toBe(90000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Close Control' }).subtotal_neto).toBe(240000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Rooftop', equipo_capacidad: '10 TR' }).subtotal_neto).toBe(180000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Rooftop', equipo_capacidad: '20 TR' }).subtotal_neto).toBe(300000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Rooftop', equipo_capacidad: '180.000 BTU' }).subtotal_neto).toBe(300000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Rooftop', equipo_capacidad: '40 TR' }).subtotal_neto).toBe(480000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Rooftop', equipo_capacidad: '60 TR' })).toBeNull();
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Chiller agua', equipo_capacidad: '200 TR' }).subtotal_neto).toBe(1200000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Chiller', equipo_capacidad: '400 TR' }).subtotal_neto).toBe(1800000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Dry cooler' }).subtotal_neto).toBe(240000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Torre de enfriamiento' }).subtotal_neto).toBe(300000);
    expect(calcularCotizacionBorrador({ tipo_solicitud: 'Mantención', equipo_tipo: 'Control centralizado' }).subtotal_neto).toBe(180000);

    // Opción A: Reparación, Instalación, Suministro (Cotización) y Arriendo no inventan montos cerrados
    for (const casoSinTarifa of [
      { tipo_solicitud: 'Mantención', equipo_tipo: 'Equipo 360', subtipo_mantencion: 'Reparación' },
      { tipo_solicitud: 'Instalación', equipo_tipo: 'Split', equipo_marca: 'Daikin' },
      { tipo_solicitud: 'Cotización', equipo_tipo: 'Cassette', equipo_marca: 'Samsung' },
      { tipo_solicitud: 'Arriendo', equipo_tipo: 'Portátil', equipo_marca: 'Midea' },
    ]) {
      expect(calcularCotizacionBorrador(casoSinTarifa)).toBeNull();
    }

    // Arnés valida nuevos equipos industriales sin arrojar falsos [dato por confirmar]
    const arnesIndustrial = await validarFichaConKronos({
      tipo_solicitud: 'Mantención',
      equipo_tipo: 'Torre de enfriamiento',
      equipo_capacidad: '300 TR',
      equipo_marca: 'Carrier',
      sintoma_observacion: 'Limpieza mecánica de aspersores',
    });
    expect(arnesIndustrial.valido).toBe(true);

    const msgInstalacion = enriquecerRespuestaConCotizacion(
      'Evaluaremos la instalación en terreno.',
      {
        tipo_solicitud: 'Instalación',
        equipo_tipo: 'Split',
        cliente_nombre: 'Mall Marina',
        sucursal_comuna: 'Viña del Mar',
      },
      91
    );
    expect(msgInstalacion).toContain('Valor sujeto a evaluación y visita técnica por ejecutivo comercial');
    expect(msgInstalacion).not.toContain('Total estimado $');

    const pdfInstalacion = generarFichaCotizacionPDF({
      id: 91,
      cliente_nombre: 'Mall Marina',
      motivo_principal: 'Instalación',
      equipo_tipo: 'Split',
      equipo_capacidad: '18.000 BTU',
    })
      .toString('latin1')
      .replace(/\\([()])/g, '$1');
    expect(pdfInstalacion).toContain('FICHA TECNICA DE LEVANTAMIENTO');
    expect(pdfInstalacion).toContain('Split · 18.000 BTU');

    // Regresión V02: Extractor industrial Anwo (tanto explícito como desde síntoma) NO cae a V01 ($60.000)
    const arnesExtractorInd = await validarFichaConKronos({
      tipo_solicitud: 'Mantención',
      equipo_tipo: 'Extractor industrial',
      equipo_marca: 'Anwo',
      subtipo_mantencion: 'Preventiva',
      sintoma_observacion: 'Mantención preventiva para extractor industrial marca Anwo',
    });
    expect(arnesExtractorInd.valido).toBe(true);
    expect(arnesExtractorInd.fichaCorregida.equipo_tipo).toBe('Extractor industrial');

    const cotExtractorExplicito = calcularCotizacionBorrador({
      tipo_solicitud: 'Mantención',
      equipo_tipo: 'Extractor industrial',
      subtipo_mantencion: 'Preventiva',
    });
    expect(cotExtractorExplicito.codigo_tarifario).toBe('V02');
    expect(cotExtractorExplicito.subtotal_neto).toBe(120000);
    expect(cotExtractorExplicito.total_clp).toBe(142800);

    const cotExtractorDesdeSintoma = calcularCotizacionBorrador({
      tipo_solicitud: 'Mantención',
      equipo_tipo: 'Extractor',
      sintoma_observacion: 'Necesito mantención preventiva para un extractor industrial marca Anwo',
      subtipo_mantencion: 'Preventiva',
    });
    expect(cotExtractorDesdeSintoma.codigo_tarifario).toBe('V02');
    expect(cotExtractorDesdeSintoma.subtotal_neto).toBe(120000);
    expect(cotExtractorDesdeSintoma.total_clp).toBe(142800);
  });
});

describe('Pilar 4 — Deduplicación wamid y soporte de mensajes no-texto en Webhook Meta', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    db.guardarCasoTriage.mockResolvedValue(501);
    extraerFichaTriage.mockResolvedValue({
      tipo_solicitud: 'Mantención',
      cliente_nombre: 'Carlos',
      sucursal_comuna: 'Providencia',
      sucursal_direccion: '',
      equipo_tipo: 'Split',
      equipo_marca: 'Daikin',
      cantidad_equipos: 1,
      sintoma_observacion: 'Consulta recibida',
      prioridad: 'Normal',
      disponibilidad_cliente: '',
      tiene_fotos: false,
      requiere_derivacion: false,
      opciones_botones: [],
      respuesta_cliente: 'Recibido perfectamente.',
    });
  });

  test('Ignora reintentos duplicados de Meta con mismo wamid y payload sin duplicar tickets', async () => {
    const body = payloadWebhook({
      from: TEL,
      id: 'wamid.retry.unico.1',
      type: 'text',
      text: { body: 'Mantención Split Daikin en Providencia' },
    });

    const r1 = await postWebhook(body);
    const r2 = await postWebhook(body);

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(extraerFichaTriage).toHaveBeenCalledTimes(1);
    expect(db.guardarCasoTriage).toHaveBeenCalledTimes(1);
    expect(enviarMensajeWhatsApp).toHaveBeenCalledTimes(1);
  });

  test('Procesa imagen (con y sin caption) forzando tiene_fotos=true y responde a audio/video/ubicación', async () => {
    await postWebhook(
      payloadWebhook({
        from: TEL,
        id: 'wamid.img.1',
        type: 'image',
        image: { id: 'media_123', caption: 'Foto de mi Split Daikin' },
      })
    );
    expect(extraerFichaTriage).toHaveBeenLastCalledWith(
      expect.stringContaining('Foto de mi Split Daikin'),
      TEL
    );
    expect(db.guardarCasoTriage.mock.calls.at(-1)[0].tiene_fotos).toBe(true);

    await postWebhook(
      payloadWebhook({
        from: TEL,
        id: 'wamid.img.2',
        type: 'image',
        image: { id: 'media_456' },
      })
    );
    expect(extraerFichaTriage).toHaveBeenLastCalledWith(
      expect.stringContaining('fotografía de su equipo'),
      TEL
    );
    expect(db.guardarCasoTriage.mock.calls.at(-1)[0].tiene_fotos).toBe(true);

    await postWebhook(
      payloadWebhook({
        from: TEL,
        id: 'wamid.loc.1',
        type: 'location',
        location: { latitude: -33.42, longitude: -70.61, name: 'Edificio Plaza', address: 'Av. Providencia 1900' },
      })
    );
    expect(extraerFichaTriage).toHaveBeenLastCalledWith(
      expect.stringContaining('Av. Providencia 1900'),
      TEL
    );

    const aiCallsAntes = extraerFichaTriage.mock.calls.length;
    await postWebhook(
      payloadWebhook({ from: TEL, id: 'wamid.audio.1', type: 'audio', audio: { id: 'aud_1' } })
    );
    expect(extraerFichaTriage).toHaveBeenCalledTimes(aiCallsAntes);
    expect(enviarMensajeWhatsApp).toHaveBeenLastCalledWith(
      TEL,
      expect.stringContaining('nota de voz')
    );

    const envioAntes = enviarMensajeWhatsApp.mock.calls.length;
    await postWebhook(
      payloadWebhook({ from: TEL, id: 'wamid.react.1', type: 'reaction', reaction: { emoji: '👍' } })
    );
    expect(enviarMensajeWhatsApp).toHaveBeenCalledTimes(envioAntes);
  });
});
