import { requireRol } from '@/lib/auth/auth'
import { FormCard } from '@/components/ui/form-card'
import { PageHeader } from '@/components/ui/layout'
import { RenovarPorNumero } from './_components/renovar-por-numero'
import { planesParaRenovar } from './datos'

export const metadata = { title: 'Renovar membresía · ORUM' }

/*
  RENOVAR POR NÚMERO, a pantalla completa (un enlace directo o una recarga).
  Lo normal es que se abra ENCIMA: `@modal/(.)renovar`. Lo usan el empleado
  —su única forma de renovar desde el 04/12/2026— y el administrador.
*/
export default async function RenovarPage() {
  await requireRol('super_admin', 'empleado')
  const planes = await planesParaRenovar()
  return (
    <>
      <PageHeader
        title="Renovar membresía"
        description="Escribe el número del carnet, confirma a quién y registra el pago."
      />
      <FormCard>
        <RenovarPorNumero planes={planes} />
      </FormCard>
    </>
  )
}
