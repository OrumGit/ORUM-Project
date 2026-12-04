import { requireRol } from '@/lib/auth/auth'
import { OverlayRuta } from '@/components/shell/overlay-ruta'
import { RenovarPorNumero } from '@/app/OrumAdminLogin/renovar/_components/renovar-por-numero'
import { planesParaRenovar } from '@/app/OrumAdminLogin/renovar/datos'

/**
 * Renovar por número, interceptado: abre encima de donde se estaba.
 * `detent="medium"`: son dos campos y cabe sin pantalla completa.
 */
export default async function RenovarInterceptado() {
  await requireRol('super_admin', 'empleado')
  const planes = await planesParaRenovar()
  return (
    <OverlayRuta
      title="Renovar membresía"
      description="Con el número del carnet."
      width="520px"
      detent="medium"
    >
      <RenovarPorNumero planes={planes} enVentana />
    </OverlayRuta>
  )
}
