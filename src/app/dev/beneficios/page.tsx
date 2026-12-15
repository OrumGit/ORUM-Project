import { formatearBeneficio } from '@/lib/comercios/beneficios-formato'
import { notFound } from 'next/navigation'
import { FichaComercio, type SedeFicha } from '@/components/comercios/ficha-comercio'
import { BeneficiosSocio, type BeneficioSocio } from '@/components/comercios/beneficios-socio'
import fotoMarca from '@/components/ui/marca/foto-hero.webp'
import { hoyISO } from '@/lib/shared/fecha'
import { PromocionForm } from '@/app/OrumAdminLogin/comercios/[id]/promociones/_components/promocion-form'
import { cuandoUsarlo, normalizarFranjas } from '@/lib/comercios/franjas-promocion'
import type { DiaHorario } from '@/lib/comercios/horario'
import portal from '@/app/miembros/(portal)/portal.module.css'
import estilos from '../horarios/horarios.module.css'

export const metadata = {
  title: 'Vista previa de beneficios · ORUM',
}

/**
 * La ficha del socio con beneficios que valen en ciertas horas, y el editor
 * de franjas del panel, con datos FALSOS y solo en desarrollo. Las pantallas
 * reales exigen sesión de socio o de administrador; esta no.
 *
 * Por defecto, los datos imitan a Coraje: dos turnos martes y miércoles y
 * otros dos el fin de semana. `?caso=iguales` (todos los días lo mismo: sin
 * tira), `?caso=ocho` (ocho beneficios), `?caso=largo` (textos larguísimos),
 * `?caso=precio` (un precio final y un descuento), `?caso=dias` (días
 * sin beneficio en la tira), `?caso=vacio`, `?caso=simple` (uno sin «Ver más»). `?fotos=0` a `8` cambia cuántas fotos tiene la galería.
 * `?portal=publico`: la del Portal Público, con todos a la vez y sin tira.
 */

const fila = (
  dia: number,
  abre: string | null,
  cierra: string | null,
  almuerzo: [string, string] | null = null,
): DiaHorario => ({ dia, abre, cierra, almuerzoDesde: almuerzo?.[0] ?? null, almuerzoHasta: almuerzo?.[1] ?? null })

const HORARIO: DiaHorario[] = [
  ...[1, 2, 3, 4, 5, 6].map((d) => fila(d, '08:00', '22:00', ['11:00', '15:30'])),
  fila(7, '08:00', '21:00', ['11:00', '15:30']),
  fila(8, '09:00', '20:00'),
]

const FRANJAS = normalizarFranjas([
  { dias: [2, 3], desde: '08:00', hasta: '09:30' },
  { dias: [2, 3], desde: '18:00', hasta: '19:00' },
  { dias: [6, 7], desde: '08:00', hasta: '09:00' },
  { dias: [6, 7], desde: '19:00', hasta: '20:00' },
])

type Datos = Partial<BeneficioSocio> & Pick<BeneficioSocio, 'valor'>
let siguiente = 1
const beneficio = ({ dias = null, franjas = null, ...resto }: Datos): BeneficioSocio => ({
  id: siguiente++,
  tipo: 'porcentaje',
  asunto: '',
  descripcion: null,
  restricciones: null,
  inicio: null,
  fin: null,
  ...resto,
  dias,
  franjas,
  cuando: cuandoUsarlo(dias, franjas),
})

const NO_ACUMULABLE = 'No acumulable con otras promociones.'

const BENEFICIOS: BeneficioSocio[] = [
  beneficio({
    valor: '10% de descuento',
    asunto: 'Toda la carta',
    dias: [2, 3, 6, 7],
    franjas: FRANJAS,
    restricciones:
      'No aplica para domicilios.\nNo acumulable con otras promociones.\nEl beneficio no aplica sobre consumo de terceros cuyo pago no esté a cargo del miembro ORUM.',
  }),
  beneficio({
    valor: '10% de descuento',
    asunto: 'Brunch',
    dias: [2, 3, 4],
    restricciones: 'Incluye a todos los integrantes de la mesa.',
  }),
  beneficio({
    tipo: 'regalo',
    valor: 'Regalo',
    asunto: 'Bebida GRATIS',
    descripcion: 'Por cada desayuno consumido te obsequiamos tu bebida.',
    dias: [1, 2, 3, 4, 5, 6],
    restricciones: 'Aplica en todas las bebidas de la carta. Solo para la persona que tiene la membresía.',
  }),
]

const TODOS = [1, 2, 3, 4, 5, 6, 7]
const DIARIA = normalizarFranjas([{ dias: TODOS, desde: '17:00', hasta: '20:00' }])

const CASOS: Record<string, { nombre: string; beneficios: BeneficioSocio[]; horario: DiaHorario[] }> = {
  iguales: {
    nombre: 'Barangus',
    horario: [],
    beneficios: ['20% de descuento', '2x1', 'Regalo'].map((valor, i) =>
      beneficio({ valor, asunto: ['Carnes a la parrilla', 'Cócteles', 'Postre'][i], franjas: DIARIA, restricciones: NO_ACUMULABLE }),
    ),
  },
  ocho: {
    nombre: 'Comercio de ejemplo',
    horario: HORARIO,
    beneficios: TODOS.concat(8).map((n) =>
      beneficio({
        valor: n % 3 === 0 ? '2x1' : `${n * 5}% de descuento`,
        asunto: `Producto número ${n}`,
        descripcion: 'Escoge el que más te provoque.',
        dias: n % 2 === 0 ? null : [1, 3, 5, 6],
        restricciones: NO_ACUMULABLE,
      }),
    ),
  },
  precio: {
    nombre: 'Mundo Alitas',
    horario: HORARIO,
    beneficios: [
      beneficio({
        tipo: 'monto_fijo',
        valor: formatearBeneficio('monto_fijo', 9100, 22900),
        asunto: 'Combo 3 mini burgers + Coca-Cola',
        descripcion: 'Precio normal $32.000.',
        restricciones: NO_ACUMULABLE,
      }),
      beneficio({
        tipo: 'monto_fijo',
        valor: formatearBeneficio('monto_fijo', 40000),
        asunto: 'Masaje de descarga premium',
        restricciones: 'Con cita previa.',
      }),
    ],
  },
  largo: {
    nombre: 'Restaurante y Centro de Bienestar La Casa de los Abuelos',
    horario: HORARIO,
    beneficios: [
      beneficio({
        tipo: 'monto_fijo',
        valor: '$125.000 de descuento',
        asunto:
          'Combo familiar de alitas originales con papas rústicas, cuatro salsas de la casa, ensalada fresca y dos litros de limonada de coco',
        descripcion: 'Para cuatro personas. Precio normal $320.000. Como socio pagas $195.000.',
        restricciones: `${NO_ACUMULABLE}\nAplica únicamente en el punto de venta principal y con reserva previa de al menos un día.`,
      }),
      beneficio({
        valor: '30% de descuento',
        asunto: 'Valoración, limpieza profunda, hidratación y masaje relajante de espalda con aceites esenciales',
        dias: [1, 2, 3, 4, 5],
        franjas: normalizarFranjas([{ dias: [1, 2, 3, 4, 5], desde: '11:30', hasta: '15:00' }]),
        restricciones: 'Con cita previa.',
      }),
    ],
  },
  dias: {
    nombre: 'Café de los martes',
    horario: HORARIO,
    beneficios: [
      beneficio({ valor: '10% de descuento', asunto: 'Toda la carta', dias: [2, 3, 6, 7], restricciones: NO_ACUMULABLE }),
    ],
  },
  vacio: { nombre: 'Comercio sin beneficios', horario: HORARIO, beneficios: [] },
  // Sin descripción ni condiciones: en el Portal Público no lleva «Ver más».
  simple: {
    nombre: 'Comercio sencillo',
    horario: HORARIO,
    beneficios: [
      beneficio({ valor: '15% de descuento', asunto: 'En toda la tienda, incluidos los productos de temporada y los de la vitrina principal del local', dias: [1, 2, 3, 4, 5] }),
      beneficio({ valor: '2x1', asunto: 'Cócteles', restricciones: NO_ACUMULABLE, franjas: DIARIA }),
    ],
  },
}

export default async function VistaPreviaBeneficios({
  searchParams,
}: {
  searchParams: Promise<{ caso?: string; fotos?: string; portal?: string }>
}) {
  if (process.env.NODE_ENV === 'production') notFound()

  const { caso = '', fotos = '7', portal: cual = '' } = await searchParams
  const publico = cual === 'publico'
  const { nombre, beneficios, horario } = CASOS[caso] ?? {
    nombre: 'Coraje',
    beneficios: BENEFICIOS,
    horario: HORARIO,
  }

  const sedes: SedeFicha[] = [
    {
      id: 1,
      nombre: 'Sede principal',
      direccion: 'Cra 23 # 30a - 17',
      ciudadNombre: 'Tuluá',
      telefono: '3001325756',
      horario,
    },
  ]

  return (
    <div className={`${estilos.pagina} ${estilos.ancha}`}>
      <section className={estilos.bloque}>
        <h2 className={estilos.titulo}>Ficha del socio</h2>
        <div className={portal.portal} data-theme="light">
          <FichaComercio
            nombre={nombre}
            detalle="Gastronomía (Cafés) · Tuluá"
            logoUrl={null}
            portadaUrl={fotoMarca.src}
            sedes={sedes}
            descripcion="Coraje Coffee Co. es un café restaurante en Tuluá que combina café de especialidad, desayunos, brunch y platos fuertes."
            fotos={Array.from({ length: Number(fotos) || 0 }, (_, i) => ({
              url: `${fotoMarca.src}?foto=${i}`,
              alt: `Foto ${i + 1}`,
            }))}
            beneficio={
              <BeneficiosSocio
                todos={publico}
                titulo={publico ? 'Beneficios para socios' : 'Tus beneficios'}
                beneficios={beneficios}
                horarios={[horario]}
                fecha={hoyISO()}
                vacio="Este aliado no tiene beneficios vigentes hoy. En cuanto publique uno, aparecerá aquí."
              />
            }
          />
        </div>
      </section>

      <section className={estilos.bloque}>
        <h2 className={estilos.titulo}>Editor de la promoción (panel)</h2>
        <div className={`${portal.portal} ${estilos.formulario}`} data-theme="light">
          <PromocionForm
            comercioId={1}
            tipos={[
              { id: 1, codigo: 'porcentaje', nombre: 'Porcentaje' },
              { id: 4, codigo: 'regalo', nombre: 'Regalo' },
            ]}
            promocion={{
              id: 1,
              titulo: 'Toda la carta',
              descripcion: null,
              tipo_beneficio_id: 1,
              valor: 10,
              fecha_inicio: null,
              fecha_fin: null,
              dias_semana: [2, 3, 6, 7],
              restricciones: 'No aplica para domicilios.',
              franjas_horarias: FRANJAS,
            }}
          />
        </div>
      </section>
    </div>
  )
}
