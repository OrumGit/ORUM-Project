import { OverlayRuta } from '@/components/shell/overlay-ruta'
import { ContenidoRenovar } from '@/app/miembros/(portal)/renovar/_components/contenido-renovar'
import { cargarRenovar } from '@/app/miembros/(portal)/renovar/_components/datos'

/**
 * Gemela interceptada de `/miembros/renovar`: «Renovar mi membresía» del pie
 * y el aviso del carnet la abren ENCIMA, sin salir de donde se estaba.
 * Mientras no se puede renovar es solo un aviso: hoja a media altura.
 */
export default async function RenovarInterceptado() {
  const datos = await cargarRenovar()
  return (
    <OverlayRuta
      title="Renueva tu membresía"
      width="520px"
      detent={datos.ventana.puedeRenovar ? 'large' : 'medium'}
    >
      <ContenidoRenovar datos={datos} />
    </OverlayRuta>
  )
}
