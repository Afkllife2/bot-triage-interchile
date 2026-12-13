/**
 * test/db-contrato.test.js
 *
 * Pruebas unitarias de la capa de persistencia `src/db.js` (KRON2-152 + Sprint 3):
 * - Inmutabilidad de `created_at` y actualización de `updated_at` en `guardarCasoTriage`.
 * - Paginación por cursor estable `updated_at+id` en `getTicketsPaginados` (2 páginas sintéticas).
 * - Control de concurrencia optimista (`409 Conflict`) y obligatoriedad de `fecha_visita` en `actualizarEstadoTicket`.
 */

const mockQuery = jest.fn();
const mockRelease = jest.fn();

jest.mock('pg', () => ({
  Pool: jest.fn().mockImplementation(() => ({
    connect: jest.fn().mockResolvedValue({
      query: mockQuery,
      release: mockRelease,
    }),
  })),
}));

const db = require('../src/db');
const { siguienteDiaHabil, fechaHoyChile } = require('../src/agenda');

const DIA_HABIL_1 = siguienteDiaHabil(fechaHoyChile());
const DIA_HABIL_2 = siguienteDiaHabil(DIA_HABIL_1);

beforeEach(() => {
  jest.clearAllMocks();
});

describe('Capa de Datos `src/db.js` — Contrato KRON2-152 y Sprint 3', () => {
  test('guardarCasoTriage conserva created_at inmutable al actualizar un caso existente y actualiza updated_at', async () => {
    mockQuery
      .mockResolvedValueOnce({}) // ensureSchema (o BEGIN si ya corrió)
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 10 }] }) // SELECT cliente
      .mockResolvedValueOnce({}) // UPDATE cliente nombre
      .mockResolvedValueOnce({ rows: [{ id: 55 }] }) // SELECT caso activo en_proceso
      .mockResolvedValueOnce({ rows: [{ id: 55 }] }) // UPDATE casos_triage
      .mockResolvedValueOnce({}); // COMMIT

    const casoId = await db.guardarCasoTriage(
      {
        tipo_solicitud: 'Mantención',
        cliente_nombre: 'Pedro Rojas',
        equipo_tipo: 'Split',
        equipo_marca: 'Samsung',
        sintoma_observacion: 'Mantención anual',
        prioridad: 'Normal',
        catalogo_verificado: false,
      },
      '56955554444'
    );

    expect(casoId).toBe(55);
    const sqlQueries = mockQuery.mock.calls.map(c => String(c[0]));
    const updateQuery = sqlQueries.find(q => q.includes('UPDATE casos_triage'));
    expect(updateQuery).toBeDefined();
    expect(updateQuery).toContain('updated_at = CURRENT_TIMESTAMP');
    expect(updateQuery).not.toContain('created_at = CURRENT_TIMESTAMP');
    const updateClienteQuery = sqlQueries.find(q => q.includes('UPDATE clientes SET nombre_completo'));
    expect(updateClienteQuery).toContain('chr(65533)');
  });

  test('getTicketsPaginados recorre dos páginas de tickets sintéticos con cursor updated_at+id sin duplicados', async () => {
    const page1Rows = [
      {
        id: 3,
        created_at: '2026-11-09T10:00:00.000Z',
        updated_at: '2026-11-09T12:00:00.000Z',
        nombre_completo: 'Cliente 3',
        telefono: '56900000003',
        motivo_principal: 'Falla Técnica',
        prioridad_sugerida: 'Alta',
        requiere_humano: false,
        estado: 'en_proceso',
      },
      {
        id: 2,
        created_at: '2026-11-09T09:00:00.000Z',
        updated_at: '2026-11-09T11:00:00.000Z',
        cursor_updated_at: '2026-11-09T11:00:00.000789Z',
        nombre_completo: 'Cliente 2',
        telefono: '56900000002',
        motivo_principal: 'Mantención',
        prioridad_sugerida: 'Normal',
        requiere_humano: false,
        estado: 'en_proceso',
      },
      // Fila extra (limit + 1) que indica que hay página siguiente
      {
        id: 1,
        created_at: '2026-11-09T08:00:00.000Z',
        updated_at: '2026-11-09T10:00:00.000Z',
        nombre_completo: 'Cliente 1',
        telefono: '56900000001',
        motivo_principal: 'Instalación',
        prioridad_sugerida: 'Baja',
        requiere_humano: false,
        estado: 'resuelto',
      },
    ];

    mockQuery.mockResolvedValueOnce({ rows: page1Rows });
    const page1 = await db.getTicketsPaginados({ limit: 2 });

    expect(page1.data).toHaveLength(2);
    expect(page1.data.map(r => r.id)).toEqual([3, 2]);
    expect(page1.nextCursor).toBeTruthy();

    // Página 2 usando nextCursor
    mockQuery.mockResolvedValueOnce({ rows: [page1Rows[2]] });
    const page2 = await db.getTicketsPaginados({ limit: 2, cursor: page1.nextCursor });
    expect(mockQuery.mock.calls.at(-1)[1]).toEqual(['2026-11-09T11:00:00.000789Z', 2, 3]);

    expect(page2.data).toHaveLength(1);
    expect(page2.data[0].id).toBe(1);
    expect(page2.nextCursor).toBeNull();
  });

  test('actualizarEstadoTicket detecta conflicto 409 cuando expected_updated_at no coincide y exige fecha_visita al agendar', async () => {
    // 1. Sin fecha_visita al agendar -> 400 sin tocar BD
    const sinFecha = await db.actualizarEstadoTicket(10, { estado: 'agendado' });
    expect(sinFecha.status).toBe(400);
    expect(sinFecha.error).toBe('missing_fecha_visita');

    // 2. Con expected_updated_at desactualizado -> 409 Conflict
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({
        rows: [
          {
            id: 10,
            created_at: '2026-11-09T10:00:00.000Z',
            updated_at: '2026-11-09T16:30:00.000Z',
            nombre_completo: 'Empresa Sur',
            estado: 'en_proceso',
          },
        ],
      })
      .mockResolvedValueOnce({}); // ROLLBACK

    const conflicto = await db.actualizarEstadoTicket(10, {
      estado: 'agendado',
      fecha_visita: '2026-11-15T14:00:00.000Z',
      expected_updated_at: '2026-11-09T15:00:00.000Z',
    });

    expect(conflicto.status).toBe(409);
    expect(conflicto.error).toBe('conflict');
    expect(conflicto.current.updated_at).toBe('2026-11-09T16:30:00.000Z');
  });

  test('actualizarEstadoTicket valida ID/estado/fecha (400/404) y persiste transición agendado (200)', async () => {
    const badId = await db.actualizarEstadoTicket('abc', { estado: 'en_proceso' });
    expect(badId.status).toBe(400);
    expect(badId.error).toBe('invalid_id');

    const badState = await db.actualizarEstadoTicket(10, { estado: 'estado_falso' });
    expect(badState.status).toBe(400);
    expect(badState.error).toBe('invalid_state');

    const badDate = await db.actualizarEstadoTicket(10, { estado: 'agendado', fecha_visita: 'fecha-mala' });
    expect(badDate.status).toBe(400);
    expect(badDate.error).toBe('invalid_fecha_visita');

    // Ticket inexistente -> 404 + ROLLBACK
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [] }) // SELECT FOR UPDATE vacío
      .mockResolvedValueOnce({}); // ROLLBACK
    const notFound = await db.actualizarEstadoTicket(999, { estado: 'resuelto' });
    expect(notFound.status).toBe(404);
    expect(notFound.error).toBe('not_found');

    // Transición exitosa normalizando mayúsculas/espacios (' Agendado ') + sincronización automática en public.reuniones -> 200
    const updatedRow = {
      id: 10,
      cliente_id: 5,
      created_at: '2026-11-09T10:00:00.000Z',
      updated_at: '2026-11-16T14:00:00.000Z',
      nombre_completo: 'Empresa Sur',
      sucursal_comuna: 'Providencia',
      estado: 'agendado',
      fecha_visita: '2026-11-18T14:30:00.000Z',
    };
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({
        rows: [{
          ...updatedRow,
          estado: 'en_proceso',
          fecha_visita: null,
          updated_at: '2026-11-09T12:00:00.000Z',
        }],
      })
      .mockResolvedValueOnce({}) // ensureReunionesSchema (corre 1 vez)
      .mockResolvedValueOnce({ rows: [] }) // SELECT choque de horario visita/reunión (libre)
      .mockResolvedValueOnce({}) // UPDATE casos_triage
      .mockResolvedValueOnce({ rows: [] }) // UPDATE public.reuniones WHERE caso_id = 10 (no existía aún)
      .mockResolvedValueOnce({}) // INSERT INTO public.reuniones (caso_id = 10)
      .mockResolvedValueOnce({ rows: [updatedRow] }) // SELECT actualizado
      .mockResolvedValueOnce({}); // COMMIT

    const okRes = await db.actualizarEstadoTicket(10, {
      estado: ' Agendado ',
      fecha_visita: '2026-11-18T14:30:00.000Z',
      expected_updated_at: '2026-11-09T12:00:00.000Z',
    });

    expect(okRes.status).toBe(200);
    expect(okRes.ok).toBe(true);
    expect(okRes.data.estado).toBe('agendado');
    expect(okRes.data.fecha_visita).toBe('2026-11-18T14:30:00.000Z');
    const insertReunionSql = mockQuery.mock.calls.map(c => String(c[0])).find(q => q.includes('INSERT INTO public.reuniones'));
    expect(insertReunionSql).toContain('caso_id');

    // Choque de visita técnica con otro ticket agendado o reunión de Benjamín en el mismo bloque -> 409
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({
        rows: [{
          id: 11,
          created_at: '2026-11-09T10:00:00.000Z',
          updated_at: '2026-11-09T12:00:00.000Z',
          estado: 'en_proceso',
        }],
      })
      .mockResolvedValueOnce({ rows: [{ id: 10, origen: 'reunion' }] })
      .mockResolvedValueOnce({}); // ROLLBACK

    const choqueVisita = await db.actualizarEstadoTicket(11, {
      estado: 'agendado',
      fecha_visita: '2026-11-18T14:45:00.000Z',
      expected_updated_at: '2026-11-09T12:00:00.000Z',
    });
    expect(choqueVisita.status).toBe(409);
    expect(choqueVisita.error).toBe('horario_visita_ocupado');
    expect(choqueVisita.message).toContain('#R-10');
  });

  test('[INT-HU-23] crearReservaReunion valida entrada (400), bloquea topón FOR UPDATE/23505 (409) y crea reserva (201)', async () => {
    const missNombre = await db.crearReservaReunion({ fecha_reunion: DIA_HABIL_1, hora_reunion: '10:00' });
    expect(missNombre.status).toBe(400);

    const badFecha = await db.crearReservaReunion({
      cliente_nombre: 'Clinica',
      fecha_reunion: '2026-02-30',
      hora_reunion: '10:00',
    });
    expect(badFecha.status).toBe(400);

    const badHora = await db.crearReservaReunion({
      cliente_nombre: 'Clinica',
      fecha_reunion: DIA_HABIL_1,
      hora_reunion: '22:00',
    });
    expect(badHora.status).toBe(400);

    const badMod = await db.crearReservaReunion({
      cliente_nombre: 'Clinica',
      fecha_reunion: DIA_HABIL_1,
      hora_reunion: '10:00',
      modalidad: 'Telepatia',
    });
    expect(badMod.status).toBe(400);

    const badPresencialSinLugar = await db.crearReservaReunion({
      cliente_nombre: 'Clinica Terreno',
      fecha_reunion: DIA_HABIL_1,
      hora_reunion: '10:00',
      modalidad: 'Presencial',
      origen: 'dashboard',
    });
    expect(badPresencialSinLugar.status).toBe(400);
    expect(badPresencialSinLugar.codigo).toBe('LUGAR_PRESENCIAL_REQUERIDO');

    // 1era llamada ejecuta BEGIN + SELECT cliente + FOR UPDATE (ocupado -> 409; ensureReunionesSchema ya corrió)
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 8 }] }) // SELECT cliente existente
      .mockResolvedValueOnce({ rows: [{ hora_reunion: '10:00' }] }) // SELECT FOR UPDATE ocupado
      .mockResolvedValueOnce({}); // ROLLBACK

    const topon = await db.crearReservaReunion({
      cliente_nombre: 'Clinica Test',
      telefono: '56912345678',
      fecha_reunion: DIA_HABIL_1,
      hora_reunion: '10',
      modalidad: 'Presencial',
      origen: 'whatsapp',
    });
    expect(topon.status).toBe(409);
    expect(topon.codigo).toBe('HORARIO_OCUPADO');
    expect(topon.sugerencias).toEqual(['09:00', '11:00', '12:00']);

    // Colisión concurrente SQLSTATE 23505
    const err23505 = new Error('duplicate key value violates unique constraint');
    err23505.code = '23505';
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [] }) // SELECT cliente no existe
      .mockResolvedValueOnce({ rows: [{ id: 15 }] }) // INSERT cliente
      .mockResolvedValueOnce({ rows: [] }) // FOR UPDATE vacío en race
      .mockRejectedValueOnce(err23505) // INSERT public.reuniones choca 23505
      .mockResolvedValueOnce({}); // ROLLBACK

    const race409 = await db.crearReservaReunion({
      cliente_nombre: 'Clinica Race',
      telefono: '56999887766',
      fecha_reunion: DIA_HABIL_1,
      hora_reunion: '11:00',
      modalidad: 'Online',
    });
    expect(race409.status).toBe(409);
    expect(race409.codigo).toBe('HORARIO_OCUPADO');

    // Creación exitosa (201)
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ hora_reunion: '10:00' }] }) // sin teléfono, directo a FOR UPDATE
      .mockResolvedValueOnce({
        rows: [{
          id: 42,
          cliente_id: null,
          cliente_nombre: 'Hotel Regal',
          telefono: null,
          fecha_reunion: DIA_HABIL_2,
          hora_reunion: '15:00',
          modalidad: 'Online',
          motivo: 'Cotización VRF',
          origen: 'dashboard',
          estado: 'ingresada',
          created_at: '2026-11-23T01:00:00.000Z',
          updated_at: '2026-11-23T01:00:00.000Z',
        }],
      })
      .mockResolvedValueOnce({}); // COMMIT

    const okCrear = await db.crearReservaReunion({
      cliente_nombre: 'Hotel Regal',
      fecha_reunion: DIA_HABIL_2,
      hora_reunion: '15:00',
      modalidad: 'zoom',
      motivo: 'Cotización VRF',
    });
    expect(okCrear.status).toBe(201);
    expect(okCrear.data).toMatchObject({
      id: 42,
      fecha_reunion: DIA_HABIL_2,
      hora_reunion: '15:00',
      modalidad: 'Online',
      origen: 'dashboard',
      estado: 'ingresada',
    });
  });

  test('[INT-HU-23] listarReuniones y actualizarEstadoReunion validan entrada, disponibilidad y transiciones', async () => {
    const badList = await db.listarReuniones({ fecha: 'no-fecha' });
    expect(badList.status).toBe(400);

    mockQuery
      .mockResolvedValueOnce({
        rows: [{
          id: 1,
          cliente_id: 2,
          cliente_nombre: 'Clinica Sur',
          telefono: '56911112222',
          fecha_reunion: new Date(`${DIA_HABIL_1}T00:00:00.000Z`),
          hora_reunion: '10:00',
          modalidad: 'Presencial',
          motivo: 'Evaluación Chiller',
          origen: 'whatsapp',
          estado: 'confirmada',
        }],
      })
      .mockResolvedValueOnce({ rows: [{ hora_reunion: '10:00' }] });

    const listado = await db.listarReuniones({ fecha: DIA_HABIL_1, todos: true });
    expect(listado.status).toBe(200);
    expect(listado.data).toHaveLength(1);
    expect(listado.disponibilidad.ocupados).toEqual(['10:00']);
    expect(listado.disponibilidad.disponibles).not.toContain('10:00');

    expect((await db.actualizarEstadoReunion('abc', { estado: 'cancelada' })).status).toBe(400);
    expect((await db.actualizarEstadoReunion(1, { estado: 'inventado' })).status).toBe(400);

    mockQuery.mockResolvedValueOnce({ rows: [] });
    expect((await db.actualizarEstadoReunion(999, { estado: 'cancelada' })).status).toBe(404);

    mockQuery.mockResolvedValueOnce({
      rows: [{
        id: 1,
        fecha_reunion: DIA_HABIL_1,
        hora_reunion: '10:00',
        modalidad: 'Presencial',
        origen: 'whatsapp',
        estado: 'confirmada',
      }],
    });
    const updConf = await db.actualizarEstadoReunion(1, { estado: 'Confirmada' });
    expect(updConf.status).toBe(200);
    expect(updConf.data.estado).toBe('confirmada');

    mockQuery.mockResolvedValueOnce({
      rows: [{
        id: 1,
        fecha_reunion: DIA_HABIL_1,
        hora_reunion: '10:00',
        modalidad: 'Presencial',
        origen: 'whatsapp',
        estado: 'cancelada',
      }],
    });
    const upd = await db.actualizarEstadoReunion(1, { estado: 'Cancelada' });
    expect(upd.status).toBe(200);
    expect(upd.data.estado).toBe('cancelada');

    expect(await db.cerrarCasosEnProcesoPorTelefono('')).toBe(0);
    mockQuery.mockResolvedValueOnce({ rowCount: 1 });
    expect(await db.cerrarCasosEnProcesoPorTelefono('56964361272')).toBe(1);
  });

  test('Persistencia conversacional y dedupe en Postgres crean tablas con RLS y operan en UPSERT/DELETE', async () => {
    mockQuery
      .mockResolvedValueOnce({}) // ensureBotStateSchema (corre 1 vez)
      .mockResolvedValueOnce({
        rows: [{
          mensajes: [{ role: 'human', content: 'Hola, Split Daikin' }],
          derivado: false,
          ultima_actividad: '2026-11-29T20:00:00.000Z',
        }],
      });

    const recuperado = await db.obtenerEstadoConversacion('56912340000');
    expect(recuperado).toEqual({
      mensajes: [{ role: 'human', content: 'Hola, Split Daikin' }],
      derivado: false,
      ultima_actividad: new Date('2026-11-29T20:00:00.000Z').getTime(),
    });
    const ddlQuery = String(mockQuery.mock.calls[0][0]);
    expect(ddlQuery).toContain('public.conversaciones_bot');
    expect(ddlQuery).toContain('public.webhook_mensajes_procesados');
    expect(ddlQuery).toContain('ENABLE ROW LEVEL SECURITY');

    mockQuery.mockResolvedValueOnce({});
    const saved = await db.guardarEstadoConversacion('56912340000', {
      mensajes: [{ role: 'human', content: 'Hola' }, { role: 'ai', content: 'Buenas' }],
      derivado: true,
    });
    expect(saved).toBe(true);
    expect(String(mockQuery.mock.calls.at(-1)[0])).toContain('ON CONFLICT (telefono) DO UPDATE');

    mockQuery.mockResolvedValueOnce({});
    expect(await db.limpiarEstadoConversacion('56912340000')).toBe(true);

    // Dedupe de webhook: 1a entrega rowCount=1 -> true, reintento rowCount=0 -> false
    mockQuery.mockResolvedValueOnce({ rowCount: 1 });
    expect(await db.registrarMensajeWebhookSiNuevo('wamid.1:abcd', { wamid: 'wamid.1', telefono: '56912340000' })).toBe(true);
    mockQuery.mockResolvedValueOnce({ rowCount: 0 });
    expect(await db.registrarMensajeWebhookSiNuevo('wamid.1:abcd', { wamid: 'wamid.1', telefono: '56912340000' })).toBe(false);
  });

  test('normalizarTelefonoStorage unifica números chilenos (+569 / 9 dígitos / dobles espacios) e internacionales E.164', () => {
    expect(db.normalizarTelefonoStorage(null)).toBeNull();
    expect(db.normalizarTelefonoStorage('  ')).toBeNull();
    expect(db.normalizarTelefonoStorage('569  64361272')).toBe('56964361272');
    expect(db.normalizarTelefonoStorage('+56 9 6436 1272')).toBe('56964361272');
    expect(db.normalizarTelefonoStorage('9 6436 1272')).toBe('56964361272');
    expect(db.normalizarTelefonoStorage('09 6436 1272')).toBe('56964361272');
    expect(db.normalizarTelefonoStorage('64361272')).toBe('56964361272');
    expect(db.normalizarTelefonoStorage('+54 9 11 2345 6789')).toBe('5491123456789');
  });

  test('Sincronización bidireccional Agenda Benjamín <-> Tickets (completar o cancelar visita vinculada)', async () => {
    // Al completar visita vinculada a caso_id=6, actualiza el ticket #6 a resuelto
    mockQuery
      .mockResolvedValueOnce({
        rows: [{
          id: 9,
          caso_id: 6,
          fecha_reunion: DIA_HABIL_1,
          hora_reunion: '14:00',
          modalidad: 'Presencial',
          origen: 'dashboard',
          estado: 'completada',
        }],
      })
      .mockResolvedValueOnce({}); // UPDATE public.casos_triage SET estado = 'resuelto'
    const resComp = await db.actualizarEstadoReunion(9, { estado: 'completada' });
    expect(resComp.status).toBe(200);
    expect(resComp.data.caso_id).toBe(6);
    expect(String(mockQuery.mock.calls.at(-1)[0])).toContain("SET estado = 'resuelto'");

    // Al cancelar visita vinculada a caso_id=6, libera el ticket devolviéndolo a en_proceso sin fecha_visita
    mockQuery
      .mockResolvedValueOnce({
        rows: [{
          id: 9,
          caso_id: 6,
          fecha_reunion: DIA_HABIL_1,
          hora_reunion: '14:00',
          modalidad: 'Presencial',
          origen: 'dashboard',
          estado: 'cancelada',
        }],
      })
      .mockResolvedValueOnce({}); // UPDATE public.casos_triage SET estado = 'en_proceso', fecha_visita = NULL
    const resCanc = await db.actualizarEstadoReunion(9, { estado: 'cancelada' });
    expect(resCanc.status).toBe(200);
    expect(String(mockQuery.mock.calls.at(-1)[0])).toContain('fecha_visita = NULL');

    // Al agendar desde Dashboard con validar_horario_benjamin=true, rechaza madrugada fuera de bloque
    const resMadrugada = await db.actualizarEstadoTicket(6, {
      estado: 'agendado',
      fecha_visita: `${DIA_HABIL_1}T07:00:00.000Z`, // 04:00 AM Chile en UTC-3
      validar_horario_benjamin: true,
      expected_updated_at: '2026-12-12T10:00:00.000Z',
    });
    expect(resMadrugada.status).toBe(400);
  });

  test('Reprogramación Drag & Drop en actualizarEstadoReunion: transacción atómica, sync Ticket 16:00 CLT->UTC, bloqueo 409 y 400 estado no movible', async () => {
    // Caso 1: mover visita vinculada a caso_id=1 desde 2026-12-24 15:00 hacia 2026-12-23 16:00
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({
        rows: [{
          id: 6,
          caso_id: 1,
          cliente_nombre: 'Carlos González',
          telefono: '56964361272',
          fecha_reunion: '2026-12-24',
          hora_reunion: '15:00',
          modalidad: 'Presencial',
          origen: 'dashboard',
          estado: 'confirmada',
        }],
      }) // SELECT ... FOR UPDATE
      .mockResolvedValueOnce({ rows: [] }) // SELECT ocupados FOR UPDATE
      .mockResolvedValueOnce({
        rows: [{
          id: 6,
          caso_id: 1,
          cliente_nombre: 'Carlos González',
          telefono: '56964361272',
          fecha_reunion: '2026-12-23',
          hora_reunion: '16:00',
          modalidad: 'Presencial',
          origen: 'dashboard',
          estado: 'reagendada',
        }],
      }) // UPDATE public.reuniones ... RETURNING
      .mockResolvedValueOnce({}) // UPDATE public.casos_triage SET fecha_visita = $1::timestamptz
      .mockResolvedValueOnce({}); // COMMIT

    const resMove = await db.actualizarEstadoReunion(6, {
      fecha_reunion: '2026-12-23',
      hora_reunion: '16:00',
    });
    expect(resMove.ok).toBe(true);
    expect(resMove.status).toBe(200);
    expect(resMove.data.estado).toBe('reagendada');
    expect(resMove.data.fecha_reunion).toBe('2026-12-23');
    expect(resMove.data.hora_reunion).toBe('16:00');
    const ticketSyncCall = mockQuery.mock.calls.find(c => String(c[0]).includes('UPDATE public.casos_triage'));
    expect(ticketSyncCall).toBeTruthy();
    expect(ticketSyncCall[1]).toEqual(['2026-12-23T19:00:00.000Z', 1]);

    // Caso 2: destino ya ocupado por otra cita activa -> ROLLBACK y 409 con sugerencias
    mockQuery.mockClear();
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({
        rows: [{
          id: 6,
          caso_id: null,
          fecha_reunion: '2026-12-23',
          hora_reunion: '16:00',
          estado: 'reagendada',
        }],
      }) // SELECT ... FOR UPDATE
      .mockResolvedValueOnce({ rows: [{ hora_reunion: '10:00' }] }) // ocupadas
      .mockResolvedValueOnce({}); // ROLLBACK

    const resColision = await db.actualizarEstadoReunion(6, {
      fecha_reunion: '2026-12-22',
      hora_reunion: '10:00',
    });
    expect(resColision.ok).toBe(false);
    expect(resColision.status).toBe(409);
    expect(resColision.codigo).toBe('HORARIO_OCUPADO');
    expect(Array.isArray(resColision.sugerencias)).toBe(true);
    expect(resColision.sugerencias).not.toContain('10:00');

    // Caso 3: cita cancelada o completada no se puede mover -> 400 estado_no_movible
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({
        rows: [{ id: 1, fecha_reunion: '2026-12-22', hora_reunion: '11:00', estado: 'completada' }],
      })
      .mockResolvedValueOnce({}); // ROLLBACK

    const resNoMovible = await db.actualizarEstadoReunion(1, {
      fecha_reunion: '2026-12-23',
      hora_reunion: '11:00',
    });
    expect(resNoMovible.ok).toBe(false);
    expect(resNoMovible.status).toBe(400);
    expect(resNoMovible.error).toBe('estado_no_movible');

    // Caso 4: permite reprogramar a fin de semana (sábado) para emergencias -> 200 y rechaza colación (13:00) -> 400
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({
        rows: [{ id: 6, caso_id: null, fecha_reunion: '2026-12-23', hora_reunion: '16:00', estado: 'confirmada' }],
      })
      .mockResolvedValueOnce({ rows: [] }) // ocupadas vacío
      .mockResolvedValueOnce({
        rows: [{
          id: 6, cliente_id: null, caso_id: null, cliente_nombre: 'Cliente Sabado', telefono: '56911111111',
          fecha_reunion: '2026-12-26', hora_reunion: '10:00', duracion_bloques: 1,
          modalidad: 'Presencial', detalle_modalidad: 'Mall', motivo: 'Emergencia',
          origen: 'dashboard', estado: 'reagendada',
          created_at: '2026-12-20T12:00:00.000Z', updated_at: '2026-12-20T12:00:00.000Z',
        }],
      })
      .mockResolvedValueOnce({}); // COMMIT

    const resSabado = await db.actualizarEstadoReunion(6, {
      fecha_reunion: '2026-12-26',
      hora_reunion: '10:00',
    });
    expect(resSabado.ok).toBe(true);
    expect(resSabado.status).toBe(200);
    expect(resSabado.data.fecha_reunion).toBe('2026-12-26');

    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({
        rows: [{ id: 6, fecha_reunion: '2026-12-23', hora_reunion: '16:00', estado: 'confirmada' }],
      })
      .mockResolvedValueOnce({}); // ROLLBACK

    const resColacion = await db.actualizarEstadoReunion(6, {
      fecha_reunion: '2026-12-26',
      hora_reunion: '13:00',
    });
    expect(resColacion.ok).toBe(false);
    expect(resColacion.status).toBe(400);
  });

  test('Reservas y reprogramación multi-hora (duracion_bloques 2h/3h): colisión por rango (409), colación (400) y cambio de duración', async () => {
    // Intento de 2h a las 12:00 rechaza antes de consultar BD por cruce con colación
    const resColacion = await db.crearReservaReunion({
      cliente_nombre: 'Edificio Norte',
      fecha_reunion: '2026-12-23',
      hora_reunion: '12:00',
      duracion_bloques: 2,
      modalidad: 'Online',
    });
    expect(resColacion.ok).toBe(false);
    expect(resColacion.status).toBe(400);
    expect(resColacion.codigo).toBe('DURACION_EXCEDE_JORNADA');

    // Reserva de 2h a las 09:00 choca con una existente a las 10:00 -> 409 HORARIO_OCUPADO
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ hora_reunion: '10:00', duracion_bloques: 1 }] }) // ocupadas
      .mockResolvedValueOnce({}); // ROLLBACK
    const resChoqueMulti = await db.crearReservaReunion({
      cliente_nombre: 'Edificio Norte',
      fecha_reunion: '2026-12-23',
      hora_reunion: '09:00',
      duracion_bloques: 2,
      modalidad: 'Online',
    });
    expect(resChoqueMulti.ok).toBe(false);
    expect(resChoqueMulti.status).toBe(409);
    expect(resChoqueMulti.codigo).toBe('HORARIO_OCUPADO');

    // Reserva exitosa de 2h (15:00–17:00)
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ hora_reunion: '10:00', duracion_bloques: 1 }] }) // ocupadas
      .mockResolvedValueOnce({
        rows: [{
          id: 55,
          cliente_id: null,
          caso_id: null,
          cliente_nombre: 'Edificio Norte',
          telefono: null,
          fecha_reunion: '2026-12-23',
          hora_reunion: '15:00',
          duracion_bloques: 2,
          modalidad: 'Online',
          detalle_modalidad: 'Google Meet (enlace se envía al confirmar)',
          motivo: 'Inspección VRF',
          origen: 'dashboard',
          estado: 'ingresada',
        }],
      })
      .mockResolvedValueOnce({}); // COMMIT
    const resOk2h = await db.crearReservaReunion({
      cliente_nombre: 'Edificio Norte',
      fecha_reunion: '2026-12-23',
      hora_reunion: '15:00',
      duracion_bloques: 2,
      modalidad: 'Online',
      motivo: 'Inspección VRF',
    });
    expect(resOk2h.ok).toBe(true);
    expect(resOk2h.status).toBe(201);
    expect(resOk2h.data.duracion_bloques).toBe(2);

    // Ampliar cita #55 de 2h -> 3h cuando no hay topón (mantiene hora_reunion y estado)
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({
        rows: [{
          id: 55,
          caso_id: null,
          fecha_reunion: '2026-12-23',
          hora_reunion: '15:00',
          duracion_bloques: 2,
          estado: 'confirmada',
        }],
      })
      .mockResolvedValueOnce({ rows: [] }) // otros del día libres
      .mockResolvedValueOnce({
        rows: [{
          id: 55,
          caso_id: null,
          fecha_reunion: '2026-12-23',
          hora_reunion: '15:00',
          duracion_bloques: 3,
          modalidad: 'Online',
          origen: 'dashboard',
          estado: 'confirmada',
        }],
      })
      .mockResolvedValueOnce({}); // COMMIT
    const resAmpliar = await db.actualizarEstadoReunion(55, { duracion_bloques: 3 });
    expect(resAmpliar.ok).toBe(true);
    expect(resAmpliar.status).toBe(200);
    expect(resAmpliar.data.duracion_bloques).toBe(3);
    expect(resAmpliar.data.estado).toBe('confirmada');

    // Drag & Drop de cita de 2h hacia horario donde la 2da hora choca con otra cita de 1h -> 409
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({
        rows: [{
          id: 55,
          caso_id: null,
          fecha_reunion: '2026-12-23',
          hora_reunion: '15:00',
          duracion_bloques: 2,
          estado: 'confirmada',
        }],
      })
      .mockResolvedValueOnce({ rows: [{ hora_reunion: '10:00', duracion_bloques: 1 }] })
      .mockResolvedValueOnce({}); // ROLLBACK
    const resMoveChoque = await db.actualizarEstadoReunion(55, {
      fecha_reunion: '2026-12-24',
      hora_reunion: '09:00',
    });
    expect(resMoveChoque.ok).toBe(false);
    expect(resMoveChoque.status).toBe(409);
    expect(resMoveChoque.codigo).toBe('HORARIO_OCUPADO');
  });

  test('crearTicketManual crea folio nuevo sin fusionar casos, normaliza E.164 y cotiza D01 x 2 equipos', async () => {
    expect((await db.crearTicketManual({ telefono: '56964361272' })).status).toBe(400);
    expect((await db.crearTicketManual({ cliente_nombre: 'Hotel Sur', telefono: 'abc' })).status).toBe(400);

    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [] }) // SELECT clientes vacío
      .mockResolvedValueOnce({ rows: [{ id: 21 }] }) // INSERT clientes
      .mockResolvedValueOnce({ rows: [{ id: 90 }] }) // INSERT casos_triage
      .mockResolvedValueOnce({
        rows: [{
          id: 90,
          cliente_id: 21,
          created_at: '2026-12-12T16:30:00.000Z',
          updated_at: '2026-12-12T16:30:00.000Z',
          nombre_completo: 'Hotel Apoquindo',
          telefono: '56964361272',
          sucursal_comuna: 'Las Condes',
          motivo_principal: 'Mantención',
          equipo_tipo: 'Split muro',
          equipo_marca: 'Daikin',
          cantidad_equipos: 2,
          cotizacion_neto: 120000,
          cotizacion_iva: 22800,
          cotizacion_total: 142800,
          prioridad_sugerida: 'Alta',
          requiere_humano: false,
          estado: 'en_proceso',
        }],
      }) // SELECT BASE_SELECT_TICKETS
      .mockResolvedValueOnce({}); // COMMIT

    const creado = await db.crearTicketManual({
      cliente_nombre: 'Hotel Apoquindo',
      telefono: '+56 9 6436 1272',
      sucursal_comuna: 'Las Condes',
      tipo_solicitud: 'Mantención',
      equipo_tipo: 'Split muro',
      equipo_marca: 'Daikin',
      cantidad_equipos: 2,
      prioridad: 'alta',
    });
    expect(creado.ok).toBe(true);
    expect(creado.status).toBe(201);
    expect(creado.data.id).toBe(90);
    expect(creado.data.telefono).toBe('56964361272');
    expect(creado.data.cotizacion_total).toBe(142800);
    const insSql = mockQuery.mock.calls.map(c => String(c[0])).find(q => q.includes('INSERT INTO casos_triage'));
    expect(insSql).toBeTruthy();
    expect(insSql).toContain('cliente_nombre');
    expect(insSql).toContain('sucursal_comuna');
    expect(insSql).toContain('sucursal_direccion');
    const insCall = mockQuery.mock.calls.find(c => String(c[0]).includes('INSERT INTO casos_triage'));
    expect(insCall[1]).toEqual(expect.arrayContaining(['Hotel Apoquindo', 'Las Condes']));
    const selActivoSql = mockQuery.mock.calls.map(c => String(c[0])).find(q => q.includes('INTERVAL \'60 minutes\''));
    expect(selActivoSql).toBeUndefined();
  });

  test('crearReservaReunion vincula caso_id de WhatsApp y promueve casos_triage a agendado con duracion_bloques', async () => {
    mockQuery.mockReset();
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 12 }] }) // SELECT cliente
      .mockResolvedValueOnce({ rows: [] }) // SELECT ocupadas FOR UPDATE
      .mockResolvedValueOnce({ rows: [] }) // SELECT caso_id existente FOR UPDATE
      .mockResolvedValueOnce({
        rows: [{
          id: 88,
          cliente_id: 12,
          caso_id: 11,
          cliente_nombre: 'Rodrigo Castañeda',
          telefono: '56964361272',
          fecha_reunion: DIA_HABIL_2,
          hora_reunion: '11:00',
          duracion_bloques: 2,
          modalidad: 'Presencial',
          detalle_modalidad: 'Los Salesianos 345, Villa Alemana',
          motivo: 'Instalación de sistema de ventilación',
          origen: 'whatsapp',
          estado: 'ingresada',
          created_at: '2026-12-12T19:41:00.000Z',
          updated_at: '2026-12-12T19:41:00.000Z',
        }],
      }) // INSERT reuniones
      .mockResolvedValueOnce({ rowCount: 1 }) // UPDATE casos_triage -> agendado
      .mockResolvedValueOnce({}); // COMMIT

    const res = await db.crearReservaReunion({
      caso_id: 11,
      cliente_nombre: 'Rodrigo Castañeda',
      telefono: '56964361272',
      fecha_reunion: DIA_HABIL_2,
      hora_reunion: '11:00',
      duracion_bloques: 2,
      modalidad: 'Presencial',
      detalle_modalidad: 'Los Salesianos 345, Villa Alemana',
      motivo: 'Instalación de sistema de ventilación',
      origen: 'whatsapp',
    });

    expect(res.ok).toBe(true);
    expect(res.status).toBe(201);
    expect(res.data.caso_id).toBe(11);
    expect(res.data.duracion_bloques).toBe(2);
    const updTicketSql = mockQuery.mock.calls.map(c => String(c[0])).find(q => q.includes('UPDATE public.casos_triage'));
    expect(updTicketSql).toBeTruthy();
    expect(updTicketSql).toContain("estado = 'agendado'");
  });

  test('eliminarReunion valida ID (400), bloquea citas activas (400 ESTADO_NO_ELIMINABLE), maneja 404 y borra canceladas/completadas (200)', async () => {
    const badId = await db.eliminarReunion('abc');
    expect(badId.status).toBe(400);

    mockQuery.mockReset();
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [] }) // SELECT FOR UPDATE vacío
      .mockResolvedValueOnce({}); // ROLLBACK
    const notFound = await db.eliminarReunion(999);
    expect(notFound.status).toBe(404);

    mockQuery.mockReset();
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 5, caso_id: null, cliente_nombre: 'Activa', estado: 'confirmada' }] })
      .mockResolvedValueOnce({}); // ROLLBACK
    const activaBlock = await db.eliminarReunion(5);
    expect(activaBlock.status).toBe(400);
    expect(activaBlock.codigo).toBe('ESTADO_NO_ELIMINABLE');

    mockQuery.mockReset();
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 1, caso_id: null, cliente_nombre: 'Camila Rojas', estado: 'completada' }] })
      .mockResolvedValueOnce({ rowCount: 1 }) // DELETE
      .mockResolvedValueOnce({}); // COMMIT
    const okDel = await db.eliminarReunion(1);
    expect(okDel.ok).toBe(true);
    expect(okDel.status).toBe(200);
    expect(okDel.data).toEqual({ deleted: true, id: 1 });
  });

  test('actualizarEstadoTicket permite asignar tecnico_asignado (Temuco/Santiago) sin alterar estado ni reuniones', async () => {
    expect(db.TECNICOS_INTERCHILE.map(t => t.nombre)).toEqual([
      'Diego Osorio',
      'Esteban Pérez',
      'Miguel Quesada',
      'Carlos Cayunao',
    ]);

    mockQuery.mockReset();
    mockQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({
        rows: [{
          id: 77,
          created_at: '2026-12-13T18:00:00.000Z',
          updated_at: '2026-12-13T18:00:00.000Z',
          nombre_completo: 'Mall Portal Temuco',
          telefono: '56911112222',
          sucursal_comuna: 'Temuco',
          motivo_principal: 'Falla Técnica',
          prioridad_sugerida: 'Alta',
          requiere_humano: true,
          estado: 'derivado',
        }],
      }) // SELECT FOR UPDATE
      .mockResolvedValueOnce({ rowCount: 1 }) // UPDATE tecnico_asignado
      .mockResolvedValueOnce({
        rows: [{
          id: 77,
          created_at: '2026-12-13T18:00:00.000Z',
          updated_at: '2026-12-13T18:05:00.000Z',
          nombre_completo: 'Mall Portal Temuco',
          telefono: '56911112222',
          sucursal_comuna: 'Temuco',
          motivo_principal: 'Falla Técnica',
          prioridad_sugerida: 'Alta',
          requiere_humano: true,
          estado: 'derivado',
          tecnico_asignado: 'Miguel Quesada',
        }],
      }) // SELECT BASE_SELECT_TICKETS
      .mockResolvedValueOnce({}); // COMMIT

    const res = await db.actualizarEstadoTicket(77, {
      tecnico_asignado: 'Miguel Quesada',
      expected_updated_at: '2026-12-13T18:00:00.000Z',
    });

    expect(res.ok).toBe(true);
    expect(res.status).toBe(200);
    expect(res.data.tecnico_asignado).toBe('Miguel Quesada');
    expect(res.data.estado).toBe('derivado');
    const updSql = mockQuery.mock.calls.map(c => String(c[0])).find(q => q.includes('SET tecnico_asignado'));
    expect(updSql).toBeTruthy();
  });
});
