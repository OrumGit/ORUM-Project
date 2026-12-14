'use client'

import { useEffect } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/feedback'

/** Frontera de error del Portal Público (14/12/2026): la cabecera y el pie siguen. */
export default function PublicoError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error('[público] error no controlado:', error)
  }, [error])

  return (
    <ErrorState
      title="No pudimos cargar esta página"
      description="Puede ser algo pasajero de la conexión. Vuelve a intentarlo."
      detail={error.digest ? `Referencia: ${error.digest}` : undefined}
      actions={
        <Button onClick={retry} variant="brand" size="lg" pildora icon={<RotateCcw size={17} />}>
          Reintentar
        </Button>
      }
    />
  )
}
