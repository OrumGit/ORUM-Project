-- Correo de membresía activa (alta y renovación) enviado una sola vez.
--
-- `correo_membresia_enviado_at` se pone al RESERVAR el envío de la membresía
-- creada por un cobro de Mercado Pago. Si el correo no sale, la reserva se
-- libera (vuelve a null) para que un reintento del webhook lo mande.
--
-- Las membresías que ya existen se marcan ahora: un reintento tardío de un
-- pago antiguo no debe mandar un correo de «alta» a un socio que ya lo tenía.
--
-- SE APLICA A MANO (Supabase → SQL Editor). Sin esta columna el código no envía
-- el correo nuevo (lo nota en el log y sigue).

alter table public.membresias
  add column if not exists correo_membresia_enviado_at timestamptz null;

update public.membresias
   set correo_membresia_enviado_at = now()
 where correo_membresia_enviado_at is null;
