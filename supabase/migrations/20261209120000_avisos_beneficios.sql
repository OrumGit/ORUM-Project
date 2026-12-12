-- ORUM · Avisos de beneficios para los socios (notificaciones del teléfono)
--
-- 09/12/2026. Encargo del propietario: «que les llegue una notificación cada
-- día con los beneficios disponibles», preguntando antes al socio, hasta 5
-- al día y a horas al azar entre las 8:00 a. m. y las 9:00 p. m. (más en la
-- tarde y la noche). El plan entero: docs/plan-notificaciones-diarias.md.
--
-- Tres tablas, y NADIE las lee ni las escribe con la sesión del navegador:
-- solo el servidor, con la clave de servicio (`service_role`), desde las
-- acciones del portal de miembros y la tarea programada de Vercel. Por eso
-- llevan RLS sin ninguna política para `anon` ni `authenticated`.
--
--   · avisos_preferencias   una fila por socio: si los quiere, cuántos al día
--                           y cuántas veces dijo «Ahora no».
--   · avisos_suscripciones  una fila por TELÉFONO: la dirección a la que se le
--                           puede escribir (la entrega el navegador al aceptar).
--   · avisos_envios         cada aviso del día de cada socio: su hora sorteada,
--                           qué se le anunció y si lo tocó.
--
-- Se aplica A MANO, una vez, en el SQL Editor de Supabase. Es idempotente.
-- Mientras no se aplique, el portal no enseña nada de avisos y la tarea no
-- hace nada (además, todo está apagado hasta que `AVISOS_MODO` diga otra cosa).
-- Comprobación: supabase/verificacion/avisos_beneficios_verificacion.sql

-- ---------------------------------------------------------------- preferencias

create table if not exists public.avisos_preferencias (
  miembro_id bigint primary key references public.miembros(id) on delete cascade,
  -- Los quiere (dijo «Sí, avísame» o los encendió en «Avisos»).
  activos boolean not null default false,
  -- 'normal' = hasta 5 al día; 'pocos' = hasta 2.
  cantidad text not null default 'normal' check (cantidad in ('normal', 'pocos')),
  -- Veces que dijo «Ahora no» en la tarjeta del Inicio (a las 2, no se vuelve a preguntar).
  rechazos smallint not null default 0 check (rechazos >= 0),
  ultimo_rechazo_at timestamptz,
  -- Los apagó él mismo: la tarjeta ya no vuelve a preguntar.
  apagados_at timestamptz,
  -- Desde cuándo cuenta el freno automático (al activarlos o reanudarlos).
  reanudados_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- suscripciones

create table if not exists public.avisos_suscripciones (
  id bigint generated always as identity primary key,
  miembro_id bigint not null references public.miembros(id) on delete cascade,
  -- La guarda una cookie del teléfono: así «Cerrar sesión» borra SU suscripción.
  clave uuid not null default gen_random_uuid() unique,
  -- La dirección del servicio de avisos (Apple, Google, Mozilla) y sus llaves.
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  -- 'ios' · 'android' · 'otro', para las cifras del piloto.
  plataforma text,
  fallos smallint not null default 0,
  ultimo_envio_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists avisos_suscripciones_miembro_idx
  on public.avisos_suscripciones (miembro_id);

-- ---------------------------------------------------------------- envíos

create table if not exists public.avisos_envios (
  id bigint generated always as identity primary key,
  miembro_id bigint not null references public.miembros(id) on delete cascade,
  -- El día civil de Colombia al que pertenece.
  fecha date not null,
  -- Su puesto en el día (0 a 4). Nulo en los avisos de prueba.
  orden smallint,
  tramo text not null check (tramo in ('manana', 'tarde', 'noche')),
  tipo text not null check (tipo in ('comida', 'servicio', 'cualquiera')),
  programado_para timestamptz not null,
  -- programado → enviando → enviado | sin_candidato | sin_destino | fallido | seco | vencido | omitido
  -- y 'prueba' para el aviso que el socio se manda a sí mismo.
  estado text not null default 'programado' check (estado in (
    'programado', 'enviando', 'enviado', 'sin_candidato', 'sin_destino',
    'fallido', 'seco', 'vencido', 'omitido', 'prueba'
  )),
  procesado_at timestamptz,
  comercio_id bigint references public.comercios(id) on delete set null,
  promocion_id bigint references public.promociones(id) on delete set null,
  titulo text,
  cuerpo text,
  -- Va dentro del aviso: al tocarlo, el teléfono la devuelve y se anota
  -- `tocado_at` sin enseñar ningún id.
  clave uuid not null default gen_random_uuid() unique,
  tocado_at timestamptz,
  created_at timestamptz not null default now(),
  -- Dos corridas de la tarea a la vez no pueden sortear dos veces el mismo día.
  constraint avisos_envios_dia_key unique (miembro_id, fecha, orden)
);

-- La tarea busca los pendientes cuya hora ya llegó.
create index if not exists avisos_envios_pendientes_idx
  on public.avisos_envios (programado_para)
  where estado = 'programado';

-- El historial de cada socio (no repetir, freno automático).
create index if not exists avisos_envios_miembro_idx
  on public.avisos_envios (miembro_id, fecha desc);

-- ---------------------------------------------------------------- permisos

alter table public.avisos_preferencias enable row level security;
alter table public.avisos_suscripciones enable row level security;
alter table public.avisos_envios enable row level security;

revoke all on table public.avisos_preferencias from anon, authenticated;
revoke all on table public.avisos_suscripciones from anon, authenticated;
revoke all on table public.avisos_envios from anon, authenticated;

grant all on table public.avisos_preferencias to service_role;
grant all on table public.avisos_suscripciones to service_role;
grant all on table public.avisos_envios to service_role;
