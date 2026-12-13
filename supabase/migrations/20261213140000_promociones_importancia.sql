-- ORUM · La IMPORTANCIA de los beneficios de un comercio (13/12/2026)
--
-- Encargo: que el administrador elija cuál es el beneficio principal de cada
-- comercio, cuál el secundario y los demás. El principal es el que se enseña
-- en las tarjetas, en los filtros y primero en la ficha; si un día solo vale
-- otro, ese día se enseña ese.
--
-- 1 = principal, 2 = secundario… NULL = sin ordenar (va detrás, por orden de
-- creación). No hay índice único a propósito: al reordenar se escriben varias
-- filas y habría choques a mitad de camino; un empate lo decide el id.
--
-- Aditiva: las promociones de hoy quedan en NULL. No interviene en la venta.
-- Se aplica a mano en el SQL Editor de Supabase; el código aguanta sin ella.

alter table public.promociones
  add column if not exists importancia smallint
  constraint promociones_importancia_positiva
  check (importancia is null or importancia > 0);

comment on column public.promociones.importancia is
  'Puesto del beneficio dentro de su comercio: 1 = principal, 2 = secundario… NULL = sin ordenar. Solo decide cuál se enseña; no interviene en la venta.';

notify pgrst, 'reload schema';

-- Comprobación: tiene que salir una fila, «importancia | smallint | YES».
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public' and table_name = 'promociones' and column_name = 'importancia';
