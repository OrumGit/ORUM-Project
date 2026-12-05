'use client'

import type { ReactNode } from 'react'
import { Overlay } from '@/components/ui/overlay'

/** La ventana de renovar tal cual la abre la gemela de `@modal`, siempre abierta. */
export function VentanaPrevia({
  grande,
  children,
}: {
  grande: boolean
  children: ReactNode
}) {
  return (
    <Overlay
      open
      onClose={() => {}}
      title="Renueva tu membresía"
      width="520px"
      detent={grande ? 'large' : 'medium'}
    >
      {children}
    </Overlay>
  )
}
