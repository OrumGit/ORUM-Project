import { BarChart3, Filter } from 'lucide-react'
import { requireRol } from '@/lib/auth/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { inicioDiaBogota, finDiaBogota } from '@/lib/shared/fecha'
import {
  rangoUltimosDias,
  agruparMembresiasPorEmpleado,
  agruparVentasPorComercio,
  agruparVentasPorMiembroYComercio,
  POR_PAGINA_METRICAS,
  type ResumenComercio,
  type ResumenEmpleado,
  type ResumenUsoMiembro,
} from '@/lib/metricas/metricas'
import { primerosYOtros, serieVentas } from '@/lib/metricas/graficas'
import { ordenarCortesias, resumirCortesias } from '@/lib/metricas/cortesias'
import { GraficaBarras, GraficaColumnas } from '@/components/ui/graficas'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Cifra } from '@/components/ui/cifra'
import { DataList, type Column } from '@/components/ui/data-list'
import { EmptyState } from '@/components/ui/feedback'
import { SelectorFecha } from '@/components/ui/selector-fecha'
import { Grid, PageHeader, Section, Stack } from '@/components/ui/layout'
import { Paginacion } from '@/components/ui/paginacion'
import { leerEnPaginas } from '@/lib/shared/leer-en-paginas'
import { paginar } from '@/lib/shared/paginacion'
import { leerPagina } from '@/lib/miembros/listado'
import { TablaCortesias, type FilaCortesiaVista } from './_components/tabla-cortesias'
import styles from './metricas.module.css'

export const metadata = { title: 'Métricas · ORUM' }

/** Pesos colombianos sin decimales: aquí nadie cobra centavos. */
const PESOS = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

/*
  `timeZone: 'UTC'` NO es un descuido: `fechaLegible` construye el instante a
  medianoche UTC, así que hay que leerlo en UTC. Formatearlo en Bogotá (UTC−5)
  lo retrasaría cinco horas y el día caería al anterior — el rango entero se
  mostraba desplazado un día respecto a los campos del formulario.

  Aquí no hay hora que convertir: 'YYYY-MM-DD' ya es una fecha civil.
*/
const FECHA_LARGA = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/** 'YYYY-MM-DD' → texto legible, sin desplazarse un día por zona horaria. */
function fechaLegible(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  return FECHA_LARGA.format(new Date(Date.UTC(a, m - 1, d)))
}

const COL_EMPLEADO: ReadonlyArray<Column<ResumenEmpleado>> = [
  { key: 'nombre', header: 'Empleado', primary: true, cell: (r) => r.nombre },
  { key: 'cantidad', header: 'Vendidas', numeric: true, width: '120px', cell: (r) => r.cantidad },
  {
    key: 'monto',
    header: 'Monto total',
    numeric: true,
    width: '160px',
    cell: (r) => <span className={styles.monto}>{PESOS.format(r.monto)}</span>,
  },
]

const COL_COMERCIO: ReadonlyArray<Column<ResumenComercio>> = [
  { key: 'nombre', header: 'Comercio', primary: true, cell: (r) => r.nombre },
  { key: 'cantidad', header: 'Ventas', numeric: true, width: '110px', cell: (r) => r.cantidad },
  {
    key: 'monto',
    header: 'Monto total',
    numeric: true,
    width: '160px',
    cell: (r) => <span className={styles.monto}>{PESOS.format(r.montoTotal)}</span>,
  },
  {
    key: 'descuento',
    header: 'Ahorro entregado',
    numeric: true,
    width: '170px',
    cell: (r) => <span className={styles.monto}>{PESOS.format(r.descuentoTotal)}</span>,
  },
]

const COL_USO: ReadonlyArray<Column<ResumenUsoMiembro>> = [
  { key: 'miembro', header: 'Miembro', primary: true, cell: (r) => r.miembroNombre },
  { key: 'comercio', header: 'Comercio', cell: (r) => r.comercioNombre },
  { key: 'veces', header: 'Veces usada', numeric: true, width: '140px', cell: (r) => r.veces },
]

/** La página de cada tabla vive en la URL, cada una con su nombre corto. */
type Params = { desde?: string; hasta?: string; pe?: string; pc?: string; pu?: string; pk?: string }

export default async function MetricasPage({
  searchParams,
}: {
  searchParams: Promise<Params>
}) {
  await requireRol('super_admin')
  const params = await searchParams
  const { desde: desdeParam, hasta: hastaParam } = params
  const defecto = rangoUltimosDias(30)
  const desde = desdeParam || defecto.desde
  const hasta = hastaParam || defecto.hasta

  const admin = createAdminClient()

  /*
    RENDIMIENTO (11/11/2026). Las membresías y las ventas del periodo se
    leen ENTERAS por lotes de 1000 (`leerEnPaginas`): PostgREST corta cada
    respuesta en 1000 filas en silencio, y con un club grande las cifras, la
    gráfica y los rankings habrían salido cortos sin avisar. Y ya no se pide
    la tabla ENTERA de miembros para nombrar «Uso de la membresía»: solo los
    10 de la página que se ve, más abajo.
  */
  const [
    { count: miembrosNuevosCount },
    membresiasVendidas,
    { data: empleados },
    ventas,
    { data: sucursales },
    { data: comercios },
    cortesias,
    { data: planes },
  ] = await Promise.all([
    admin
      .from('miembros')
      .select('id', { count: 'exact', head: true })
      .is('deleted_at', null)
      /*
        `fecha_registro` es timestamptz. Comparada con una cadena SIN offset,
        Postgres la interpreta en la zona de la sesión (UTC), no en Bogotá:
        todo lo registrado después de las 7pm hora Colombia caía en el día
        siguiente en UTC y quedaba fuera del rango. Mismo motivo que en
        `ventas.fecha_hora`, justo debajo.
      */
      .gte('fecha_registro', inicioDiaBogota(desde))
      .lte('fecha_registro', finDiaBogota(hasta)),
    leerEnPaginas((inicio, fin) =>
      admin
        .from('membresias')
        .select('vendido_por, precio_pagado, es_cortesia')
        .gte('fecha_inicio', desde)
        .lte('fecha_inicio', hasta)
        .order('id', { ascending: true })
        .range(inicio, fin),
    ),
    admin.from('empleados').select('id, nombres, apellidos').is('deleted_at', null),
    leerEnPaginas((inicio, fin) =>
      admin
        .from('ventas')
        .select('sucursal_id, miembro_id, valor_final, valor_descuento, fecha_hora')
        .gte('fecha_hora', inicioDiaBogota(desde))
        .lte('fecha_hora', finDiaBogota(hasta))
        .order('id', { ascending: true })
        .range(inicio, fin),
    ),
    admin.from('sucursales').select('id, comercio_id'),
    admin.from('comercios').select('id, nombre'),
    /*
      Las cortesías DADAS en el periodo (04/12/2026): por `created_at`, que es
      cuándo se dieron; los días añadidos detrás de lo pagado empiezan a
      valer más tarde. Ver `lib/metricas/cortesias.ts`.
    */
    leerEnPaginas((inicio, fin) =>
      admin
        .from('membresias')
        .select('id, miembro_id, tipo, created_at, fecha_fin, plan_id')
        .eq('es_cortesia', true)
        .gte('created_at', inicioDiaBogota(desde))
        .lte('created_at', finDiaBogota(hasta))
        .order('id', { ascending: true })
        .range(inicio, fin),
    ),
    admin.from('planes_membresia').select('id, nombre'),
  ])

  const porEmpleado = agruparMembresiasPorEmpleado(membresiasVendidas, empleados ?? [])
  const porComercio = agruparVentasPorComercio(ventas, sucursales ?? [], comercios ?? [])

  /* Las tres tablas, de a 10 y cada una con su página en la URL. */
  const paginaEmpleados = paginar(porEmpleado, leerPagina(params.pe), POR_PAGINA_METRICAS)
  const paginaComercios = paginar(porComercio, leerPagina(params.pc), POR_PAGINA_METRICAS)
  const paginaUsoSinNombres = paginar(
    agruparVentasPorMiembroYComercio(ventas, sucursales ?? [], comercios ?? [], []),
    leerPagina(params.pu),
    POR_PAGINA_METRICAS,
  )
  // Los nombres, solo de los miembros de la página que se ve.
  const idsUso = [...new Set(paginaUsoSinNombres.filas.map((r) => r.miembroId))]
  const { data: miembrosUso } = idsUso.length
    ? await admin.from('miembros').select('id, nombres, apellidos').in('id', idsUso)
    : { data: [] as { id: number; nombres: string; apellidos: string }[] }
  const nombreMiembro = new Map(
    (miembrosUso ?? []).map((m) => [m.id, `${m.nombres} ${m.apellidos}`.trim()]),
  )
  const paginaUso = {
    ...paginaUsoSinNombres,
    filas: paginaUsoSinNombres.filas.map((r) => ({
      ...r,
      miembroNombre: nombreMiembro.get(r.miembroId) ?? r.miembroNombre,
    })),
  }

  /* Las cortesías: la cifra y su tabla (de a 10), con los nombres solo de la página. */
  const resumenCortesias = resumirCortesias(cortesias)
  const paginaCortesiasSinNombres = paginar(
    ordenarCortesias(cortesias),
    leerPagina(params.pk),
    POR_PAGINA_METRICAS,
  )
  const idsCortesia = [...new Set(paginaCortesiasSinNombres.filas.map((r) => r.miembro_id))]
  const { data: miembrosCortesia } = idsCortesia.length
    ? await admin.from('miembros').select('id, nombres, apellidos, numero_membresia').in('id', idsCortesia)
    : { data: [] as { id: number; nombres: string; apellidos: string; numero_membresia: string | null }[] }
  const datosMiembro = new Map((miembrosCortesia ?? []).map((m) => [m.id, m]))
  const nombrePlan = new Map((planes ?? []).map((p) => [p.id, p.nombre]))
  const paginaCortesias = {
    ...paginaCortesiasSinNombres,
    filas: paginaCortesiasSinNombres.filas.map((r): FilaCortesiaVista => {
      const m = datosMiembro.get(r.miembro_id)
      return {
        ...r,
        miembro: m ? `${m.nombres} ${m.apellidos}`.trim() : `Miembro #${r.miembro_id}`,
        numero: m?.numero_membresia ?? null,
        plan: nombrePlan.get(r.plan_id) ?? '—',
      }
    }),
  }

  /** La dirección de una página de una tabla: conserva el periodo y las otras tres. */
  const hrefPagina = (tabla: 'pe' | 'pc' | 'pu' | 'pk', ancla: string) => (n: number) => {
    const p = new URLSearchParams({ desde, hasta })
    const actuales = {
      pe: paginaEmpleados.pagina,
      pc: paginaComercios.pagina,
      pu: paginaUso.pagina,
      pk: paginaCortesias.pagina,
    }
    for (const clave of ['pe', 'pc', 'pu', 'pk'] as const) {
      const valor = clave === tabla ? n : actuales[clave]
      if (valor > 1) p.set(clave, String(valor))
    }
    return `/OrumAdminLogin/metricas?${p.toString()}#${ancla}`
  }

  /*
    Los totales se derivan de lo ya agrupado en lugar de pedir otra consulta:
    misma cifra por construcción, y una consulta menos por carga de página.
  */
  const ingresoMembresias = porEmpleado.reduce((s, r) => s + r.monto, 0)
  const membresiasVendidasCount = porEmpleado.reduce((s, r) => s + r.cantidad, 0)
  const ahorroEntregado = porComercio.reduce((s, r) => s + r.descuentoTotal, 0)

  /*
    LAS GRÁFICAS (29/10/2026: «gráficas simples para ver gráficamente todos
    los datos»). Salen de lo mismo que las tablas de abajo, que se quedan
    como la vista exacta: las ventas en el tiempo, quién vendió más
    membresías y qué comercios vendieron más.
  */
  const serie = serieVentas(ventas, desde, hasta)
  const maxVentas = Math.max(...serie.puntos.map((p) => p.cantidad), 0)
  const ventasTexto = (n: number) => (n === 1 ? '1 venta' : `${n.toLocaleString('es-CO')} ventas`)
  const barrasEmpleados = primerosYOtros(
    porEmpleado.map((r) => ({ clave: String(r.empleadoId ?? 'admin'), etiqueta: r.nombre, valor: r.cantidad })),
  ).map((b) => ({ ...b, texto: b.valor.toLocaleString('es-CO'), resto: b.clave === 'otros' }))
  const barrasComercios = primerosYOtros(
    porComercio.map((r) => ({ clave: String(r.comercioId), etiqueta: r.nombre, valor: r.cantidad })),
  ).map((b) => ({ ...b, texto: b.valor.toLocaleString('es-CO'), resto: b.clave === 'otros' }))

  /** Atajos: mismo destino que el formulario, un clic en vez de dos fechas. */
  const atajos = [7, 30, 90].map((dias) => {
    const r = rangoUltimosDias(dias)
    return {
      dias,
      href: `/OrumAdminLogin/metricas?desde=${r.desde}&hasta=${r.hasta}`,
      activo: desde === r.desde && hasta === r.hasta,
    }
  })

  return (
    <>
      <PageHeader
        title="Métricas"
        description="Cómo se comportó el club en un periodo: cuánto se vendió, quién lo vendió y cuánto ahorro recibieron los miembros."
      />

      <form method="get" className={styles.filtros}>
        <div className={styles.campo}>
          <label className={styles.etiqueta} htmlFor="m-desde">
            Desde
          </label>
          <SelectorFecha id="m-desde" name="desde" etiqueta="Desde" placeholder="Elige el día" defaultValue={desde} />
        </div>

        <div className={styles.campo}>
          <label className={styles.etiqueta} htmlFor="m-hasta">
            Hasta
          </label>
          <SelectorFecha id="m-hasta" name="hasta" etiqueta="Hasta" placeholder="Elige el día" defaultValue={hasta} />
        </div>

        <Button type="submit" variant="secondary" icon={<Filter size={16} />}>
          Aplicar
        </Button>
      </form>

      <div className={styles.atajos}>
        {atajos.map((a) => (
          <Button
            key={a.dias}
            href={a.href}
            size="sm"
            variant={a.activo ? 'secondary' : 'ghost'}
            aria-current={a.activo ? 'page' : undefined}
          >
            Últimos {a.dias} días
          </Button>
        ))}
      </div>

      <p className={styles.periodo}>
        Del {fechaLegible(desde)} al {fechaLegible(hasta)}
      </p>

      <Stack gap={7}>
        <Grid min="140px">
          <Card>
            <Cifra
              etiqueta="Miembros nuevos"
              valor={(miembrosNuevosCount ?? 0).toLocaleString('es-CO')}
              size="sm"
            />
          </Card>
          <Card>
            <Cifra
              etiqueta="Membresías vendidas"
              valor={membresiasVendidasCount.toLocaleString('es-CO')}
              size="sm"
            />
          </Card>
          <Card>
            <Cifra
              etiqueta="Ingreso por membresías"
              valor={PESOS.format(ingresoMembresias)}
              size="sm"
            />
          </Card>
          <Card>
            <Cifra
              etiqueta="Registrados con cortesía"
              valor={resumenCortesias.registrados.toLocaleString('es-CO')}
              nota={
                resumenCortesias.alRenovar > 0
                  ? `Y ${resumenCortesias.alRenovar.toLocaleString('es-CO')} al renovar`
                  : 'Sin pagar la membresía'
              }
              size="sm"
            />
          </Card>
          <Card>
            <Cifra
              etiqueta="Ahorro entregado"
              valor={PESOS.format(ahorroEntregado)}
              nota="Lo que los miembros dejaron de pagar"
              size="sm"
            />
          </Card>
        </Grid>

        <Section title="Ventas en los comercios">
          <Card padding="lg">
            {maxVentas > 0 ? (
              <GraficaColumnas
                etiqueta={serie.unidad === 'dia' ? 'Ventas por día' : 'Ventas por semana'}
                columnas={serie.puntos.map((p) => ({
                  clave: p.clave,
                  etiqueta: p.etiqueta,
                  valor: p.cantidad,
                  texto: ventasTexto(p.cantidad),
                  nota: PESOS.format(p.monto),
                }))}
                maximoTexto={ventasTexto(maxVentas)}
                pie={
                  serie.unidad === 'dia'
                    ? 'Ventas registradas cada día. Apunta una columna para ver el detalle.'
                    : 'Ventas registradas cada semana (el periodo es largo). Apunta una columna para ver el detalle.'
                }
              />
            ) : (
              <EmptyState
                icon={<BarChart3 size={24} />}
                title="Sin ventas en el periodo"
                description="Ningún comercio aliado registró ventas entre las fechas seleccionadas."
              />
            )}
          </Card>
        </Section>

        <Grid min="320px">
          <Section title="Quién vendió más membresías">
            <Card padding="lg">
              {barrasEmpleados.length > 0 ? (
                <GraficaBarras etiqueta="Membresías vendidas por empleado" barras={barrasEmpleados} />
              ) : (
                <p className={styles.sinDatos}>No se vendió ninguna membresía en el periodo.</p>
              )}
            </Card>
          </Section>
          <Section title="Comercios con más ventas">
            <Card padding="lg">
              {barrasComercios.length > 0 ? (
                <GraficaBarras etiqueta="Ventas por comercio" barras={barrasComercios} />
              ) : (
                <p className={styles.sinDatos}>Ningún comercio registró ventas en el periodo.</p>
              )}
            </Card>
          </Section>
        </Grid>

        <div id="por-empleado" className={styles.ancla}>
        <Section title="Membresías vendidas por empleado">
          <DataList
            caption="Membresías vendidas por empleado en el periodo"
            items={paginaEmpleados.filas}
            columns={COL_EMPLEADO}
            getKey={(r) => r.empleadoId ?? 'super_admin'}
            empty={
              <EmptyState
                icon={<BarChart3 size={24} />}
                title="Sin ventas en el periodo"
                description="No se vendió ninguna membresía entre las fechas seleccionadas."
              />
            }
          />
          {paginaEmpleados.total > 0 && (
            <Paginacion {...paginaEmpleados} nombre="empleados" href={hrefPagina('pe', 'por-empleado')} />
          )}
        </Section>
        </div>

        <div id="cortesias" className={styles.ancla}>
          <TablaCortesias pagina={paginaCortesias} href={hrefPagina('pk', 'cortesias')} />
        </div>

        <div id="por-comercio" className={styles.ancla}>
        <Section title="Ventas por comercio">
          <DataList
            caption="Ventas registradas por comercio aliado en el periodo"
            items={paginaComercios.filas}
            columns={COL_COMERCIO}
            getKey={(r) => r.comercioId}
            rowHref={(r) =>
              `/OrumAdminLogin/metricas/comercio/${r.comercioId}?desde=${desde}&hasta=${hasta}`
            }
            empty={
              <EmptyState
                icon={<BarChart3 size={24} />}
                title="Sin ventas registradas"
                description="Ningún comercio aliado registró ventas entre las fechas seleccionadas."
              />
            }
          />
          {paginaComercios.total > 0 && (
            <Paginacion {...paginaComercios} nombre="comercios" href={hrefPagina('pc', 'por-comercio')} />
          )}
        </Section>
        </div>

        <div id="uso" className={styles.ancla}>
        <Section title="Uso de la membresía">
          <DataList
            caption="Veces que cada miembro usó su membresía en cada comercio"
            items={paginaUso.filas}
            columns={COL_USO}
            getKey={(r) => `${r.miembroId}-${r.comercioId}`}
            empty={
              <EmptyState
                icon={<BarChart3 size={24} />}
                title="Sin uso registrado"
                description="Todavía no hay ventas que atribuir a ningún miembro en este periodo."
              />
            }
          />
          {paginaUso.total > 0 && (
            <Paginacion
              {...paginaUso}
              nombre={paginaUso.total === 1 ? 'combinación miembro y comercio' : 'combinaciones miembro y comercio'}
              href={hrefPagina('pu', 'uso')}
            />
          )}
        </Section>
        </div>
      </Stack>
    </>
  )
}
