-- ORUM · Los datos de los miembros, solo para el super administrador (RLS)
--
-- Encargo del administrador (04/12/2026): «los empleados únicamente pueden
-- registrar clientes, ver cuántas y cuáles membresías han vendido y
-- venderlas; renovar únicamente poniendo el número, para evitar que conozcan
-- información de los miembros; esa es exclusiva del administrador».
--
-- El panel ya lo cumple (commit 0c42c2b): sus pantallas y acciones sobre
-- miembros piden `super_admin`, y lee con la clave de servicio, que salta RLS.
-- Pero la BASE seguía abierta: estas políticas usaban `es_admin()` o
-- `es_administracion()`, que incluyen al `empleado`, así que con la sesión de
-- un empleado se podía leer —y en tres tablas también ESCRIBIR— por PostgREST,
-- sin pasar por el panel. Comprobado con
-- `supabase/verificacion/permisos_empleado_verificacion.sql` el 04/12/2026.
--
-- Qué cambia: donde decía `es_admin()` / `es_administracion()`, dice
-- `es_super_admin()`. Las condiciones de «lo mío» (el socio ve su miembro, su
-- membresía, su perfil; el empleado ve su propia fila de `empleados` y de
-- `perfiles`) se conservan tal cual.
--
-- Qué NO se rompe:
--   · El panel: lee y escribe con la clave de servicio (salta RLS).
--   · El socio, el comercio y el inicio de sesión: leen solo SUS filas, con
--     las condiciones propias que se conservan.
--   · `ventas_insert_comercio_propio`, `ventas_comercio_select` y
--     `ventas_member_select` no se tocan.
--   · Novedades, imágenes de comercios, publicidad y videos tampoco: no son
--     datos de personas.
--
-- Se aplica A MANO, una vez, en el SQL Editor de Supabase. Es idempotente:
-- volver a ejecutarla deja lo mismo.

begin;

-- ---------------------------------------------------------------------------
-- 1. miembros
-- ---------------------------------------------------------------------------
drop policy if exists "miembros_admin_write" on public.miembros;
create policy "miembros_admin_write"
on public.miembros for all to authenticated
using (public.es_super_admin())
with check (public.es_super_admin());

drop policy if exists "miembros_self_select" on public.miembros;
create policy "miembros_self_select"
on public.miembros for select to authenticated
using ((perfil_id = (select auth.uid())) or public.es_super_admin());

-- ---------------------------------------------------------------------------
-- 2. membresias
-- ---------------------------------------------------------------------------
drop policy if exists "membresias_admin_write" on public.membresias;
create policy "membresias_admin_write"
on public.membresias for all to authenticated
using (public.es_super_admin())
with check (public.es_super_admin());

drop policy if exists "membresias_self_select" on public.membresias;
create policy "membresias_self_select"
on public.membresias for select to authenticated
using (
  public.es_super_admin()
  or exists (
    select 1 from public.miembros mi
    where mi.id = membresias.miembro_id
      and mi.perfil_id = (select auth.uid())
  )
);

-- ---------------------------------------------------------------------------
-- 3. ventas (las compras de los socios en los comercios)
-- ---------------------------------------------------------------------------
drop policy if exists "ventas_admin_write" on public.ventas;
create policy "ventas_admin_write"
on public.ventas for all to authenticated
using (public.es_super_admin())
with check (public.es_super_admin());

drop policy if exists "ventas_admin_select" on public.ventas;
create policy "ventas_admin_select"
on public.ventas for select to authenticated
using (public.es_super_admin());

-- ---------------------------------------------------------------------------
-- 4. perfiles y empleados: cada uno ve el suyo; el resto, solo super_admin
-- ---------------------------------------------------------------------------
drop policy if exists "perfiles_self_select" on public.perfiles;
create policy "perfiles_self_select"
on public.perfiles for select to authenticated
using ((id = (select auth.uid())) or public.es_super_admin());

drop policy if exists "empleados_self_select" on public.empleados;
create policy "empleados_self_select"
on public.empleados for select to authenticated
using ((perfil_id = (select auth.uid())) or public.es_super_admin());

-- ---------------------------------------------------------------------------
-- 5. Lo demás que dice algo de un socio
-- ---------------------------------------------------------------------------
-- Sus comercios favoritos.
drop policy if exists "favoritos_propios_lectura" on public.favoritos;
create policy "favoritos_propios_lectura"
on public.favoritos for select to authenticated
using (public.es_mi_miembro(miembro_id) or public.es_super_admin());

-- Dónde compra: la misma función de 20260914090000, con la misma firma y el
-- mismo cuerpo; solo cambia quién, además del propio socio, puede pedirla.
create or replace function public.comercios_mas_usados(
  p_miembro_id bigint,
  p_limite     integer default 8
)
returns table (comercio_id bigint, usos bigint, ultimo_uso timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select s.comercio_id,
         count(*)            as usos,
         max(v.fecha_hora)   as ultimo_uso
  from public.ventas v
  join public.sucursales s on s.id = v.sucursal_id
  join public.comercios  c on c.id = s.comercio_id
  where v.miembro_id = p_miembro_id
    -- Solo el socio dueño del historial, o el super administrador.
    and (public.es_mi_miembro(p_miembro_id) or public.es_super_admin())
    and c.activo
    and c.deleted_at is null
  group by s.comercio_id
  order by usos desc, ultimo_uso desc
  limit greatest(1, least(coalesce(p_limite, 8), 50));
$$;

-- Las reseñas en crudo (con el miembro que las escribió). Los socios y los
-- comercios no leen la tabla: usan sus funciones, que no cambian. Solo si la
-- tabla existe (20261020150000_resenas.sql se aplica a mano).
do $$
begin
  if to_regclass('public.resenas') is not null then
    execute 'drop policy if exists "resenas_admin_lectura" on public.resenas';
    execute 'create policy "resenas_admin_lectura" on public.resenas for select '
         || 'to authenticated using ((select public.es_super_admin()))';
  end if;
end
$$;

-- Las fotos de los socios (bucket `avatares`): cada uno la suya; las demás,
-- solo el super administrador.
drop policy if exists "avatares_escritura_propia" on storage.objects;
create policy "avatares_escritura_propia"
on storage.objects for all to authenticated
using (
  bucket_id = 'avatares'
  and (
    ((storage.foldername(name))[1] = 'perfiles'
     and (storage.foldername(name))[2] = auth.uid()::text)
    or ((storage.foldername(name))[1] = 'miembros'
        and (storage.foldername(name))[2] in (
          select m.id::text from public.miembros m
          where m.perfil_id = auth.uid() and m.deleted_at is null
        ))
    or public.es_super_admin()
  )
)
with check (
  bucket_id = 'avatares'
  and (
    ((storage.foldername(name))[1] = 'perfiles'
     and (storage.foldername(name))[2] = auth.uid()::text)
    or ((storage.foldername(name))[1] = 'miembros'
        and (storage.foldername(name))[2] in (
          select m.id::text from public.miembros m
          where m.perfil_id = auth.uid() and m.deleted_at is null
        ))
    or public.es_super_admin()
  )
);

commit;
