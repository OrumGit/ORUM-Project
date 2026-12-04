-- ============================================================================
-- ¿PUEDE UN EMPLEADO LEER DATOS DE MIEMBROS DIRECTAMENTE?  ·  04/12/2026
-- ----------------------------------------------------------------------------
-- Encargo: «la información de los miembros es exclusiva del administrador».
-- El panel ya no le enseña nada al empleado (lo lee todo con la clave de
-- servicio y cada página exige `super_admin`). Pero su SESIÓN sigue siendo
-- una sesión de Supabase: si alguna política deja leer `miembros`,
-- `membresias`, `perfiles`… a `es_administracion()` (que incluye al
-- empleado) o a cualquier `authenticated`, podría consultarlas por fuera del
-- panel.
--
-- SOLO LECTURA. Pégala en Supabase → SQL Editor y manda el resultado.
-- Lo que interesa son las filas cuyo `quien` sea `authenticated`/`public` y
-- cuya condición mencione `es_administracion`, `empleado` o sea `true`.
-- ============================================================================

select
  schemaname                     as esquema,
  tablename                      as tabla,
  policyname                     as politica,
  cmd                            as operacion,
  array_to_string(roles, ', ')   as quien,
  coalesce(qual, '')             as condicion_leer,
  coalesce(with_check, '')       as condicion_escribir
from pg_policies
where (schemaname = 'public'
       and tablename in ('miembros', 'membresias', 'perfiles', 'empleados',
                         'ventas', 'bitacora_actividad', 'numeros_registro',
                         'ciudades', 'planes_membresia'))
   or (schemaname = 'storage' and policyname ilike '%avatar%')
order by esquema, tabla, operacion, politica;

-- Y qué privilegios tiene `authenticated` sobre esas tablas (sin política, un
-- privilegio no basta para leer si la tabla tiene RLS activado).
select
  c.relname                        as tabla,
  c.relrowsecurity                 as rls_activado,
  has_table_privilege('authenticated', c.oid, 'select') as authenticated_puede_select
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('miembros', 'membresias', 'perfiles', 'empleados',
                    'ventas', 'bitacora_actividad', 'numeros_registro')
order by c.relname;
