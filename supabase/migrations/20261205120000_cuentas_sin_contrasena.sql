-- ORUM · ¿Qué cuentas están confirmadas pero SIN contraseña?
--
-- 04/12/2026. Activar una cuenta son dos pasos: al pulsar «Activar cuenta» se
-- canjea el enlace (y Supabase da el correo por confirmado) y DESPUÉS se
-- guarda la contraseña. Si la persona se va entre los dos, la cuenta queda
-- confirmada y sin contraseña: el enlace ya se gastó y el panel la veía
-- «activada», así que no ofrecía «Reenviar correo de activación». Hubo casos
-- y se arreglaron a mano.
--
-- La API de administración de Auth no dice si una cuenta tiene contraseña;
-- `auth.users.encrypted_password` sí. Esta función devuelve, de los ids que se
-- le pasan, los que no la tienen. Solo eso: ni el hash ni nada más.
--
-- Solo la llama el panel con la clave de servicio (`service_role`); `anon` y
-- `authenticated` no pueden ejecutarla.
--
-- Se aplica A MANO, una vez, en el SQL Editor de Supabase. Es idempotente.
-- Mientras no se aplique, el panel se comporta como antes (solo ofrece el
-- reenvío a las cuentas sin confirmar).

create or replace function public.cuentas_sin_contrasena(ids uuid[])
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id
  from auth.users u
  where u.id = any(ids)
    and coalesce(u.encrypted_password, '') = ''
$$;

revoke all on function public.cuentas_sin_contrasena(uuid[]) from public, anon, authenticated;
grant execute on function public.cuentas_sin_contrasena(uuid[]) to service_role;
