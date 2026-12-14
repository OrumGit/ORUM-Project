import Image from 'next/image'
import { ArrowRight, Compass } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { HREF_UNETE } from './anclas'
import { EstrellaOrum } from '@/components/ui/marca/marca'
import { ENTRADA, retardoEntrada } from '@/lib/shared/revelado'
import fotoHero from '@/components/ui/marca/foto-hero.webp'
import escaparate from '../escaparate.module.css'
import estilos from './hero-publico.module.css'

/*
  EL HÉROE  ·  la guía de marca del cliente, literal
  ---------------------------------------------------------------------------
  Fotografía oscura a sangre, velo horizontal para que el texto se lea, la
  cabecera montada encima y un titular en Playfair Display con el acento en
  cursiva de oro pálido. Dos acciones en píldora: el alta, en oro, y el
  directorio, en contorno.

  LA FOTOGRAFÍA ES DE LA MARCA, fija: la socia en el café con su tarjeta
  ORUM, entregada por el cliente. Antes salía la portada del primer comercio
  del catálogo, y eso ponía en la primera pantalla lo que cada comercio
  hubiera subido (una etiqueta de producto, por ejemplo). Las portadas de
  los comercios siguen en el carrusel de «Qué es ORUM» y en los destacados.

  Import estático con `next/image`: Next conoce su tamaño (no hay salto de
  maquetación), la sirve en el ancho que pide cada pantalla y trae un
  desenfoque de respaldo mientras carga. `preload` porque es la imagen más
  grande de la primera pantalla: el LCP.

  «Únete a ORUM» NO abre WhatsApp: baja a los planes. Quien llega a la
  portada todavía no sabe cuánto cuesta, y mandarlo a un chat antes de ver el
  precio es pedirle que pregunte lo que la página ya podía decirle.

  Server Component: cero JavaScript.
*/

/*
  Sin el enlace «Ya eres socio. Ir a mi portal» (retirado el 09/10/2026: al
  propietario no le gustaba). El socio entra por «Iniciar sesión», en la
  cabecera. Con él se fue la lectura del perfil en la portada: ya nada de
  esta página depende de quién la mira.
*/
export function HeroPublico() {
  return (
    <section
      id="inicio"
      className={[escaparate.franja, estilos.hero].join(' ')}
      aria-labelledby="titulo-hero"
    >
      {/*
        `alt=""`: la foto es ambiente, no información —el titular dice lo que
        hay que saber—, y describirla antes del `h1` desordenaría la lectura.
      */}
      <Image
        className={estilos.foto}
        src={fotoHero}
        alt=""
        fill
        sizes="100vw"
        quality={80}
        placeholder="blur"
        preload
      />
      <div className={estilos.velo} aria-hidden="true" />

      {/*
        El ornamento vertical de la guía: destello, lema, filo y punto. Solo
        en escritorio, donde hay margen derecho que ocupar; en móvil el lema
        viaja en la insignia de encima del titular. Decorativo, porque el
        mismo texto ya es legible en la insignia.
      */}
      <div className={estilos.ornamento} aria-hidden="true">
        {/* La entrada va en cada pieza y no en `.ornamento`: el contenedor se
            centra con `translate`, y la animación se lo pisaría. */}
        <span className={[estilos.ornamentoDestello, ENTRADA].join(' ')} style={retardoEntrada(6)}>
          <EstrellaOrum tono="plata" className={estilos.estrellaOrnamento} />
        </span>
        <span className={[estilos.ornamentoTexto, ENTRADA].join(' ')} style={retardoEntrada(7)}>
          Apoya lo local. Te da más.
        </span>
        <span className={[estilos.ornamentoFilo, ENTRADA].join(' ')} style={retardoEntrada(8)} />
        <span className={[estilos.ornamentoPunto, ENTRADA].join(' ')} style={retardoEntrada(9)} />
      </div>

      <div className={[estilos.contenido, escaparate.sobreFoto].join(' ')}>
        <p className={[estilos.insignia, ENTRADA].join(' ')} style={retardoEntrada(1)}>
          <EstrellaOrum tono="plata" className={estilos.estrellaInsignia} />
          Apoya lo local · Te da más
        </p>

        <h1
          id="titulo-hero"
          className={[estilos.titular, ENTRADA].join(' ')}
          style={retardoEntrada(2)}
        >
          Descubre lo mejor <br className={estilos.salto} />
          de <em className={estilos.acento}>tu ciudad</em>
        </h1>

        <p className={[estilos.lede, ENTRADA].join(' ')} style={retardoEntrada(3)}>
          Una red de valor que conecta personas con los mejores comercios y experiencias
          locales.
        </p>

        {/* En el envoltorio y no en los botones: fijaría su `translate` y dejarían
            de levantarse al apuntarlos. */}
        <div className={[estilos.acciones, ENTRADA].join(' ')} style={retardoEntrada(4)}>
          <Button href={HREF_UNETE} variant="brand" size="lg" pildora>
            Únete a ORUM
            <ArrowRight size={16} aria-hidden="true" className={escaparate.flecha} />
          </Button>
          <Button
            href="/explorar"
            // Lo más pulsado de la portada: llega entero antes del toque.
            prefetch
            variant="secondary"
            size="lg"
            pildora
            icon={<Compass size={16} aria-hidden="true" className={estilos.iconoAncho} />}
          >
            Descubre comercios
          </Button>
        </div>
      </div>
    </section>
  )
}
