/**
 * test/memoria-persistente.test.js
 *
 * Pruebas unitarias de persistencia de memoria conversacional (`src/brain.js` + `src/db.js`)
 * ante reinicios o redeploys de Render.
 */
process.env.ENABLE_DB_MEMORY_IN_TEST = 'true';

const mockInvoke = jest.fn();

jest.mock('@langchain/google-genai', () => ({
  ChatGoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    withStructuredOutput: jest.fn().mockReturnValue({
      invoke: mockInvoke,
    }),
  })),
}));

jest.mock('../src/db', () => ({
  obtenerEstadoConversacion: jest.fn().mockResolvedValue(null),
  guardarEstadoConversacion: jest.fn().mockResolvedValue(true),
  limpiarEstadoConversacion: jest.fn().mockResolvedValue(true),
}));

const db = require('../src/db');
const { extraerFichaTriage, limpiarHistorial, estaClienteDerivado } = require('../src/brain');

const respuestaBaseIA = (txt = 'Entendido') => ({
  tipo_solicitud: 'Mantención',
  cliente_nombre: 'Carlos González',
  sucursal_comuna: 'Providencia',
  sucursal_direccion: '',
  equipo_tipo: 'Split',
  equipo_marca: 'Daikin',
  cantidad_equipos: 1,
  sintoma_observacion: 'Mantención preventiva',
  prioridad: 'Normal',
  disponibilidad_cliente: '',
  tiene_fotos: false,
  requiere_derivacion: false,
  opciones_botones: [],
  respuesta_cliente: txt,
});

describe('Memoria conversacional persistente ante reinicios (brain.js + db.js)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.ENABLE_DB_MEMORY_IN_TEST = 'true';
    db.obtenerEstadoConversacion.mockResolvedValue(null);
    db.guardarEstadoConversacion.mockResolvedValue(true);
    db.limpiarEstadoConversacion.mockResolvedValue(true);
    mockInvoke.mockResolvedValue(respuestaBaseIA('Perfecto Carlos, registrado.'));
  });

  afterAll(() => {
    delete process.env.ENABLE_DB_MEMORY_IN_TEST;
  });

  test('Hidrata historial desde Postgres si el teléfono no está en RAM (simula reinicio de Render)', async () => {
    const tel = '56970001111';
    db.obtenerEstadoConversacion.mockResolvedValueOnce({
      mensajes: [
        { role: 'human', content: 'Hola, soy Carlos y tengo un Split Daikin en Providencia' },
        { role: 'ai', content: 'Hola Carlos, ¿es para mantención o falla técnica?' },
      ],
      derivado: false,
      ultima_actividad: Date.now() - 120000,
    });

    await extraerFichaTriage('Para mantención de 2 equipos', tel);

    expect(db.obtenerEstadoConversacion).toHaveBeenCalledWith(tel);
    const mensajesEnviadosLLM = mockInvoke.mock.calls[0][0];
    // System + 2 hidratados + 1 actual = 4 mensajes
    expect(mensajesEnviadosLLM).toHaveLength(4);
    expect(mensajesEnviadosLLM[1].content).toContain('Split Daikin en Providencia');
    expect(mensajesEnviadosLLM[2].content).toContain('mantención o falla técnica');
    expect(mensajesEnviadosLLM[3].content).toBe('Para mantención de 2 equipos');

    expect(db.guardarEstadoConversacion).toHaveBeenCalledWith(
      tel,
      expect.objectContaining({
        derivado: false,
        mensajes: expect.arrayContaining([
          { role: 'human', content: 'Para mantención de 2 equipos' },
          { role: 'ai', content: 'Perfecto Carlos, registrado.' },
        ]),
      })
    );
  });

  test('Respeta silencio post-derivación hidratado desde Postgres sin volver a llamar a Gemini', async () => {
    const tel = '56970002222';
    db.obtenerEstadoConversacion.mockResolvedValueOnce({
      mensajes: [],
      derivado: true,
      ultima_actividad: Date.now() - 60000,
    });

    expect(await estaClienteDerivado(tel)).toBe(true);
    const res = await extraerFichaTriage('¿Hola, me responden?', tel);

    expect(mockInvoke).not.toHaveBeenCalled();
    expect(res._noPersistir).toBe(true);
    expect(res.respuesta_cliente).toContain('Benjamin@interchileclima.cl');

    await limpiarHistorial(tel);
    expect(db.limpiarEstadoConversacion).toHaveBeenCalledWith(tel);
  });

  test('Comando /reset limpia RAM y borra estado persistido en Postgres', async () => {
    const tel = '56970003333';
    const resReset = await extraerFichaTriage('/reset', tel);

    expect(resReset._noPersistir).toBe(true);
    expect(resReset._reiniciarSesionDb).toBe(true);
    expect(db.limpiarEstadoConversacion).toHaveBeenCalledWith(tel);
    expect(mockInvoke).not.toHaveBeenCalled();
  });
});
