import { RenovarEnEspera, RenovarMembresia } from '../../_components/renovar-membresia'
import type { DatosRenovar } from './datos'
import estilos from '../../_components/renovar-membresia.module.css'

/** Lo de dentro de la ventana: esperar, elegir plan y pagar, o el aviso sin planes. */
export function ContenidoRenovar({ datos }: { datos: DatosRenovar }) {
  if (!datos.ventana.puedeRenovar) {
    return <RenovarEnEspera abreEl={datos.ventana.abreEl} finVigente={datos.finVigente} hoy={datos.hoy} />
  }
  if (datos.planes.length === 0) {
    return (
      <p className={estilos.explicacion}>
        Ahora mismo no hay planes para renovar desde aquí. Escríbenos por WhatsApp y te ayudamos.
      </p>
    )
  }
  return (
    <RenovarMembresia
      planes={datos.planes}
      planActualId={datos.planActualId}
      finVigente={datos.finVigente}
      hoy={datos.hoy}
    />
  )
}
