'use client'

import { useCallback } from 'react'
import { FormularioCambiarContrasena } from '@/components/auth/formulario-cambiar-contrasena'
import { useToast } from '@/components/ui/toast'
import { cambiarPassword } from '../../actions'

/** «Mi contraseña» del panel: el formulario compartido, con su acción y un toast al guardar. */
export function PasswordForm() {
  const { toast } = useToast()
  const alGuardar = useCallback(
    () =>
      toast({
        tone: 'success',
        title: 'Contraseña actualizada',
        description: 'Úsala la próxima vez que inicies sesión.',
      }),
    [toast],
  )
  return <FormularioCambiarContrasena accion={cambiarPassword} alGuardar={alGuardar} />
}
