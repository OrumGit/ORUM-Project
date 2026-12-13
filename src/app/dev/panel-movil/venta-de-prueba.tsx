'use client'

import { ConfirmarVentaForm } from '@/app/comercios/(portal)/_components/confirmar-venta-form'

/** El formulario de la caja con promociones de ejemplo. No registra nada. */
export function VentaDePrueba() {
  return (
    <ConfirmarVentaForm
      miembroId={0}
      membresiaId={null}
      numeroMembresia="0000"
      metodo="numero"
      sucursales={[{ id: 1, nombre: 'Sede centro' }]}
      promociones={[
        {
          id: 1,
          titulo: 'Combo 3 mini burgers + Coca-Cola',
          tipoCodigo: 'monto_fijo',
          valor: 9100,
          precioSocio: 22900,
          disponibleHoy: true,
          diasTexto: null,
          restricciones: 'No acumulable con otras promociones.',
        },
        {
          id: 2,
          titulo: 'Masaje de descarga premium',
          tipoCodigo: 'monto_fijo',
          valor: 40000,
          disponibleHoy: true,
          diasTexto: null,
          restricciones: null,
        },
      ]}
      state={{}}
      formAction={() => {}}
      pending={false}
    />
  )
}
