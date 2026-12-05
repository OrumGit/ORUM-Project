import { TituloSeccion } from '@/components/ui/titulo-seccion'
import { ContenidoRenovar } from './_components/contenido-renovar'
import { cargarRenovar } from './_components/datos'
import estilos from './renovar.module.css'

export const metadata = { title: 'Renovar mi membresía · ORUM' }

/**
 * Pantalla completa: a donde se llega por enlace directo (el correo de
 * «tu membresía vence pronto») o al recargar. Desde el pie del portal y el
 * aviso del carnet, la gemela de `@modal` la intercepta y la abre encima.
 */
export default async function RenovarPage() {
  const datos = await cargarRenovar()
  return (
    <div className={estilos.pantalla}>
      <header className={estilos.encabezado}>
        <TituloSeccion como="h1" texto="Renueva tu membresía" tamano="bloque" />
        <p className={estilos.lede}>Elige tu plan y paga en un momento.</p>
      </header>
      <ContenidoRenovar datos={datos} />
    </div>
  )
}
