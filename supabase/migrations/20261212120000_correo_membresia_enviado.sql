-- Correo de membresía activa (alta y renovación) enviado una sola vez.
--
-- `correo_membresia_enviado_at` se pone al RESERVAR el envío de la membresía
-- creada por un cobro de Mercado Pago. Si el correo no sale, la reserva se
-- libera (vuelve a null) para que un reintento del webhook lo mande.
--
-- Las membresías que YA existen quedan marcadas con la fecha de esta migración,
-- para que un reintento tardío de un pago antiguo no mande un correo de alta a
-- un socio que ya lo tenía. Se hace con el DEFAULT de la columna y no con un
-- UPDATE: un UPDATE dispararía los triggers de `membresias` (auditoría en la
-- bitácora y `updated_at`) en cada fila. Quitar el default después deja las filas
-- existentes como están y las nuevas con null.
--
-- Sin tocar ninguna otra columna ni trigger. Solo añade una columna nullable.
--
-- SE APLICA A MANO (Supabase → SQL Editor). Sin esta columna el código no envía
-- el correo nuevo (lo nota en el log y sigue).

alter table public.membresias
  add column if not exists correo_membresia_enviado_at timestamptz null default now();

alter table public.membresias
  alter column correo_membresia_enviado_at drop default;
