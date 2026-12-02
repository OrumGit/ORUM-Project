'use client'

import { useState, type CSSProperties } from 'react'
import Image from 'next/image'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import estrella from '@/components/ui/marca/estrella.png'
import monograma from '@/components/ui/marca/monograma.png'
import orumDorado from '@/components/ui/marca/orum-dorado.png'
import estilos from './bienvenida-socio.module.css'

/*
  LA BIENVENIDA DEL SOCIO NUEVO  ·  (diseño aprobado el 23/11/2026)
  ---------------------------------------------------------------------------
  Al confirmarse el primer pago. La protagonista es la TARJETA del socio
  —blanca, con su sombra, sin borde—: la marca una sola vez, «Activa», el
  número de socio grande en la letra de la marca (cifras parejas) en dos
  bloques con un punto dorado en medio, el botón de copiar (solo el icono),
  el nombre y la vigencia, y al pie lo pagado y la próxima renovación.

  LA CELEBRACIÓN (23/11/2026: «quiero que sea muy sorprendente»). Se ve UNA
  vez en la vida del socio, así que aquí sí se deleita, en actos:
    1. Ignición: la estrella de ORUM nace girando en el centro, crece y se
       funde en el monograma, que aparece con un latido.
    2. Estallido: al fundirse, dos ondas doradas y un destello salen del
       logo, y una lluvia de confeti dorado —estrellas de ORUM, cintas y
       puntos— vuela hacia fuera y cae con gravedad.
    3. El titular entra palabra a palabra.
    4. El carnet llega volteándose desde abajo, como una tarjeta que se
       entrega, y se asienta.
    5. El número de socio RUEDA cifra a cifra, como un odómetro.
    6. «Activa» late, y un brillo dorado cruza el carnet.
  Todo es `transform`/`opacity`, decorativo (`aria-hidden`) y no hace
  esperar: los botones se pueden tocar desde el primer momento. Estado
  base = final: con movimiento reducido no hay confeti ni ondas y todo
  está en su sitio.
*/

export type DatosSocioNuevo = {
  nombre: string
  nombreCompleto: string
  numero: string
  plan: string
  vigenteHasta: string
  pagado: string
}

/** Un generador pseudoaleatorio con semilla y SOLO enteros (`Math.imul`): el
 *  confeti sale igual en el servidor y en el navegador, sin desajustes al
 *  hidratar. Las trayectorias las calcula CSS con `cos()`/`sin()`. */
function generador(semilla: number) {
  let a = semilla
  return (min: number, max: number) => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    const u = ((t ^ (t >>> 14)) >>> 0) % 10000
    return min + Math.round(((max - min) * u) / 10000)
  }
}

const COLORES = ['var(--gold-300)', 'var(--gold-400)', 'var(--gold-500)', 'var(--gold-600)']
const FORMAS = ['estrella', 'cinta', 'punto', 'cinta', 'punto'] as const
const TOTAL_CONFETI = 34

const CONFETI = (() => {
  const azar = generador(2311)
  return Array.from({ length: TOTAL_CONFETI }, (_, i) => {
    const forma = FORMAS[i % FORMAS.length]
    return {
      forma,
      estilo: {
        // En abanico alrededor del logo, con un poco de desorden.
        '--a': `${Math.round((i * 360) / TOTAL_CONFETI) + azar(-8, 8)}deg`,
        '--d': `${azar(120, 280)}px`,
        '--caida': `${azar(140, 300)}px`,
        '--giro': `${azar(-540, 540)}deg`,
        '--t': `${forma === 'estrella' ? azar(12, 20) : forma === 'cinta' ? azar(9, 14) : azar(5, 9)}px`,
        '--c': COLORES[azar(0, COLORES.length - 1)],
        '--dura': `${azar(1500, 2300)}ms`,
        '--retardo': `${azar(0, 140)}ms`,
      } as CSSProperties,
    }
  })
})()

const CHISPAS = [
  { clase: 'chispa1' },
  { clase: 'chispa2' },
  { clase: 'chispa3' },
  { clase: 'chispa4' },
] as const

export function BienvenidaSocio({ socio }: { socio: DatosSocioNuevo }) {
  const [copiado, setCopiado] = useState(false)
  const [sinCopiar, setSinCopiar] = useState(false)
  const bloques = [socio.numero.slice(0, 4), socio.numero.slice(4)].filter(Boolean)
  const palabras = ['Te', 'damos', 'la', 'bienvenida', 'a']

  // Solo dice «Copiado» si de verdad se copió: sin permiso del navegador (o en
  // una página sin HTTPS) lo dice y deja el número a la vista para copiarlo a mano.
  const copiar = async () => {
    try {
      if (!navigator.clipboard) throw new Error('sin portapapeles')
      await navigator.clipboard.writeText(socio.numero)
      setSinCopiar(false)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 1800)
    } catch {
      setCopiado(false)
      setSinCopiar(true)
    }
  }

  return (
    <div className={estilos.bienvenida}>
      <div className={estilos.marca} aria-hidden="true">
        <span className={estilos.halo} />
        <span className={estilos.destello} />
        <span className={`${estilos.onda} ${estilos.onda1}`} />
        <span className={`${estilos.onda} ${estilos.onda2}`} />
        {CHISPAS.map((c) => (
          <Image key={c.clase} className={`${estilos.chispa} ${estilos[c.clase]}`} src={estrella} alt="" />
        ))}
        <Image className={estilos.logo} src={monograma} alt="" priority />
        <Image className={estilos.estrellaSola} src={estrella} alt="" priority />
        <span className={estilos.fiesta}>
          {CONFETI.map((p, i) =>
            p.forma === 'estrella' ? (
              <Image key={i} className={`${estilos.particula} ${estilos.pEstrella}`} style={p.estilo} src={estrella} alt="" />
            ) : (
              <span
                key={i}
                className={`${estilos.particula} ${p.forma === 'cinta' ? estilos.pCinta : estilos.pPunto}`}
                style={p.estilo}
              />
            ),
          )}
        </span>
      </div>

      <div className={estilos.saludo}>
        <h1 className={estilos.titulo}>
          {palabras.map((p, i) => (
            <span key={p}>
              <span className={estilos.palabra} style={{ '--i': i } as CSSProperties}>
                {p}
              </span>{' '}
            </span>
          ))}
          <span className={estilos.palabra} style={{ '--i': palabras.length } as CSSProperties}>
            <em>ORUM</em>,
          </span>{' '}
          <span className={estilos.palabra} style={{ '--i': palabras.length + 1 } as CSSProperties}>
            {socio.nombre}
          </span>
        </h1>
        <p className={estilos.apoyo}>Tu pago se confirmó y tu membresía ya está activa.</p>
      </div>

      <section className={estilos.carnet} aria-label="Tu carnet de socio">
        <div className={estilos.carnetCabeza}>
          <Image className={estilos.membrete} src={orumDorado} alt="ORUM" />
          <span className={estilos.activa}>
            <span className={estilos.punto} aria-hidden="true" />
            Activa
          </span>
        </div>

        <div>
          <p className={estilos.etiqueta} id="etiqueta-numero">
            Número de socio
          </p>
          <div className={estilos.filaNumero}>
            <p className={estilos.numero} aria-labelledby="etiqueta-numero">
              <span className={estilos.oculto}>{bloques.join(' ')}</span>
              {bloques.map((b, i) => (
                <span key={i} className={estilos.grupoNumero} aria-hidden="true">
                  {i > 0 && <span className={estilos.separador} />}
                  <NumeroRodante cifras={b} desde={i * 4} />
                </span>
              ))}
            </p>
            <button
              type="button"
              className={estilos.copiar}
              data-hecho={copiado ? '' : undefined}
              onClick={copiar}
              aria-label={copiado ? 'Número de socio copiado' : 'Copiar el número de socio'}
              title={copiado ? 'Copiado' : 'Copiar el número de socio'}
            >
              {copiado ? (
                <Check key="hecho" className={estilos.iconoHecho} size={20} strokeWidth={2.4} aria-hidden="true" />
              ) : (
                <Copy size={20} strokeWidth={1.7} aria-hidden="true" />
              )}
            </button>
          </div>
          <p role="status" className={sinCopiar ? estilos.avisoCopia : estilos.oculto}>
            {copiado
              ? 'Número de socio copiado'
              : sinCopiar
                ? 'No pudimos copiarlo: mantén pulsado el número para copiarlo a mano.'
                : ''}
          </p>
        </div>

        <div className={estilos.titular}>
          <p className={estilos.nombre}>{socio.nombreCompleto}</p>
          <p className={estilos.vigencia}>
            {socio.plan}
            {socio.vigenteHasta && ` · vigente hasta el ${socio.vigenteHasta}`}
          </p>
        </div>

        <dl className={estilos.datos}>
          <div>
            <dt>Pagaste</dt>
            <dd>{socio.pagado}</dd>
          </div>
          <div>
            <dt>Próxima renovación</dt>
            <dd>{socio.vigenteHasta}</dd>
          </div>
        </dl>
      </section>

      <div className={estilos.acciones}>
        <Button href="/miembros/perfil" variant="brand" size="lg" pildora fullWidth>
          Ver mi carnet
        </Button>
        <Button href="/miembros" variant="secondary" size="lg" pildora fullWidth>
          Explorar comercios
        </Button>
      </div>
      <p className={estilos.nota}>
        Ya entraste a tu cuenta. La próxima vez, entra con tu correo o tu número de socio.
      </p>
    </div>
  )
}

const TIRA = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

/**
 * EL NÚMERO QUE RUEDA, como el monto del recibo de la caja: cada cifra es una
 * columna de un renglón con la tira de los diez dígitos dos veces; la tira
 * frena en la casilla `10 + cifra`, así todas dan al menos una vuelta (también
 * los ceros). Escalonadas de izquierda a derecha. Decorativo: el número lo
 * dice el texto oculto de al lado.
 */
function NumeroRodante({ cifras, desde }: { cifras: string; desde: number }) {
  return (
    <span className={estilos.cifras}>
      {[...cifras].map((c, i) => (
        <span key={i} className={estilos.columna}>
          <span className={estilos.medida}>{c}</span>
          <span
            className={estilos.tira}
            style={{ '--digito': Number(c) || 0, '--orden': desde + i } as CSSProperties}
          >
            {TIRA.map((d, j) => (
              <span key={j} className={estilos.digito}>
                {d}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  )
}
