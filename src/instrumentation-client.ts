import { alVaciarFormulario } from '@/lib/shared/accion-segura'
import { vigilarConexion } from '@/lib/shared/conexion'
import { anunciarNavegacion } from '@/lib/shared/navegacion'
import { originalDe } from '@/lib/imagenes/miniatura'

/*
  LO QUE SE PREPARA ANTES DE QUE LA PÁGINA ARRANQUE  ·  14/12/2026
  ---------------------------------------------------------------------------
  Next ejecuta este archivo antes de hidratar, en los cuatro portales. Poco y
  barato: son escuchadores. Cada pieza en su `try`: si una falla en un
  navegador raro, la página sigue.
*/

function intentar(pieza: () => void) {
  try {
    pieza()
  } catch (error) {
    console.error('[arranque]', error)
  }
}

intentar(vigilarConexion)

// Tras un fallo, React no vacía lo que la persona escribió.
intentar(() => document.addEventListener('reset', alVaciarFormulario, true))

// Si la foto reducida no llega, se pone la original.
intentar(() => {
  const reponer = (img: HTMLImageElement) => {
    const original = originalDe(img.currentSrc || img.src)
    if (!original) return
    img.removeAttribute('srcset')
    img.removeAttribute('sizes')
    img.src = original
  }
  document.addEventListener('error', (e) => e.target instanceof HTMLImageElement && reponer(e.target), true)
  // Las que fallaron antes de llegar aquí.
  for (const img of Array.from(document.images)) {
    if (img.complete && img.naturalWidth === 0 && img.currentSrc) reponer(img)
  }
})

export function onRouterTransitionStart(url: string) {
  anunciarNavegacion(url)
}
