-- Comprobación de 20261205120000_cuentas_sin_contrasena.sql (solo lectura).

-- 1. La función existe y es SECURITY DEFINER.
select p.proname, p.prosecdef as security_definer
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'cuentas_sin_contrasena';

-- 2. Solo `service_role` puede ejecutarla (anon y authenticated: false).
select r as rol, has_function_privilege(r, 'public.cuentas_sin_contrasena(uuid[])', 'execute') as puede
from unnest(array['anon', 'authenticated', 'service_role']) as r;

-- 3. Cuántas cuentas confirmadas siguen sin contraseña (las que el panel
--    ahora deja reenviar). Debería coincidir con la función.
select
  count(*) filter (where email_confirmed_at is not null
                   and coalesce(encrypted_password, '') = '') as confirmadas_sin_contrasena,
  (select count(*) from public.cuentas_sin_contrasena(
     array(select id from auth.users where email_confirmed_at is not null))) as segun_la_funcion
from auth.users;
