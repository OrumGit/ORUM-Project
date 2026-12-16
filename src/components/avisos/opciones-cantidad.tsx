import { Radio } from '@/components/ui/toggle'
import { CANTIDADES, type CantidadAvisos } from '@/lib/avisos/tramos'
import estilos from './avisos.module.css'

/*
  «¿CUÁNTOS AL DÍA?»  ·  2, 3, 5, 8 o 10 (14/12/2026; el 2, por defecto y
  primero, desde el 16/12)
  La misma elección en la tarjeta del Inicio y en «Ajustes de avisos». Es un
  máximo: si a una hora no hay ningún beneficio disponible, ese aviso no sale.
*/
export function OpcionesCantidad({
  name,
  valor,
  onCambio,
}: {
  name: string
  valor: CantidadAvisos
  onCambio: (c: CantidadAvisos) => void
}) {
  return (
    <fieldset className={estilos.opciones}>
      <legend className={estilos.leyenda}>¿Cuántos al día, como máximo?</legend>
      {CANTIDADES.map((c) => (
        <Radio key={c} name={name} label={`${c}`} checked={valor === c} onChange={() => onCambio(c)} />
      ))}
    </fieldset>
  )
}
