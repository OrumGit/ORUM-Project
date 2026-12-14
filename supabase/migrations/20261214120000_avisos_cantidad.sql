-- ORUM · Avisos de beneficios: el socio elige 10, 8, 5 o 3 al día
--
-- 14/12/2026. Encargo del propietario: «añade la opción de 10 por defecto,
-- porque siento que son muy pocos; sería 10, 8, 5, 3».
--
-- `avisos_preferencias.cantidad` guarda (src/lib/avisos/tramos.ts):
--
--   normal = 10 (el valor por defecto; antes eran 5)
--   ocho   = 8      <- nuevo
--   cinco  = 5      <- nuevo
--   pocos  = 3 (antes eran 2)
--
-- No cambia ninguna fila: quien tenía `normal` pasa a 10 y quien tenía `pocos`,
-- a 3. Hasta aplicarla, elegir 8 o 5 no se puede guardar (lo dice la app); 10
-- y 3 funcionan igual.
--
-- Se aplica A MANO, una vez, en el SQL Editor de Supabase. Es idempotente.

alter table public.avisos_preferencias
  drop constraint if exists avisos_preferencias_cantidad_check;

alter table public.avisos_preferencias
  add constraint avisos_preferencias_cantidad_check
  check (cantidad in ('normal', 'ocho', 'cinco', 'pocos'));

-- Comprobación: tiene que salir la regla con los cuatro valores.
select conname as regla, pg_get_constraintdef(oid) as valores
from pg_constraint
where conrelid = 'public.avisos_preferencias'::regclass
  and conname = 'avisos_preferencias_cantidad_check';
