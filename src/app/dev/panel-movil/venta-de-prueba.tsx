'use client'

import { ListaPromociones } from '@/app/comercios/(portal)/_components/lista-promociones'
import verificar from '@/app/comercios/(portal)/_components/verificar.module.css'
import { ConfirmarVentaForm } from '@/app/comercios/(portal)/_components/confirmar-venta-form'

/** «Tus promociones», la lista del lateral: con cifras cortas y largas. */
const LATERAL = [
  { titulo: 'Combo 3 mini burgers + Coca-Cola', tipoCodigo: 'monto_fijo', valor: 9100, precioSocio: 22900 },
  { titulo: 'Plan completo de entrenamiento', tipoCodigo: 'monto_fijo', valor: 250000, precioSocio: 1250000 },
  { titulo: 'Entrenamiento 1 a 1', tipoCodigo: 'monto_fijo', valor: 40000, precioSocio: 400000 },
  { titulo: 'Masaje de descarga premium', tipoCodigo: 'monto_fijo', valor: 40000, precioSocio: null },
  { titulo: 'Toda la carta', tipoCodigo: 'porcentaje', valor: 20, precioSocio: null },
] as const

/** El formulario de la caja con promociones de ejemplo. No registra nada. */
export function VentaDePrueba() {
  return (
    <>
      {/* La misma caja que la ventana del veredicto, con su ancho máximo. */}
      <div className={verificar.ventana} style={{ maxWidth: 520 }} data-ventana="">
        <div className={verificar.ventanaCuerpo} data-barra="">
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
            {
              id: 3,
              titulo: 'Plan completo de entrenamiento personalizado con masaje de descarga al mes',
              tipoCodigo: 'monto_fijo',
              valor: 250000,
              precioSocio: 1250000,
              disponibleHoy: true,
              diasTexto: null,
              restricciones: null,
            },
          ]}
          state={{}}
          formAction={() => {}}
          pending={false}
        />
        </div>
      </div>
      <div data-lateral>
        <ListaPromociones
          ahoraServidor="2026-12-13T20:00:00Z"
          promociones={LATERAL.map((p, i) => ({ ...p, id: i, diasSemana: null, franjas: null, restricciones: null }))}
        />
      </div>
    </>
  )
}
