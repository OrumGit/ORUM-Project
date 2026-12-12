'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { InicioPanel } from '@/app/OrumAdminLogin/_components/inicio-panel'
import { InicioEmpleado } from '@/app/OrumAdminLogin/_components/inicio-empleado'
import { VentasMembresias } from '@/app/OrumAdminLogin/_components/ventas-membresias'
import { RenovarPorNumero } from '@/app/OrumAdminLogin/renovar/_components/renovar-por-numero'
import { ListaMiembros } from '@/app/OrumAdminLogin/miembros/_components/lista-miembros'
import type { FilaMiembro } from '@/lib/miembros/listado'
import { POR_PAGINA_VENTAS_HOY, type VentaHoy } from '@/lib/metricas/ventas-hoy'
import { paginar } from '@/lib/shared/paginacion'
import { AppShell } from '@/components/shell/app-shell'
import { Badge, StatusBadge, VenceEn } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardBody, CardHeader } from '@/components/ui/card'
import { FormCard } from '@/components/ui/form-card'
import { Grid, PageHeader, Section, Stack } from '@/components/ui/layout'
import { SegmentedControl } from '@/components/ui/segmented'
import type { MiembroEncontrado } from '@/lib/miembros/buscar-miembros'
import type { RolCodigo } from '@/lib/supabase/database.types'

/*
  Vista previa del app shell con datos falsos.

  Existe porque el shell real vive en `/OrumAdminLogin`, que exige sesión de Supabase:
  sin credenciales no habría forma de revisar la navegación, el indicador
  activo, la barra inferior ni la paleta. Es la misma razón por la que existe
  `/dev/ui`, y por eso el shell recibe sus datos por props en vez de leerlos
  él mismo.
*/

const MIEMBROS_FALSOS: MiembroEncontrado[] = [
  {
    id: 1,
    numeroMembresia: '00184472',
    nombre: 'María Fernanda Ospina',
    cedula: '1020304050',
    fotoUrl: null,
    plan: 'Oro',
    estado: { activa: true, diasRestantes: 190 },
  },
  {
    id: 2,
    numeroMembresia: '00190038',
    nombre: 'Carlos Andrés Betancur',
    cedula: '1098765432',
    fotoUrl: null,
    plan: 'Oro',
    estado: { activa: true, diasRestantes: 12 },
  },
  {
    id: 3,
    numeroMembresia: '00201155',
    nombre: 'Juliana del Pilar Rojas',
    cedula: '1122334455',
    fotoUrl: null,
    plan: 'Base',
    estado: { activa: false, motivo: 'vencida' },
  },
]

async function buscarFalso(termino: string): Promise<MiembroEncontrado[]> {
  // Retardo para poder ver el estado de carga de la paleta.
  await new Promise((r) => setTimeout(r, 260))
  const t = termino.toLowerCase()
  return MIEMBROS_FALSOS.filter(
    (m) =>
      m.nombre.toLowerCase().includes(t) ||
      m.numeroMembresia.includes(t) ||
      m.cedula.includes(t),
  )
}

const NOMBRES = ['Laura Martínez Rojas', 'Pedro Cano', 'Andrea Patiño Vélez', 'Julián Restrepo', 'Sofía Guzmán', 'María Salazar', 'David Orozco', 'Carlos Gómez']

/** Filas falsas para la lista de miembros: un poco de cada estado. */
const FILAS_FALSAS: FilaMiembro[] = Array.from({ length: 63 }, (_, i) => {
  const tipo = i % 7
  return {
    id: i + 1,
    numeroMembresia: String(184400 + i).padStart(8, '0'),
    nombre: `${NOMBRES[i % NOMBRES.length]}${i >= NOMBRES.length ? ` ${i}` : ''}`,
    cedula: String(1020300000 + i * 97),
    telefono: `300 ${String(1000000 + i * 1234).slice(0, 3)} ${String(1000 + i).slice(0, 4)}`,
    fotoUrl: null,
    plan: i % 3 === 0 ? 'Familiar' : 'Anual',
    planId: i % 3 === 0 ? 2 : 1,
    estado:
      tipo === 5
        ? { activa: false, motivo: 'vencida' }
        : tipo === 6
          ? null
          : { activa: true, diasRestantes: tipo === 0 ? 3 : 40 + i * 3 },
    fechaFin: tipo === 6 ? null : '2027-01-01',
  }
})

const SECCIONES_ADMIN = [
  { value: '/OrumAdminLogin', label: 'Inicio' },
  { value: '/OrumAdminLogin/miembros', label: 'Miembros' },
  { value: '/OrumAdminLogin/metricas', label: 'Métricas' },
  { value: '/OrumAdminLogin/anuncios', label: 'Novedades' },
]
const SECCIONES_EMPLEADO = [
  { value: '/OrumAdminLogin', label: 'Inicio' },
  { value: '/OrumAdminLogin/renovar', label: 'Renovar' },
  { value: '/OrumAdminLogin/mis-ventas', label: 'Mis ventas' },
]

const PLANES_FALSOS = [
  { id: 1, nombre: 'Membresía anual', precio: 120000 },
  { id: 2, nombre: 'Membresía semestral', precio: 70000 },
]

/* «Mis ventas»: lo que ve el empleado lleva el número, nunca el nombre. */
const VENTAS_EMPLEADO = [
  { id: 3, fechaHora: '2026-12-04T19:10:00+00:00', miembroId: 1, miembro: 'Laura Martínez', numeroMembresia: '00016449', plan: 'Mensual', tipo: 'renovada' as const, esCortesia: false, precio: 30000 },
  { id: 2, fechaHora: '2026-12-03T15:40:00+00:00', miembroId: 2, miembro: 'Carlos Gómez', numeroMembresia: '00016450', plan: 'Anual', tipo: 'nueva' as const, esCortesia: false, precio: 120000 },
  { id: 1, fechaHora: '2026-12-01T14:05:00+00:00', miembroId: 3, miembro: 'Andrea Patiño', numeroMembresia: '00016451', plan: 'Mensual', tipo: 'nueva' as const, esCortesia: false, precio: 25000 },
]

/* 23 compras de hoy, la más reciente primero: tres páginas de a 10. */
const SOCIOS_VENTAS = [
  ['Laura Martínez Rojas', '00016449'],
  ['Carlos Gómez', '00016450'],
  ['Andrea Patiño Vélez', '00016451'],
  ['Juan Sebastián Villamizar Cárdenas', '00016452'],
  ['Marcela Cifuentes', '00016453'],
] as const
const COMERCIOS_VENTAS = [
  ['Bendito Brunch', 'Centro'],
  ['Dulces Momentos', null],
  ['Pizzería La Toscana del Valle', 'Sede Norte · Calle 26'],
  ['Café de prueba', 'Principal'],
] as const
const VENTAS_HOY: VentaHoy[] = Array.from({ length: 23 }, (_, i) => {
  const [socio, numero] = SOCIOS_VENTAS[i % SOCIOS_VENTAS.length]
  const [comercio, sede] = COMERCIOS_VENTAS[i % COMERCIOS_VENTAS.length]
  const compra = 18000 + ((i * 7919) % 90) * 1000
  const descuento = i % 3 === 2 ? 0 : Math.round(compra * 0.15)
  return {
    id: 200 - i,
    miembroId: i + 1,
    socio,
    numero,
    comercio,
    sede,
    fechaHora: new Date(Date.UTC(2026, 11, 4, 23, 40) - i * 23 * 60_000).toISOString(),
    valorCompra: compra,
    valorDescuento: descuento,
    valorFinal: compra - descuento,
  }
})

export function ShellPreview({ paginaVentas = 1, sinVentas = false }: { paginaVentas?: number; sinVentas?: boolean }) {
  const [rol, setRol] = useState<RolCodigo>('super_admin')
  const [ruta, setRuta] = useState('/OrumAdminLogin')
  // La portada con y sin vencimientos (la actividad va justo debajo de ellos).
  const [conVencen, setConVencen] = useState('si')

  return (
    <AppShell
      // `key` fuerza el remontaje al cambiar de rol, para que la navegación
      // se reconstruya con los destinos correctos.
      key={rol}
      user={{
        nombre: rol === 'super_admin' ? 'Daniel Bulla' : 'Ana Restrepo',
        email: rol === 'super_admin' ? 'daniel@orum.co' : 'ana@orum.co',
        rolNombre: rol === 'super_admin' ? 'Super administrador' : 'Empleado',
        rolCodigo: rol,
      }}
      cerrarSesion={() => {}}
      buscar={buscarFalso}
      rutaSimulada={ruta}
    >
      {/* Los controles de la vista previa, arriba en todas las secciones. */}
      <Stack gap={7}>
        <Stack direction="row" gap={6} wrap>
          <SegmentedControl
            options={[
              { value: 'super_admin', label: 'Super administrador' },
              { value: 'empleado', label: 'Empleado' },
            ]}
            value={rol}
            onChange={(r) => {
              setRol(r)
              // Cada rol, sus secciones: al cambiar se vuelve a la portada.
              setRuta('/OrumAdminLogin')
            }}
            ariaLabel="Rol simulado"
            size="sm"
          />
          <SegmentedControl
            // El empleado solo tiene sus tres secciones (04/12/2026).
            options={rol === 'super_admin' ? SECCIONES_ADMIN : SECCIONES_EMPLEADO}
            value={ruta}
            onChange={setRuta}
            ariaLabel="Sección simulada"
            size="sm"
          />
          {ruta === '/OrumAdminLogin' && rol === 'super_admin' && (
            <SegmentedControl
              options={[
                { value: 'si', label: 'Con vencimientos' },
                { value: 'no', label: 'Nadie vence' },
              ]}
              value={conVencen}
              onChange={setConVencen}
              ariaLabel="Vencimientos simulados"
              size="sm"
            />
          )}
        </Stack>

      {ruta === '/OrumAdminLogin/miembros' ? (
        <ListaMiembros
          filas={FILAS_FALSAS}
          planes={[
            { id: 1, nombre: 'Anual' },
            { id: 2, nombre: 'Familiar' },
          ]}
          params={{}}
          esSuperAdmin={rol === 'super_admin'}
        />
      ) : ruta === '/OrumAdminLogin/renovar' ? (
        <>
          <PageHeader
            title="Renovar membresía"
            description="Escribe el número del carnet, confirma a quién y registra el pago."
          />
          <FormCard>
            <RenovarPorNumero planes={PLANES_FALSOS} />
          </FormCard>
        </>
      ) : ruta === '/OrumAdminLogin/mis-ventas' ? (
        <>
          <PageHeader title="Mis ventas" description="Las membresías que has vendido y renovado." />
          <VentasMembresias
            base="/dev/shell"
            titulo="vendidas por ti"
            sinVentasTexto="Todavía no has vendido membresías."
            rango={{ periodo: 'mes', desde: '2026-12-01', hasta: '2026-12-04' }}
            pagina={1}
            conSocio={false}
            ventas={VENTAS_EMPLEADO}
          />
        </>
      ) : ruta === '/OrumAdminLogin' && rol !== 'super_admin' ? (
        // El empleado tiene su portada (04/12/2026): sus ventas y sus puertas.
        <InicioEmpleado
          saludo="Buenas tardes"
          nombre="Ana"
          fecha="miércoles 15 de octubre"
          ventas={{ hoy: { vendidas: 3, monto: 210000 }, mes: { vendidas: 41, monto: 3870000 } }}
        />
      ) : ruta === '/OrumAdminLogin' ? (
        <InicioPanel
          esSuperAdmin={rol === 'super_admin'}
          saludo="Buenas tardes"
          nombre={rol === 'super_admin' ? 'Daniel' : 'Ana'}
          fecha="miércoles 15 de octubre"
          cifras={{ miembros: 1284, vigentes: 1032, porVencer: 87, comercios: 46 }}
          vencen={conVencen === 'no' ? [] : [
            { miembroId: 1, nombre: 'Laura Martínez Rojas', numero: '00184472', fotoUrl: null, dias: 0 },
            { miembroId: 2, nombre: 'Carlos Gómez', numero: '00190038', fotoUrl: null, dias: 1 },
            { miembroId: 3, nombre: 'Andrea Patiño Vélez', numero: '00201155', fotoUrl: null, dias: 3 },
            { miembroId: 4, nombre: 'Julián Restrepo', numero: '00200077', fotoUrl: null, dias: 5 },
          ]}
          ventasHoy={
            sinVentas
              ? { ventas: 0, monto: 0, ahorro: 0, pagina: paginar([], 1, POR_PAGINA_VENTAS_HOY) }
              : {
                  ventas: VENTAS_HOY.length,
                  monto: VENTAS_HOY.reduce((s, v) => s + v.valorFinal, 0),
                  ahorro: VENTAS_HOY.reduce((s, v) => s + v.valorDescuento, 0),
                  pagina: paginar(VENTAS_HOY, paginaVentas, POR_PAGINA_VENTAS_HOY),
                }
          }
          hrefVentasHoy={(n) => `/dev/shell?pv=${n}#ventas-hoy`}
          actividad={[
            { id: 1, quien: 'Ana Restrepo', que: 'Miembro registrado — plan Anual, $120000', miembro: 'Pedro Cano', cuando: 'Hace 12 min' },
            { id: 2, quien: 'Daniel Bulla', que: 'Membresía renovada — plan Anual, vence 2027-10-15', miembro: 'Laura Gil', cuando: 'Hace 3 h' },
            { id: 3, quien: 'admin@orum.co', que: 'Membresía renovada (cortesía) — plan Mensual, vence 2027-02-05', miembro: 'Marcela Cifuentes', cuando: 'Hace 3 h' },
          ]}
          resenas={
            rol === 'super_admin'
              ? {
                  total: 3,
                  recientes: [
                    { id: 1, comercioNombre: 'Dulces Momentos', estrellas: 2, autor: 'Ana Ruiz', mensaje: 'Tardaron casi una hora en atendernos y el descuento no lo quisieron aplicar.' },
                    { id: 2, comercioNombre: 'Bendito Brunch', estrellas: 3, autor: 'Pedro Cano', mensaje: 'Bien, pero el lugar estaba lleno.' },
                    { id: 3, comercioNombre: 'Café de prueba', estrellas: 1, autor: 'Laura Gil', mensaje: null },
                  ],
                }
              : undefined
          }
        />
      ) : (
      <>
      <PageHeader
        title="Vista previa del shell"
        description="Datos falsos. Cambia el rol o la sección para ver cómo se adaptan la barra de opciones y la barra inferior, y escribe en el buscador de arriba."
        actions={<Button icon={<Plus size={16} />}>Registrar miembro</Button>}
      />

      <Stack gap={7}>
        <Section title="Qué revisar aquí">
          <Grid min="260px">
            <Card>
              <Stack gap={2}>
                <Badge tone="gold" size="sm">
                  Navegación
                </Badge>
                <p className="muted">
                  Por debajo de 768px la barra de opciones deja paso a la barra inferior,
                  en la zona del pulgar, y la cuenta pasa a la hoja «Más».
                </p>
              </Stack>
            </Card>

            <Card>
              <Stack gap={2}>
                <Badge tone="gold" size="sm">
                  Indicador activo
                </Badge>
                <p className="muted">
                  Cambia la sección simulada: el filo dorado de la activa se desliza de una
                  opción a otra en vez de parpadear.
                </p>
              </Stack>
            </Card>

            <Card>
              <Stack gap={2}>
                <Badge tone="gold" size="sm">
                  Paleta ⌘K
                </Badge>
                <p className="muted">
                  Busca «maría», «juliana» o «0018». El estado de la membresía se ve en el
                  propio resultado, sin abrir la ficha.
                </p>
              </Stack>
            </Card>
          </Grid>
        </Section>

        <Section title="Contenido de ejemplo">
          <Grid min="280px">
            {MIEMBROS_FALSOS.map((m) => (
              <Card key={m.id} padding="none">
                <CardHeader
                  title={m.nombre}
                  subtitle={`Nº ${m.numeroMembresia} · CC ${m.cedula}`}
                />
                <CardBody>
                  <Stack direction="row" gap={2} align="center" wrap>
                    {m.estado && <StatusBadge estado={m.estado} />}
                    {m.estado && <VenceEn estado={m.estado} />}
                  </Stack>
                </CardBody>
              </Card>
            ))}
          </Grid>
        </Section>
      </Stack>
      </>
      )}
      </Stack>
    </AppShell>
  )
}
