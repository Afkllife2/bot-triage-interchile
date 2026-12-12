-- Unificación de Visitas Técnicas (casos_triage) con Agenda Benjamín (public.reuniones)
-- Evita dobles reservas entre reuniones comerciales y visitas técnicas a terreno.

ALTER TABLE public.reuniones
  ADD COLUMN IF NOT EXISTS caso_id INTEGER NULL REFERENCES public.casos_triage(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_reuniones_caso_activo
  ON public.reuniones (caso_id)
  WHERE caso_id IS NOT NULL AND estado <> 'cancelada';

-- Sincroniza cualquier ticket previamente en estado 'agendado' hacia public.reuniones
INSERT INTO public.reuniones (
  cliente_id,
  caso_id,
  cliente_nombre,
  telefono,
  fecha_reunion,
  hora_reunion,
  modalidad,
  detalle_modalidad,
  motivo,
  origen,
  estado
)
SELECT
  ct.cliente_id,
  ct.id,
  COALESCE(NULLIF(cl.nombre_completo, ''), 'Cliente InterChile'),
  cl.telefono,
  (ct.fecha_visita AT TIME ZONE 'America/Santiago')::date,
  TO_CHAR(date_trunc('hour', ct.fecha_visita AT TIME ZONE 'America/Santiago'), 'HH24') || ':00',
  'Presencial',
  COALESCE(
    NULLIF(TRIM(BOTH FROM CONCAT_WS(', ', NULLIF(cl.direccion, ''), NULLIF(cl.comuna, ''))), ''),
    'Visita técnica en terreno (Ticket #' || ct.id || ')'
  ),
  TRIM(BOTH FROM ('🔧 Visita Ticket #' || ct.id || ': ' || COALESCE(ct.motivo_principal, 'Servicio HVAC') || ' · ' || COALESCE(ct.equipo_tipo, ''))),
  'dashboard',
  'confirmada'
FROM public.casos_triage ct
LEFT JOIN public.clientes cl ON ct.cliente_id = cl.id
WHERE ct.estado = 'agendado'
  AND ct.fecha_visita IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.reuniones r
    WHERE (r.caso_id = ct.id OR (
      r.fecha_reunion = (ct.fecha_visita AT TIME ZONE 'America/Santiago')::date
      AND r.hora_reunion = TO_CHAR(date_trunc('hour', ct.fecha_visita AT TIME ZONE 'America/Santiago'), 'HH24') || ':00'
    ))
    AND r.estado <> 'cancelada'
  )
ON CONFLICT DO NOTHING;
