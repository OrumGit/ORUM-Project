import { requireRol } from '@/lib/auth/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { finDiaBogota, horaBogota, hoyISO, inicioDiaBogota, saludoPorHora, sumarDiasISO } from '@/lib/shared/fecha'
import { quienDelEquipo, resumirEventoBitacora } from '@/lib/bitacora/bitacora'
import { leerEnPaginas } from '@/lib/shared/leer-en-paginas'
import { rangoDePagina } from '@/lib/shared/paginacion'
import {
  aVentaHoy,
  leerPaginaVentasHoy,
  POR_PAGINA_VENTAS_HOY,
  resumirVentasHoy,
  type FilaVentaHoy,
} from '@/lib/metricas/ventas-hoy'
import { obtenerAlertaResenas } from '@/lib/resenas/datos-panel'
import { cargarVentasMembresias } from '@/lib/metricas/ventas-membresias-datos'
import { resumirVentasMembresias, ventasDelDia } from '@/lib/metricas/ventas-membresias'
import { InicioEmpleado, type VentasEmpleadoPanel } from './_components/inicio-empleado'
import {
  DIAS_POR_VENCER,
  InicioPanel,
  type ActividadPanel,
  type VencimientoPanel,
  type VentasHoyPanel,
} from './_components/inicio-panel'

export const metadata = { title: 'Inicio · ORUM' }

/*
  LA PORTADA DEL PANEL  ·  rediseño del 04/10/2026
  ---------------------------------------------------------------------------
  Aquí solo los DATOS; lo que se pinta es `InicioPanel`, que no consulta nada
  (así `/dev/shell` puede enseñarla con cifras falsas, sin sesión).
*/

/**
 * Cifras del panel.
 *
 * Se consultan con `count: 'exact', head: true`: la base de datos devuelve
 * solo el número, sin traer ninguna fila.
 *
 * "Membresías vigentes" filtra por `estado = 'activa'` **y** `fecha_fin >= hoy`,
 * la misma regla que aplica `derivarEstadoMembresia`. Contar solo por `estado`
 * daría un número inflado, porque esa columna no se actualiza al vencer. Las
 * «por vencer» son las vigentes cuyo `fecha_fin` cae en los próximos 30 días.
 */
async function obtenerCifras() {
  const admin = createAdminClient()
  const hoy = hoyISO()
  const limite = sumarDiasISO(hoy, DIAS_POR_VENCER)

  const [miembros, vigentes, porVencer, comercios] = await Promise.all([
    admin
      .from('miembros')
      .select('id', { count: 'exact', head: true })
      .is('deleted_at', null),
    admin
      .from('membresias')
      .select('id', { count: 'exact', head: true })
      .eq('estado', 'activa')
      .gte('fecha_fin', hoy),
    admin
      .from('membresias')
      .select('id', { count: 'exact', head: true })
      .eq('estado', 'activa')
      .gte('fecha_fin', hoy)
      .lte('fecha_fin', limite),
    admin
      .from('comercios')
      .select('id', { count: 'exact', head: true })
      .eq('activo', true)
      .is('deleted_at', null),
  ])

  return {
    miembros: miembros.count ?? 0,
    vigentes: vigentes.count ?? 0,
    porVencer: porVencer.count ?? 0,
    comercios: comercios.count ?? 0,
  }
}

/** Días hacia delante de «Vencen esta semana». */
const DIAS_SEMANA = 7

/**
 * Quién vence en los próximos siete días, el más urgente primero. Solo las
 * vigentes (`estado = 'activa'` y `fecha_fin >= hoy`), con la regla de
 * `derivarEstadoMembresia`.
 */
async function obtenerVencimientos(): Promise<VencimientoPanel[]> {
  const admin = createAdminClient()
  const hoy = hoyISO()
  const { data: membresias } = await admin
    .from('membresias')
    .select('miembro_id, fecha_fin')
    .eq('estado', 'activa')
    .gte('fecha_fin', hoy)
    .lte('fecha_fin', sumarDiasISO(hoy, DIAS_SEMANA))
    .order('fecha_fin', { ascending: true })
    .limit(12)
  if (!membresias || membresias.length === 0) return []

  const { data: miembros } = await admin
    .from('miembros')
    .select('id, nombres, apellidos, numero_membresia, foto_url')
    .in('id', [...new Set(membresias.map((f) => f.miembro_id))])
    .is('deleted_at', null)
  const porId = new Map((miembros ?? []).map((m) => [m.id, m]))

  const diaUTC = (iso: string) => {
    const [a, m, d] = iso.split('-').map(Number)
    return Date.UTC(a, m - 1, d)
  }
  const vistos = new Set<number>()
  const lista: VencimientoPanel[] = []
  for (const fila of membresias) {
    const m = porId.get(fila.miembro_id)
    if (!m || vistos.has(m.id)) continue
    vistos.add(m.id)
    lista.push({
      miembroId: m.id,
      nombre: `${m.nombres} ${m.apellidos}`.trim(),
      numero: m.numero_membresia,
      fotoUrl: (m.foto_url ?? '').trim() || null,
      dias: Math.round((diaUTC(fila.fecha_fin) - diaUTC(hoy)) / 86_400_000),
    })
    if (lista.length === 6) break
  }
  return lista
}

/** «hace 12 min», «ayer, 6:10 p. m.», en la zona del negocio. */
function cuandoFue(fechaISO: string, ahora: Date): string {
  const instante = new Date(fechaISO)
  const minutos = Math.round((ahora.getTime() - instante.getTime()) / 60_000)
  if (minutos < 1) return 'Hace un momento'
  if (minutos < 60) return `Hace ${minutos} min`
  const horas = Math.round(minutos / 60)
  if (horas < 12) return `Hace ${horas} h`
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(instante)
}

/** Los cinco últimos movimientos sobre miembros, de la bitácora. */
async function obtenerActividad(ahora: Date): Promise<ActividadPanel[]> {
  const admin = createAdminClient()
  const { data: eventos } = await admin
    .from('bitacora_actividad')
    .select('id, actor_id, entidad_id, accion, datos_anteriores, datos_nuevos, fecha_hora')
    .eq('entidad', 'miembro')
    .order('fecha_hora', { ascending: false })
    .limit(5)
  if (!eventos || eventos.length === 0) return []

  const idsMiembros = [...new Set(eventos.map((e) => e.entidad_id).filter((v): v is number => v !== null))]
  const idsActores = [...new Set(eventos.map((e) => e.actor_id).filter((v): v is string => !!v))]
  const [{ data: miembros }, { data: empleados }] = await Promise.all([
    idsMiembros.length
      ? admin.from('miembros').select('id, nombres, apellidos').in('id', idsMiembros)
      : Promise.resolve({ data: [] as { id: number; nombres: string; apellidos: string }[] }),
    idsActores.length
      ? admin.from('empleados').select('perfil_id, nombres, apellidos').in('perfil_id', idsActores)
      : Promise.resolve({ data: [] as { perfil_id: string; nombres: string; apellidos: string }[] }),
  ])
  const nombreMiembro = new Map((miembros ?? []).map((m) => [m.id, `${m.nombres} ${m.apellidos}`.trim()]))
  const nombreActor = new Map((empleados ?? []).map((e) => [e.perfil_id, `${e.nombres} ${e.apellidos}`.trim()]))

  /* Quien no tiene ficha de empleado (la cuenta del administrador) se nombra
     por el correo de su cuenta, como en la Bitácora. Solo esos, y como mucho
     cinco: el resto ya tiene nombre. */
  const sinNombre = idsActores.filter((id) => !nombreActor.get(id))
  const correoActor = new Map(
    await Promise.all(
      sinNombre.map(async (id) => {
        const { data } = await admin.auth.admin.getUserById(id)
        return [id, data.user?.email ?? null] as const
      }),
    ),
  )

  return eventos.map((e) => ({
    id: e.id,
    quien: e.actor_id
      ? quienDelEquipo(nombreActor.get(e.actor_id), correoActor.get(e.actor_id))
      : quienDelEquipo(null, null),
    que: resumirEventoBitacora(e.accion, e.datos_anteriores, e.datos_nuevos),
    miembro: e.entidad_id ? (nombreMiembro.get(e.entidad_id) ?? null) : null,
    cuando: cuandoFue(e.fecha_hora, ahora),
  }))
}

/**
 * Las compras de los socios en los comercios HOY (día de Colombia), de a 10
 * (04/12/2026). La página se pide a la base con `.range`; el número y lo que
 * suman salen de leer solo los montos del día. `null` si no se pudo leer.
 */
async function obtenerVentasHoy(paginaPedida: number): Promise<VentasHoyPanel | null> {
  const admin = createAdminClient()
  const hoy = hoyISO()
  const desde = inicioDiaBogota(hoy)
  const hasta = finDiaBogota(hoy)

  try {
    const montos = await leerEnPaginas<{ id: number; valor_final: number | string; valor_descuento: number | string }>(
      (a, b) =>
        admin
          .from('ventas')
          .select('id, valor_final, valor_descuento')
          .gte('fecha_hora', desde)
          .lte('fecha_hora', hasta)
          .order('id')
          .range(a, b),
    )
    const resumen = resumirVentasHoy(montos)
    const r = rangoDePagina(resumen.ventas, paginaPedida, POR_PAGINA_VENTAS_HOY)

    let filas: FilaVentaHoy[] = []
    if (resumen.ventas > 0) {
      const { data, error } = await admin
        .from('ventas')
        .select(
          `id, miembro_id, fecha_hora, valor_compra, valor_descuento, valor_final,
           miembros ( nombres, apellidos, numero_membresia ),
           sucursales ( nombre, comercios ( nombre ) )`,
        )
        .gte('fecha_hora', desde)
        .lte('fecha_hora', hasta)
        .order('fecha_hora', { ascending: false })
        .order('id', { ascending: false })
        .range(r.inicio, r.fin)
      if (error) throw error
      filas = (data ?? []) as unknown as FilaVentaHoy[]
    }

    return {
      ...resumen,
      pagina: {
        filas: filas.map(aVentaHoy),
        pagina: r.pagina,
        paginas: r.paginas,
        total: r.total,
        desde: r.desde,
        hasta: r.hasta,
      },
    }
  } catch (err) {
    console.error('[portada] No se pudieron leer las ventas de hoy:', err)
    return null
  }
}

/** El nombre de pila de quien entra, si es del equipo. */
async function obtenerNombre(perfilId: string): Promise<string | null> {
  const admin = createAdminClient()
  const { data } = await admin
    .from('empleados')
    .select('nombres')
    .eq('perfil_id', perfilId)
    .maybeSingle()
  const nombre = (data?.nombres ?? '').trim().split(/\s+/)[0]
  return nombre || null
}

/**
 * Lo que ha vendido el empleado hoy y en el mes (cortesías aparte: no son
 * ventas). `null` si no se pudo leer.
 */
async function obtenerVentasEmpleado(perfilId: string): Promise<VentasEmpleadoPanel | null> {
  const { data: empleado } = await createAdminClient()
    .from('empleados')
    .select('id')
    .eq('perfil_id', perfilId)
    .is('deleted_at', null)
    .maybeSingle()
  const cero = { vendidas: 0, monto: 0 }
  if (!empleado) return { hoy: cero, mes: cero }

  const hoy = hoyISO()
  const delMes = await cargarVentasMembresias(empleado.id, {
    periodo: 'mes',
    desde: `${hoy.slice(0, 8)}01`,
    hasta: hoy,
  })
  if (!delMes) return null
  const resumen = (v: typeof delMes) => {
    const { vendidas, monto } = resumirVentasMembresias(v)
    return { vendidas, monto }
  }
  return { hoy: resumen(ventasDelDia(delMes, hoy)), mes: resumen(delMes) }
}

/** «sábado 4 de octubre», en la zona del negocio. */
function fechaLarga(instante: Date): string {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(instante)
}

export default async function AdminInicioPage({
  searchParams,
}: {
  searchParams: Promise<{ pv?: string | string[] }>
}) {
  const perfil = await requireRol('super_admin', 'empleado')
  const ahora = new Date()

  /* El empleado tiene SU portada (04/12/2026): sus ventas y sus tres puertas.
     Ni cifras del club ni nombres de socios: esos datos son del administrador,
     y aquí ni siquiera se consultan. */
  if (perfil.rolCodigo !== 'super_admin') {
    const [nombre, ventas] = await Promise.all([
      obtenerNombre(perfil.userId),
      obtenerVentasEmpleado(perfil.userId),
    ])
    return (
      <InicioEmpleado
        saludo={saludoPorHora(horaBogota(ahora))}
        nombre={nombre}
        fecha={fechaLarga(ahora)}
        ventas={ventas}
      />
    )
  }

  const { pv } = await searchParams
  const [cifras, vencen, actividad, nombre, alerta, ventasHoy] = await Promise.all([
    obtenerCifras(),
    obtenerVencimientos(),
    obtenerActividad(ahora),
    obtenerNombre(perfil.userId),
    obtenerAlertaResenas(),
    obtenerVentasHoy(leerPaginaVentasHoy(pv)),
  ])

  return (
    <InicioPanel
      esSuperAdmin
      saludo={saludoPorHora(horaBogota(ahora))}
      nombre={nombre}
      fecha={fechaLarga(ahora)}
      cifras={cifras}
      vencen={vencen}
      actividad={actividad}
      ventasHoy={ventasHoy}
      hrefVentasHoy={(n) => (n > 1 ? `/OrumAdminLogin?pv=${n}#ventas-hoy` : '/OrumAdminLogin#ventas-hoy')}
      resenas={{
        total: alerta.total,
        recientes: alerta.recientes.map((r) => ({
          id: r.id,
          comercioNombre: r.comercioNombre,
          estrellas: r.estrellas,
          autor: r.autor,
          mensaje: r.mensaje,
        })),
      }}
    />
  )
}
