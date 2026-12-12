-- ============================================================================
-- Migración: Duración en bloques horarios (1h - 5h) para Agenda Benjamín
-- Fecha: 2026-12-12
-- ============================================================================

ALTER TABLE public.reuniones
  ADD COLUMN IF NOT EXISTS duracion_bloques INTEGER NOT NULL DEFAULT 1;

ALTER TABLE public.reuniones
  DROP CONSTRAINT IF EXISTS reuniones_duracion_bloques_check;

ALTER TABLE public.reuniones
  ADD CONSTRAINT reuniones_duracion_bloques_check
  CHECK (duracion_bloques BETWEEN 1 AND 5);
