-- ORUM · Avisos de beneficios: 2 al día por defecto
--
-- 16/12/2026. Encargo del propietario: «por defecto sean 2 notificaciones,
-- para que no sean tantos envíos; ya si la persona quiere, en configuración».
--
-- `avisos_preferencias.cantidad` guarda (src/lib/avisos/tramos.ts):
--
--   normal = 2  (el valor por defecto de la columna; antes eran 10)
--   diez   = 10 <- nuevo
--   ocho   = 8
--   cinco  = 5
--   pocos  = 3
--
-- No cambia ninguna fila: quien tenía `normal` pasa a 2 (es el defecto, y
-- hasta hoy nadie podía distinguir «eligió 10» de «no eligió»). Hasta
-- aplicarla, el defecto de 2 ya funciona; solo ELEGIR 10 dice que todavía no
-- se puede.
--
-- Se aplica A MANO, una vez, en el SQL Editor de Supabase. Es idempotente.
-- Requiere antes 20261214120000_avisos_cantidad.sql (o la incluye: esta regla
-- ya lleva sus valores).

alter table public.avisos_preferencias
  drop constraint if exists avisos_preferencias_cantidad_check;

alter table public.avisos_preferencias
  add constraint avisos_preferencias_cantidad_check
  check (cantidad in ('normal', 'diez', 'ocho', 'cinco', 'pocos'));

-- Comprobación: tiene que salir la regla con los cinco valores.
select conname as regla, pg_get_constraintdef(oid) as valores
from pg_constraint
where conrelid = 'public.avisos_preferencias'::regclass
  and conname = 'avisos_preferencias_cantidad_check';
