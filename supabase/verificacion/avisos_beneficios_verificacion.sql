-- Comprobación de 20261209120000_avisos_beneficios.sql (solo lectura).

-- 1. Las tres tablas existen y tienen RLS encendido.
select c.relname as tabla, c.relrowsecurity as rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('avisos_preferencias', 'avisos_suscripciones', 'avisos_envios')
order by 1;

-- 2. Ni `anon` ni `authenticated` pueden leerlas ni escribirlas (todo false).
select t as tabla, r as rol,
       has_table_privilege(r, 'public.' || t, 'select') as leer,
       has_table_privilege(r, 'public.' || t, 'insert') as escribir
from unnest(array['avisos_preferencias', 'avisos_suscripciones', 'avisos_envios']) as t,
     unnest(array['anon', 'authenticated']) as r
order by 1, 2;

-- 3. Ninguna política: solo el servidor (`service_role`) las toca. Debe salir vacía.
select tablename, policyname
from pg_policies
where schemaname = 'public'
  and tablename in ('avisos_preferencias', 'avisos_suscripciones', 'avisos_envios');

-- 4. Una vez encendidos: cuántos socios los tienen activos y en cuántos teléfonos.
select
  (select count(*) from public.avisos_preferencias where activos) as socios_con_avisos,
  (select count(*) from public.avisos_suscripciones) as telefonos,
  (select count(*) from public.avisos_suscripciones where plataforma = 'ios') as iphone;

-- 5. Los avisos de hoy (hora de Colombia), por estado.
select estado, count(*) as avisos, count(tocado_at) as tocados
from public.avisos_envios
where fecha = (now() at time zone 'America/Bogota')::date
group by estado
order by estado;

-- 6. La bandeja (20261210120000_avisos_bandeja.sql): tienen que salir las dos
--    columnas, `visto_at` y `oculto_at`.
select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'avisos_envios'
  and column_name in ('visto_at', 'oculto_at')
order by 1;
