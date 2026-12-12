-- ORUM · Solicitudes de comercio aliado (copia temporal)
--
-- El formulario «Quiero ser aliado» (/aliados) hasta hoy solo enviaba un correo:
-- si el buzón fallaba o se perdía, no quedaba rastro. Esta tabla guarda una
-- copia de cada solicitud ANTES de enviar el correo, para no depender de él.
--
-- Es TEMPORAL y guarda datos personales (nombre, teléfono, correo). La función
-- `purgar_solicitudes_aliado` borra lo que tenga más de 30 días, y `pg_cron` la
-- ejecuta cada día a las 03:00 de Bogotá (08:00 UTC): así ninguna solicitud
-- sobrevive más de 30 días más el margen de un día.
--
-- Idempotente: se puede volver a ejecutar sin romper nada.
--
-- Quién escribe: SOLO service_role (la server action). anon y authenticated no
-- tienen privilegio alguno ni política, así que aunque algo se escriba mal desde
-- el navegador, la base lo rechaza.

-- ---------------------------------------------------------------------------
-- 1. Tabla
-- ---------------------------------------------------------------------------

create table if not exists public.solicitudes_aliado (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  -- Cuándo salió el correo a ORUM. Null = guardada pero el correo no salió
  -- (la persona verá el error y puede reintentar).
  correo_enviado_at timestamptz,
  nombre_comercio text not null check (char_length(nombre_comercio) between 2 and 80),
  nombre_contacto text not null check (char_length(nombre_contacto) between 2 and 60),
  cargo text check (char_length(cargo) <= 60),
  telefono text not null check (char_length(telefono) between 10 and 20),
  correo text not null check (char_length(correo) between 5 and 254),
  ciudad text not null check (char_length(ciudad) between 1 and 40),
  direccion text check (char_length(direccion) <= 120),
  categoria text not null check (char_length(categoria) between 1 and 60),
  descripcion text not null check (char_length(descripcion) between 1 and 280),
  enlace text check (char_length(enlace) <= 200)
);

comment on table public.solicitudes_aliado is
  'Copia temporal de las solicitudes de comercio aliado del formulario público. Datos personales: se purga con purgar_solicitudes_aliado. Solo escribe service_role.';

-- La purga busca por fecha de alta.
create index if not exists solicitudes_aliado_created_at_idx
  on public.solicitudes_aliado (created_at);

-- ---------------------------------------------------------------------------
-- 2. Privilegios y RLS
-- ---------------------------------------------------------------------------
-- Supabase concede por defecto todo a `anon` y `authenticated` en las tablas
-- nuevas. Se quita todo. Sin políticas, RLS deja fuera a cualquiera que no sea
-- service_role (que se salta RLS).

revoke all on table public.solicitudes_aliado from anon, authenticated;

-- Sin `force`: el dueño de la tabla (postgres, el que ejecuta la purga por cron)
-- tiene que poder borrar. Con RLS activado y sin políticas, anon y authenticated
-- ya quedan fuera, y service_role se salta RLS.
alter table public.solicitudes_aliado enable row level security;

-- ---------------------------------------------------------------------------
-- 3. Purga
-- ---------------------------------------------------------------------------
-- Borra las solicitudes con más de `p_dias` días y devuelve cuántas borró.
-- Solo service_role puede ejecutarla (y pg_cron, que corre como dueño).

create or replace function public.purgar_solicitudes_aliado(p_dias integer default 30)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_borradas integer;
begin
  if p_dias is null or p_dias < 1 then
    raise exception 'p_dias debe ser al menos 1';
  end if;

  delete from public.solicitudes_aliado
  where created_at < now() - make_interval(days => p_dias);

  get diagnostics v_borradas = row_count;
  return v_borradas;
end;
$$;

revoke execute on function public.purgar_solicitudes_aliado(integer) from public, anon, authenticated;
grant execute on function public.purgar_solicitudes_aliado(integer) to service_role;

-- ---------------------------------------------------------------------------
-- 4. Programación con pg_cron
-- ---------------------------------------------------------------------------
-- Cada día a las 08:00 UTC (03:00 en Bogotá). Si pg_cron no está instalado, el
-- bloque no hace nada y la migración termina bien: la tabla se usa igual y la
-- purga queda pendiente. Re-ejecutable: quita la tarea anterior si existe.

create extension if not exists pg_cron with schema pg_catalog;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'purgar_solicitudes_aliado';
    perform cron.schedule(
      'purgar_solicitudes_aliado',
      '0 8 * * *',
      'select public.purgar_solicitudes_aliado(30)'
    );
  end if;
end
$$;
