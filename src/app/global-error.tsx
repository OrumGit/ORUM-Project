'use client'

import './globals.css'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/feedback'
import styles from './miembros/error.module.css'

/** Si falla hasta el layout raíz. Sustituye al documento entero (14/12/2026). */
export default function ErrorGlobal({ error }: { error: Error & { digest?: string } }) {
  return (
    <html lang="es-CO" data-theme="light">
      <body>
        <div className={styles.marco}>
          <ErrorState
            title="No pudimos abrir ORUM"
            description="Puede ser algo pasajero de la conexión. Vuelve a intentarlo."
            detail={error.digest ? `Referencia: ${error.digest}` : undefined}
            actions={
              <Button onClick={() => location.reload()} size="lg" pildora>
                Reintentar
              </Button>
            }
          />
        </div>
      </body>
    </html>
  )
}
