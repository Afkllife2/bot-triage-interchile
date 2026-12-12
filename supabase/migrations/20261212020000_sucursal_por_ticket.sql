-- ============================================================================
-- Migración: Guardar sucursal y contacto específicos por cada ticket en casos_triage
-- Permite que un mismo teléfono reporte distintas direcciones/comunas o contactos.
-- Fecha: 2026-12-12
-- ============================================================================

ALTER TABLE public.casos_triage
  ADD COLUMN IF NOT EXISTS cliente_nombre TEXT NULL,
  ADD COLUMN IF NOT EXISTS sucursal_comuna TEXT NULL,
  ADD COLUMN IF NOT EXISTS sucursal_direccion TEXT NULL;
