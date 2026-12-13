-- ORUM · Enseñar el PRECIO FINAL en vez del descuento (13/12/2026)
--
-- Encargo: en las promociones de «Monto fijo», que el administrador elija qué
-- ve el socio: cuánto se descuenta («$9.100 de descuento», como hasta hoy) o
-- lo que paga («$22.900 precio de socio»).
--
-- `precio_socio` NULL = se enseña el descuento. Con un número, se enseña ese
-- precio. SOLO cambia lo que se lee: `valor` sigue siendo el descuento, y es
-- lo único que usan la caja y `fn_validar_venta`, que no se toca.
--
-- Aditiva: las promociones de hoy quedan en NULL y se ven igual. Los permisos
-- y las políticas de `promociones` son de tabla: la columna los hereda.
-- Se aplica a mano en el SQL Editor de Supabase; el código aguanta sin ella.

alter table public.promociones
  add column if not exists precio_socio numeric
  constraint promociones_precio_socio_positivo
  check (precio_socio is null or (precio_socio > 0 and valor is not null));

comment on column public.promociones.precio_socio is
  'Monto fijo: el precio final que se le enseña al socio en vez del descuento. NULL = se enseña el descuento (valor). No interviene en la venta.';

notify pgrst, 'reload schema';

-- Comprobación: tiene que salir una fila, «precio_socio | numeric | YES».
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public' and table_name = 'promociones' and column_name = 'precio_socio';
