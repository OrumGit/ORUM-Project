-- ORUM · La bandeja de avisos del socio (la campana)
--
-- 10/12/2026. Encargo del propietario: «que en la campana aparezcan las
-- notificaciones que no he visto, y poder limpiarlas». Los avisos ya se
-- guardan en `avisos_envios` (uno por fila, con su título y su texto); la
-- bandeja los enseña. Faltan dos horas por aviso:
--
--   · visto_at   el socio abrió la campana con el aviso en ella (o tocó la
--                notificación del teléfono). Deja de contar como «sin ver».
--   · oculto_at  el socio lo limpió de la bandeja. No se borra la fila: el
--                freno automático y el «no repetir» la siguen necesitando.
--
-- Se aplica A MANO, una vez, en el SQL Editor de Supabase. Es idempotente.
-- Mientras no se aplique, la campana enseña los avisos y cuenta como «sin
-- ver» los que no se tocaron, pero «Limpiar» no se puede guardar y lo dice.
-- Comprobación: supabase/verificacion/avisos_beneficios_verificacion.sql (6)

alter table public.avisos_envios add column if not exists visto_at timestamptz;
alter table public.avisos_envios add column if not exists oculto_at timestamptz;

-- La bandeja de cada socio: sus avisos recientes que siguen a la vista.
create index if not exists avisos_envios_bandeja_idx
  on public.avisos_envios (miembro_id, programado_para desc)
  where oculto_at is null;
