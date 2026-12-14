'use client'

import { useFormStatus } from 'react-dom'
import { Button, type ButtonProps } from './button'

/**
 * El botón de un `<form action={…}>` directo (sin `useActionState`): gira
 * mientras el servidor contesta. Sin esto, «Cerrar sesión» o «Retirar del
 * club» se quedaban quietos tras el toque (14/12/2026).
 *
 * El formulario lleva `data-directo`: sin conexión no se envía y el aviso
 * insiste, en vez de acabar en la pantalla de error (`AvisoConexion`).
 */
export function BotonEnviar(props: Extract<ButtonProps, { href?: undefined }>) {
  const { pending } = useFormStatus()
  return <Button {...props} type="submit" loading={pending || props.loading} />
}
