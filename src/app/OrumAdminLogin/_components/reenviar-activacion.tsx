'use client'

import { useTransition } from 'react'
import { MailPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MenuItem } from '@/components/ui/menu'
import { useToast } from '@/components/ui/toast'
import { reenviarActivacion } from '../reenviar-activacion-actions'
import { conRed } from '@/lib/shared/accion-segura'

/**
 * «Reenviar correo de activación» para una cuenta que aún no se ha activado.
 * Quien la use solo la pinta mientras haga falta (`necesitaActivacion`: sin
 * confirmar, o confirmada sin contraseña): una cuenta activada recupera la
 * contraseña por su cuenta y no necesita este correo.
 *
 * `boton` va en las fichas; `menu` es una fila del menú de acciones de una
 * lista. El resultado llega siempre como aviso: el menú se cierra al pulsar y
 * no hay dónde dejar un mensaje fijo.
 */
export function ReenviarActivacion({
  perfilId,
  variante = 'boton',
  tamano,
}: {
  perfilId: string
  variante?: 'boton' | 'menu'
  tamano?: 'sm' | 'md'
}) {
  const { toast } = useToast()
  const [pendiente, iniciar] = useTransition()

  function reenviar() {
    // Un segundo toque mientras va el primero no manda otro correo (anularía
    // el enlace del primero). El servidor también lo frena: `reenvioReciente`.
    if (pendiente) return
    iniciar(async () => {
      const r = await conRed(() => reenviarActivacion(perfilId))
      if (r.ok) {
        toast({
          title: 'Correo reenviado',
          description: `Enviamos un enlace nuevo a ${r.correo}. Vale ${r.horas} horas, y el enlace de un correo anterior deja de servir: que use el más reciente.`,
          tone: 'success',
        })
      } else if ('reciente' in r && r.reciente) {
        toast({ title: 'Ya se envió hace un momento', description: r.error, tone: 'info' })
      } else {
        toast({ title: 'No se pudo reenviar', description: r.error, tone: 'danger' })
      }
    })
  }

  if (variante === 'menu') {
    return (
      <MenuItem icon={<MailPlus size={16} />} onSelect={reenviar} disabled={pendiente}>
        Reenviar correo de activación
      </MenuItem>
    )
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size={tamano}
      icon={<MailPlus size={16} />}
      loading={pendiente}
      onClick={reenviar}
    >
      Reenviar correo de activación
    </Button>
  )
}
