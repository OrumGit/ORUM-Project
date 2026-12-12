'use client'

import { fijarSinVerDePrueba } from '@/components/avisos/bandeja-estado'

/**
 * Solo para `/dev/avisos`: fija el número de la campana ANTES de que la
 * cabecera lo lea (va delante de ella en el árbol) y evita que se pregunte al
 * servidor, que sin sesión mandaría a la entrada.
 */
export function PreviaSinVer({ n }: { n: number }) {
  fijarSinVerDePrueba(n)
  return null
}
