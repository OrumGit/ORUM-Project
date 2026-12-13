/*
  LOS MENSAJES PROPIOS DE CADA BENEFICIO  ·  09/12/2026
  ---------------------------------------------------------------------------
  Los textos de la sección 4 del plan (`docs/plan-notificaciones-diarias.md`),
  uno por promoción, por su `id`. Se escribieron leyendo cada comercio y cada
  beneficio tal como estaban en la base ese día.

  `segun` es cómo estaba el beneficio al escribir el mensaje (tipo, valor,
  días y franjas). Si el administrador lo cambia en el panel, el mensaje
  podría mentir («20% de lunes a jueves» cuando ya es 10% todos los días):
  `mensajeVigente` lo compara y, si no coincide, el aviso usa una plantilla
  estándar (`mensajes.ts`), que se arma con los datos de hoy. Para reescribir
  uno, cambia su texto y su `segun` a la vez.

  Un beneficio NUEVO no necesita estar aquí: usa la plantilla estándar.
*/

import type { FranjaPromocion } from '../comercios/franjas-promocion'

export type MensajePropio = {
  titulo: string
  cuerpo: string
  segun: {
    tipo: string
    valor: number | null
    dias: number[] | null
    franjas: FranjaPromocion[] | null
  }
  /** Salud, odontología, el auditorio: como mucho una vez al mes por socio. */
  frecuenciaBaja?: true
}

/**
 * Beneficios que NUNCA van en un aviso:
 *  · 26 — la mimosa de cumpleaños de Bendito Brunch: la ficha del socio no
 *    guarda su fecha de nacimiento.
 *  · 85 — el chocolate caliente de Mundo Alitas «en momento de lluvia»: no
 *    sabemos si llueve en Tuluá.
 */
export const PROMOCIONES_SIN_AVISO: ReadonlySet<number> = new Set([26, 85])

export const MENSAJES_PROPIOS: Readonly<Record<number, MensajePropio>> = {
  20: {
    // La Casa de Alana · 10% de descuento en toda la carta
    titulo: "🍟 Mientras ellos juegan…",
    cuerpo: "…tú disfrutas 10% de descuento en toda la carta de La Casa de Alana.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  21: {
    // La Casa de Alana · 2x1 en entradas
    titulo: "🧸 Plan con los peques: 2x1",
    cuerpo: "Entradas 2x1 en La Casa de Alana. Un lugar seguro para que jueguen sin parar.",
    segun: {"tipo": "dos_por_uno", "valor": null, "dias": null, "franjas": null},
  },
  22: {
    // La Casa de Alana · 50% de descuento en entrada
    titulo: "🎈 Entrada a mitad de precio",
    cuerpo: "Hoy los niños entran con 50% de descuento a La Casa de Alana. ¡A jugar!",
    segun: {"tipo": "porcentaje", "valor": 50, "dias": null, "franjas": null},
  },
  27: {
    // Bendito Brunch · 10% de descuento en brunch
    titulo: "🥞 Brunch con 10% menos",
    cuerpo: "Hoy hasta las 12:00 m. tu brunch en Bendito Brunch tiene 10% de descuento. Hay planes que no se posponen.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": [2, 3, 4], "franjas": [{"dias": [2, 3, 4], "desde": "07:00", "hasta": "12:00"}]},
  },
  28: {
    // A bordo By Ale · 5% Descuento en tus viajes
    titulo: "✈️ ¿Y si este año sí viajas?",
    cuerpo: "A bordo By Ale arma tu viaje a la medida y, por ser ORUM, te da 5% de descuento. Agenda tu cita.",
    segun: {"tipo": "porcentaje", "valor": 5, "dias": null, "franjas": null},
  },
  29: {
    // Anthali Spa - Wellness Therapy · 20% de descuento
    titulo: "💆 Tu espalda te lo está pidiendo",
    cuerpo: "Masaje terapéutico, de relajación, deportivo o head spa con 20% de descuento en Anthali Spa. Regálate una hora.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": null, "franjas": null},
  },
  30: {
    // Bendito Brunch · Bebida GRATIS
    titulo: "☕ Tu desayuno trae bebida gratis",
    cuerpo: "Desayuna hoy en Bendito Brunch, hasta las 12:00 m., y la bebida es un regalo.",
    segun: {"tipo": "regalo", "valor": null, "dias": [1, 2, 3, 4, 5, 6], "franjas": [{"dias": [1, 2, 3, 4, 5, 6], "desde": "07:00", "hasta": "12:00"}]},
  },
  31: {
    // Bien Estar "Naturalmente Saludable" · 10% de descuento en compras
    titulo: "🥓 Jamón artesanal, sin culpas",
    cuerpo: "Jamones y salchichas naturales de Bien Estar con hasta 15% de descuento. Tu nevera lo agradece.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  32: {
    // Bien Estar "Naturalmente Saludable" · 15% de descuento en compras
    titulo: "🥓 Jamón artesanal, sin culpas",
    cuerpo: "Jamones y salchichas naturales de Bien Estar con hasta 15% de descuento. Tu nevera lo agradece.",
    segun: {"tipo": "porcentaje", "valor": 15, "dias": null, "franjas": null},
  },
  33: {
    // Casta Lácteos · 20% de descuento en compras
    titulo: "🧀 Lácteos que sí te caen bien",
    cuerpo: "Derivados artesanales aptos para intolerantes a la lactosa, con 20% de descuento en Casta Lácteos.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": null, "franjas": null},
  },
  34: {
    // Cata Comont | Asesoría de Imagen · 10% de descuento en asesorías presenciales
    titulo: "👗 Descubre los colores que te favorecen",
    cuerpo: "Asesoría de imagen presencial con Cata Comont: colorimetría, silueta y estilo con 10% de descuento.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  35: {
    // Cata Comont | Asesoría de Imagen · 15% de descuento en asesorías virtuales
    titulo: "💻 Tu estilo, desde casa",
    cuerpo: "Asesoría virtual con 15% de descuento y una guía digital de estilo de regalo. Cata Comont te espera.",
    segun: {"tipo": "porcentaje", "valor": 15, "dias": null, "franjas": null},
  },
  36: {
    // Centro de negocios Café Real · 10% de descuento en alquiler del auditorio
    titulo: "🎤 ¿Tienes un evento en mente?",
    cuerpo: "Alquila el auditorio de Café Real con 10% de descuento por ser ORUM.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
    frecuenciaBaja: true,
  },
  37: {
    // Centro de negocios Café Real · 10% de descuento en toda la carta
    titulo: "☕ Tu oficina de hoy: Café Real",
    cuerpo: "Café, coworking y 10% de descuento en toda la carta, todo el día.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  38: {
    // Coquette Store · 10% de descuento
    titulo: "🛍️ Viernes de estrenar",
    cuerpo: "Solo hoy viernes: 10% de descuento en Coquette Store. El look del fin de semana te está esperando.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": [5], "franjas": null},
  },
  39: {
    // Coraje · 10% de descuento en toda la carta
    titulo: "☕ Hora ORUM en Coraje",
    cuerpo: "Café de especialidad, brunch y platos fuertes con 10% de descuento. Mira el horario antes de salir.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": [2, 3, 6, 7], "franjas": [{"dias": [2, 3], "desde": "08:00", "hasta": "09:30"}, {"dias": [2, 3], "desde": "18:00", "hasta": "19:00"}, {"dias": [6, 7], "desde": "08:00", "hasta": "09:00"}, {"dias": [6, 7], "desde": "19:00", "hasta": "20:00"}]},
  },
  40: {
    // Dresalgadophoto · 10% de descuento
    titulo: "📸 Recuerdos que valen la pena",
    cuerpo: "Sesiones de fotos familiares y de eventos con 10% de descuento en Dresalgadophoto. Agenda la tuya.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  41: {
    // Dulces Momentos · 2x1 en bebidas a base de café
    titulo: "☕☕ 2x1 en café esta tarde",
    cuerpo: "Hoy de 3:00 a 8:00 p. m. en Dulces Momentos: bebidas de café 2x1. Invita a alguien.",
    segun: {"tipo": "dos_por_uno", "valor": null, "dias": [2, 3], "franjas": [{"dias": [2, 3], "desde": "15:00", "hasta": "20:00"}]},
  },
  42: {
    // Magic Cakes · 2x1 en bebidas a base de café
    titulo: "🎂☕ 2x1 en café, con postre",
    cuerpo: "Hoy de 3:00 a 9:00 p. m. en Magic Cakes: bebidas de café 2x1. La torta la eliges tú.",
    segun: {"tipo": "dos_por_uno", "valor": null, "dias": [2, 3], "franjas": [{"dias": [2, 3], "desde": "15:00", "hasta": "21:00"}]},
  },
  43: {
    // Greeco · 10% de descuento en tu compra
    titulo: "🍦 Helado que te cuida",
    cuerpo: "Yogur griego con proteína, sin azúcar añadida y con 10% de descuento en Greeco.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  44: {
    // Greeco · Upgrade gratuito
    titulo: "🍦 Pide mediano, llévate grande",
    cuerpo: "En Greeco tu helado pasa de M a L sin costo. Porque más siempre es mejor.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": null},
  },
  45: {
    // Jugosos · 20% de descuento en toda la carta
    titulo: "🥤 Jugo + empanada = 20% menos",
    cuerpo: "Limonadas, granizados, aborrajados y deditos con 20% de descuento hoy en Jugosos.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": null},
  },
  46: {
    // Mundo Alitas · 10% de descuento
    titulo: "🍗 Alitas con 10% menos",
    cuerpo: "Hoy de 6:00 a 8:00 p. m. en Mundo Alitas: 10% en compras desde $50.000.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": [1, 2, 3], "franjas": null},
  },
  47: {
    // Mundo Alitas · 2x1 en jugos naturales
    titulo: "🍹 Jugos naturales 2x1",
    cuerpo: "Este fin de semana en Mundo Alitas: jugos naturales 2x1, en agua o en leche.",
    segun: {"tipo": "regalo", "valor": null, "dias": [6, 7], "franjas": null},
  },
  48: {
    // La Barra Fusión LAB. 360 · 20% de descuento en toda la carta
    titulo: "🥗 Comer sano, pagar menos",
    cuerpo: "Hoy en La Barra Fusión LAB. 360: comida saludable con 20% de descuento en toda la carta.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": null},
  },
  49: {
    // Lash Room · 15% de descuento en todos los servicios
    titulo: "✨ Mirada de impacto",
    cuerpo: "Pestañas pelo a pelo, cejas, depilación y más con 15% de descuento en Lash Room.",
    segun: {"tipo": "porcentaje", "valor": 15, "dias": null, "franjas": null},
  },
  50: {
    // Pecado Heladeria · 20% de descuento en toda la carta
    titulo: "🍨 Un pecado que vale la pena",
    cuerpo: "Hoy tienes 20% en toda la carta de Pecado Heladería. Date el gusto.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": null},
  },
  51: {
    // Mache · 15% de descuento en compras
    titulo: "🛒 Lleva dos, ahorra 15%",
    cuerpo: "En Mache, comprando dos productos o más tienes 15% de descuento.",
    segun: {"tipo": "porcentaje", "valor": 15, "dias": null, "franjas": null},
  },
  52: {
    // Tártaro Street Food · 20% de descuento en toda la carta
    titulo: "🔥 Asados y bumangues con 20% menos",
    cuerpo: "Hoy en Tártaro Street Food: 20% en toda la carta.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": null},
  },
  53: {
    // Tony Nails Spa · 20% de descuento en todos los servicios
    titulo: "💅 Uñas nuevas, 20% menos",
    cuerpo: "Hoy en Tony Nails Spa tienes 20% en todos los servicios. Solo lunes y miércoles.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 3], "franjas": null},
  },
  54: {
    // Steak House Company · 20% de descuento en todos los productos de la carta
    titulo: "🥩 Parrilla con 20% menos",
    cuerpo: "Hoy en Steak House Company tienes 20% en todos los productos de la carta.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": null},
  },
  55: {
    // Spicy Tacos Shop · 20% de descuento
    titulo: "🌮 Tacos con 20% menos",
    cuerpo: "De lunes a viernes, 20% de descuento en Spicy Tacos Shop. ¡Que pique rico!",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4, 5], "franjas": null},
  },
  56: {
    // Sagrado Femenino / DOULA Katherine Marín · 10% de descuento en servicio individual
    titulo: "🤍 Un espacio para ti",
    cuerpo: "Terapias y acompañamiento con 10% de descuento con Sagrado Femenino, Doula Katherine Marín.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
    frecuenciaBaja: true,
  },
  57: {
    // Sagrado Femenino / DOULA Katherine Marín · 1 Sesión gratuita en acompañamiento Doula
    titulo: "🤰 Sesión de acompañamiento gratis",
    cuerpo: "Si esperas un bebé, Sagrado Femenino te regala una sesión de acompañamiento Doula.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": null},
    frecuenciaBaja: true,
  },
  58: {
    // Barra Calibre 4040 CafeBar · 10% de descuento en toda la carta
    titulo: "🍸 Hoy se brinda con descuento",
    cuerpo: "En Barra Calibre 4040 tienes 10% en toda la carta. El plan de la noche ya está resuelto.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  59: {
    // Café Santa Maria · 10% de descuento en toda la carta
    titulo: "🧇 Waffle + café = 10% menos",
    cuerpo: "La tarde pide algo dulce: en Café Santa María tienes 10% en toda la carta.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  60: {
    // Casa Blanca · 10% de descuento en toda la carta
    titulo: "☕ Trabaja, come y ahorra",
    cuerpo: "Desayuno, almuerzo, tardeo o cena en Casa Blanca con 10% de descuento. Y si llevas el portátil, hay coworking.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  61: {
    // JUAN CABAL | Fisioterapia y Rendimiento Físico · Masaje de descarga premium
    titulo: "💪 Masaje de descarga a $110.000",
    cuerpo: "Tus músculos lo piden: masaje de descarga premium en Juan Cabal a $110.000 (antes $150.000).",
    segun: {"tipo": "monto_fijo", "valor": 40000, "dias": null, "franjas": null},
  },
  62: {
    // JUAN CABAL | Fisioterapia y Rendimiento Físico · Entrenamiento personalizado semi privado
    titulo: "🏋️ 4 semanas de entreno a $220.000",
    cuerpo: "Entrenamiento semiprivado (máximo 3 personas) en Juan Cabal: primer ciclo a $220.000, antes $260.000.",
    segun: {"tipo": "monto_fijo", "valor": 40000, "dias": null, "franjas": null},
  },
  63: {
    // Koko y Menta · 10% de descuento en toda la carta
    titulo: "🥤 Smoothie a la vista",
    cuerpo: "Smoothies, sándwiches y jugos con 10% de descuento en Koko y Menta. Fresco y rápido.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  64: {
    // La Frida Coffee · 10% de descuento en toda la carta
    titulo: "☕ Tardeo en La Frida",
    cuerpo: "Desayuno, tardeo o un rato de coworking con 10% de descuento en toda la carta.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  65: {
    // Calibre 40 · 10% de descuento en toda la carta
    titulo: "🥂 Noche de Calibre 40",
    cuerpo: "Buen ambiente y 10% de descuento en toda la carta por ser ORUM. ¿Quién se apunta?",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  66: {
    // Consultorio Odontologico Dra Erika Lozano R · 15% de descuento en todos los tratamientos
    titulo: "😁 Tu salud oral, con descuento",
    cuerpo: "15% en tratamientos de odontología general y especializada con la Dra. Erika Lozano.",
    segun: {"tipo": "porcentaje", "valor": 15, "dias": null, "franjas": null},
    frecuenciaBaja: true,
  },
  67: {
    // Dónde Pipe Tulua · 20% de descuento en toda la carta
    titulo: "🌭 Hoy se come donde Pipe",
    cuerpo: "20% de descuento en toda la carta de Dónde Pipe, de lunes a jueves. Hoy aplica.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": null},
  },
  68: {
    // Absurdo Sport Bar · 20% de descuento en toda la carta
    titulo: "⚽ Partido + 20% menos",
    cuerpo: "Hoy en Absurdo Sport Bar tienes 20% en toda la carta. Arma el plan con los amigos y que ruede el balón.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": null},
  },
  69: {
    // Smash Burger Company · 20% de descuento en toda la carta
    titulo: "🍔 Smash time: 20% menos",
    cuerpo: "Hoy en Smash Burger Company tienes 20% en toda la carta.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": null},
  },
  70: {
    // Isabella Mendoza Experiencia Capilar · 15% de descuento en todos los servicios
    titulo: "💇‍♀️ Hoy es día de consentir tu cabello",
    cuerpo: "15% en todos los servicios de Isabella Mendoza Experiencia Capilar. Solo de lunes a miércoles.",
    segun: {"tipo": "porcentaje", "valor": 15, "dias": [1, 2, 3], "franjas": null},
  },
  71: {
    // Armor Tech · 20 % de descuento
    titulo: "📱 Tu celular merece cariño",
    cuerpo: "Cases, vidrios y más accesorios con 20% de descuento en Armor Tech.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": null, "franjas": null},
  },
  72: {
    // Armor Tech · Gratis 2 vidrios
    titulo: "🎁 2 vidrios templados gratis",
    cuerpo: "Llévate 2 cases premium en Armor Tech y los 2 vidrios para tu pantalla van de regalo.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": null},
  },
  74: {
    // Ohana Sushi Bowl · 20% de descuento en toda la carta
    titulo: "🍣 Sushi con 20% menos",
    cuerpo: "Hoy de 12:00 m. a 10:00 p. m., 20% en toda la carta de Ohana Sushi Bowl.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": [{"dias": [1, 2, 3, 4], "desde": "12:00", "hasta": "22:00"}]},
  },
  75: {
    // Tu maleta y mas · 20% de descuento en todas las compras
    titulo: "🎒 Listo para el próximo viaje",
    cuerpo: "Maletas, morrales y papelería con 20% de descuento en Tu maleta y más.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": null, "franjas": null},
  },
  76: {
    // La Anfitriona · Entrada gratis
    titulo: "🍲 Almuerzo con entrada gratis",
    cuerpo: "Hoy almuerza en La Anfitriona y la entrada corre por su cuenta.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": null},
  },
  77: {
    // Solo Cejas Tulua · 10% de descuento en depilación
    titulo: "✨ Cejas perfectas, 10% menos",
    cuerpo: "Depilación facial y corporal con 10% de descuento en Solo Cejas. Solo de lunes a miércoles.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": [1, 2, 3], "franjas": null},
  },
  78: {
    // La Provoleta · 10% de descuento en cortes de carne
    titulo: "🥩 Cortes premium, 10% menos",
    cuerpo: "Carnes importadas premium con 10% de descuento en cortes. Hoy aplica.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": [1, 2, 3], "franjas": null},
  },
  79: {
    // La Provoleta · Obsequio de entrada PROVOLETA
    titulo: "🧀 La provoleta, de regalo",
    cuerpo: "Hoy en La Provoleta, por compras desde $150.000, la entrada de provoleta es cortesía de la casa.",
    segun: {"tipo": "regalo", "valor": null, "dias": [1, 2, 3], "franjas": null},
  },
  80: {
    // Artesana 43 · 20% de descuento
    titulo: "🍕 Masa artesanal, 20% menos",
    cuerpo: "Hoy en Artesana 43 tu pizza sale con 20% de descuento. Ingredientes de verdad, horno de verdad.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": null},
  },
  81: {
    // Benavides Dental-Care · 20% de descuento en el primer pago
    titulo: "😁 La sonrisa que quieres, más cerca",
    cuerpo: "Odontología estética en Benavides Dental-Care con 20% de descuento en tu primer pago. Pide tu cita.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": null, "franjas": null},
    frecuenciaBaja: true,
  },
  82: {
    // Chickenz co. · 20% de descuento
    titulo: "🍗 Antojo de tenders",
    cuerpo: "Alitas, tenders y hamburguesas de pollo estilo americano con 20% de descuento en Chickenz co.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": null, "franjas": null},
  },
  83: {
    // Matysam Hotel S.A.S. · 50% de descuento
    titulo: "🏕️ Glamping a mitad de precio",
    cuerpo: "Desconéctate en Matysam Hotel con 50% de descuento entre semana o el domingo. Reserva tu noche.",
    segun: {"tipo": "porcentaje", "valor": 50, "dias": [1, 2, 3, 4, 5, 7], "franjas": null},
  },
  84: {
    // Mundo Alitas · 2x1 en capuchino
    titulo: "☕ Capuchino 2x1",
    cuerpo: "Sábado y domingo en Mundo Alitas: capuchino 2x1. Ideal para la tarde.",
    segun: {"tipo": "dos_por_uno", "valor": null, "dias": [6, 7], "franjas": null},
  },
  86: {
    // Hunger co. · 20% de descuento en toda la carta
    titulo: "🍔 Comida rápida, versión gourmet",
    cuerpo: "Hoy en Hunger co. tienes 20% en toda la carta. El antojo, con estilo.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": null},
  },
  87: {
    // JUAN CABAL | Fisioterapia y Rendimiento Físico · Entrenamiento privado 1a1 5 días a la semana
    titulo: "🔥 Plan completo 1 a 1 a $400.000",
    cuerpo: "5 días de entreno privado, plan de alimentación y un masaje de descarga al mes en Juan Cabal.",
    segun: {"tipo": "monto_fijo", "valor": 60000, "dias": null, "franjas": null},
  },
  88: {
    // JUAN CABAL | Fisioterapia y Rendimiento Físico · Entrenamiento privado 1a1 3 días a la semana.
    titulo: "🏋️ Tu entrenador, solo para ti",
    cuerpo: "Entrenamiento privado 1 a 1, 3 días por semana, a $320.000 por ser ORUM. Empieza esta semana.",
    segun: {"tipo": "monto_fijo", "valor": 40000, "dias": null, "franjas": null},
  },
  89: {
    // Lake Park · 15% de descuento en toda la carta
    titulo: "🌳 Plan en Lake Park",
    cuerpo: "Hoy tienes 15% de descuento en toda la carta de Lake Park. Solo martes y miércoles.",
    segun: {"tipo": "porcentaje", "valor": 15, "dias": [2, 3], "franjas": null},
  },
  90: {
    // Luxury Nails Spa · 20% de descuento
    titulo: "💅 Hoy toca uñas",
    cuerpo: "Manicura o pedicura, tradicional o semipermanente, con 20% de descuento en Luxury Nails Spa. Solo lunes y miércoles.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 3], "franjas": null},
  },
  91: {
    // Restaurante Yerbabuena · 20% de descuento
    titulo: "🌿 Almuerzo en Yerbabuena",
    cuerpo: "Hoy tienes 20% de descuento en Restaurante Yerbabuena. Solo de lunes a miércoles.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3], "franjas": null},
  },
  92: {
    // The bang · Papitas gratis
    titulo: "🍟 Las papitas van por la casa",
    cuerpo: "Pide cualquier hamburguesa en The Bang y las papitas son gratis.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": null},
  },
  93: {
    // Wings Lab. · 20% de descuento en toda la carta
    titulo: "🍗 Alitas, burgers y 20% menos",
    cuerpo: "Hoy en Wings Lab. tienes 20% en toda la carta.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": null},
  },
  94: {
    // Woman Boutique · 10% de descuento en toda la tienda
    titulo: "👗 Estrena con 10% menos",
    cuerpo: "Hoy en Woman Boutique: 10% en toda la tienda de ropa americana. Solo martes y miércoles.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": [2, 3], "franjas": null},
  },
  95: {
    // The Pizza company · 20% de descuento en toda la carta
    titulo: "🍕 Pizza con 20% menos",
    cuerpo: "Hoy en The Pizza Company tienes 20% en toda la carta.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": null},
  },
  96: {
    // La Perreria · 20% De descuento en toda la carta
    titulo: "🌭 Perro caliente con 20% menos",
    cuerpo: "Hoy en La Perrería tienes 20% en toda la carta. El antojo no espera.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1, 2, 3, 4], "franjas": null},
  },
  97: {
    // Barangus Artesanal Burger · Bebida gratis!
    titulo: "🍔 La bebida corre por su cuenta",
    cuerpo: "De 5:00 a 8:00 p. m., compra cualquier producto en Barangus y la bebida es gratis.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": [{"dias": [1, 2, 3, 4, 5, 6, 7], "desde": "17:00", "hasta": "20:00"}]},
  },
  98: {
    // Barangus Artesanal Burger · Compra un producto y el segundo a mitad de precio
    titulo: "🍔🍔 La segunda a mitad de precio",
    cuerpo: "Hoy de 5:00 a 8:00 p. m. en Barangus: pide una y la segunda sale a mitad de precio. Trae compañía.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": [{"dias": [1, 2, 3, 4, 5, 6, 7], "desde": "17:00", "hasta": "20:00"}]},
  },
  99: {
    // Barangus Artesanal Burger · Compra 3 productos y el 4 es GRATIS!
    titulo: "🍔 Pide 3, la cuarta es gratis",
    cuerpo: "Plan de grupo en Barangus: de 5:00 a 8:00 p. m. compras 3 productos y el cuarto va por la casa.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": [{"dias": [1, 2, 3, 4, 5, 6, 7], "desde": "17:00", "hasta": "20:00"}]},
  },
  100: {
    // JDR Autos · 10% de descuento en alquiler de vehiculo
    titulo: "🚗 ¿Escapada a la vista?",
    cuerpo: "Alquila carro por días, semanas o meses en JDR Autos con 10% de descuento.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  101: {
    // Juggers · Bebida GRATIS!
    titulo: "🥤 Bebida gratis en Juggers",
    cuerpo: "De 5:00 a 8:00 p. m., compra cualquier producto y la bebida es un regalo.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": [{"dias": [1, 2, 3, 4, 5, 6, 7], "desde": "17:00", "hasta": "20:00"}]},
  },
  102: {
    // Juggers · Compra un producto y el segundo es a mitad de precio
    titulo: "🍔 El segundo a mitad de precio",
    cuerpo: "Hoy de 5:00 a 8:00 p. m. en Juggers: compras uno y el segundo sale a mitad de precio.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": [{"dias": [1, 2, 3, 4, 5, 6, 7], "desde": "17:00", "hasta": "20:00"}]},
  },
  103: {
    // Juggers · Compra 3 productos y el 4 es gratis
    titulo: "🍟 Pide 3 y el cuarto es gratis",
    cuerpo: "Para el combo con amigos: en Juggers, de 5:00 a 8:00 p. m., el cuarto producto va por la casa.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": [{"dias": [1, 2, 3, 4, 5, 6, 7], "desde": "17:00", "hasta": "20:00"}]},
  },
  104: {
    // Hawái Fresqueria · Topping gratis!
    titulo: "🍨 Topping doble, mismo precio",
    cuerpo: "Pide tu helado con topping en Hawái Fresquería y el segundo topping va de cortesía.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": null},
  },
  105: {
    // Hawái Fresqueria · Helado de 6oz GRATIS!
    titulo: "🍦 Helado gratis con tu malteada",
    cuerpo: "Compra una malteada, una bebida o algo de comer en Hawái Fresquería y llévate un helado de 6 oz gratis.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": null},
  },
  106: {
    // Vanidosas Spa · 20% de descuento en todos los servicios
    titulo: "💆‍♀️ Lunes de consentirte",
    cuerpo: "Solo hoy lunes: 20% en todos los servicios de Vanidosas Spa. Faciales, cejas, láser y más.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": [1], "franjas": null},
  },
  107: {
    // Consultorio Odontologico Dra Erika Lozano R · 50% de descuento en higiene oral
    titulo: "🦷 Limpieza dental a mitad de precio",
    cuerpo: "Higiene oral con 50% de descuento con la Dra. Erika Lozano. Agenda antes de que se llene.",
    segun: {"tipo": "porcentaje", "valor": 50, "dias": null, "franjas": null},
    frecuenciaBaja: true,
  },
  108: {
    // Consultorio Odontologico Dra Erika Lozano R · 20% de descuento en blanqueamiento
    titulo: "✨ Blanquea tu sonrisa",
    cuerpo: "Blanqueamiento dental con 20% de descuento para socios ORUM. Pide tu cita con la Dra. Erika Lozano.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": null, "franjas": null},
    frecuenciaBaja: true,
  },
  109: {
    // Mundo Alitas · Gratis un día en nuestro cooworking
    titulo: "💻 Un día de coworking gratis",
    cuerpo: "Trabaja hoy desde Mundo Alitas: el coworking te sale gratis por ser ORUM.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": null},
  },
  110: {
    // Farfala Sport · 20% de descuento en mensualidad
    titulo: "🤸 Muévete con 20% menos",
    cuerpo: "Fuerza, flexibilidad y expresión artística en Farfala Sport. Tu mensualidad con 20% de descuento.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": null, "franjas": null},
  },
  111: {
    // Farfala Sport · 20% de descuento
    titulo: "🤸 Muévete con 20% menos",
    cuerpo: "Fuerza, flexibilidad y expresión artística en Farfala Sport. Tu mensualidad con 20% de descuento.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": null, "franjas": null},
  },
  112: {
    // El Capricho Cabalgatas Ecológicas · 20% de descuento
    titulo: "🐴 Plan de fin de semana: cabalgata",
    cuerpo: "Miradores, lagos y bosques en El Capricho, con 20% de descuento. Mínimo 2 personas: ¿a quién invitas?",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": null, "franjas": null},
  },
  113: {
    // Leben Estetica · Gratis 5 sesiones en planes corporales
    titulo: "💫 5 sesiones corporales gratis",
    cuerpo: "Con tu plan corporal en Leben Estética recibes 5 sesiones de regalo.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": null},
  },
  114: {
    // Leben Estetica · Gratis 5 sesiones de depilación con laser
    titulo: "✨ 5 sesiones de láser gratis",
    cuerpo: "Leben Estética te regala 5 sesiones de depilación láser en paquetes superiores a $699.900.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": null},
  },
  115: {
    // MT Beauty SAS Madre Tierra Bylaroro · 20% de descuento
    titulo: "🌿 Tu cabello, al natural",
    cuerpo: "Productos de cuidado capilar de Madre Tierra con 20% de descuento para socios ORUM.",
    segun: {"tipo": "porcentaje", "valor": 20, "dias": null, "franjas": null},
  },
  116: {
    // Kapricho · 15% de descuento en la carta
    titulo: "🍽️ Date un Kapricho",
    cuerpo: "Hoy tienes 15% de descuento en la carta de Kapricho. Te lo mereces.",
    segun: {"tipo": "porcentaje", "valor": 15, "dias": [1, 2, 3, 4], "franjas": null},
  },
  117: {
    // La Fritanguería · 15% de descuento en la carta
    titulo: "🥩 Antojo de fritanga",
    cuerpo: "Hoy en La Fritanguería tienes 15% de descuento en la carta. Llega con hambre.",
    segun: {"tipo": "porcentaje", "valor": 15, "dias": [1, 2, 3, 4], "franjas": null},
  },
  118: {
    // Mystica Pizzeria · 15% de descuento en la carta
    titulo: "🍕 Noche de pizza",
    cuerpo: "Hoy en Mystica Pizzería tienes 15% de descuento en la carta. ¿Mitad y mitad?",
    segun: {"tipo": "porcentaje", "valor": 15, "dias": [1, 2, 3, 4], "franjas": null},
  },
  119: {
    // La Barca · 2x1 en bebidas naturales
    titulo: "🌮 Comida mexicana y bebidas 2x1",
    cuerpo: "Hoy en La Barca: 2x1 en bebidas naturales para acompañar la mejor cocina mexicana artesanal.",
    segun: {"tipo": "dos_por_uno", "valor": null, "dias": [2, 3, 4], "franjas": null},
  },
  120: {
    // La Barca · 10% de descuento en la carta
    titulo: "🌮 Fin de semana mexicano",
    cuerpo: "Viernes, sábado y domingo con 10% de descuento en la carta de La Barca. ¡Ándale!",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": [5, 6, 7], "franjas": null},
  },
  121: {
    // Vivo aventura · 15% de descuento en entrada
    titulo: "🎢 Aventura con 15% menos",
    cuerpo: "Hoy la entrada a Vivo Aventura tiene 15% de descuento. Plan perfecto para los niños.",
    segun: {"tipo": "porcentaje", "valor": 15, "dias": [1, 2, 3, 4], "franjas": null},
  },
  122: {
    // Oliva Pizza Garden · 2x1 en limonada de vino y sangrias
    titulo: "🍷 Sangría 2x1",
    cuerpo: "Hoy en Oliva Pizza Garden: limonada de vino y sangría 2x1. La pizza, por tu cuenta 😉",
    segun: {"tipo": "dos_por_uno", "valor": null, "dias": [2, 3, 4], "franjas": null},
  },
  123: {
    // Oliva Pizza Garden · 10% de descuento en la carta
    titulo: "🍕 La mejor pizza de Tuluá, 10% menos",
    cuerpo: "Viernes a domingo, 10% en la carta de Oliva Pizza Garden.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": [5, 6, 7], "franjas": null},
  },
  124: {
    // Mundo Alitas · 3 mini burger + Cocacola x 22.900
    titulo: "🍔 3 mini burgers + Coca-Cola x $22.900",
    cuerpo: "Combo de fin de semana en Mundo Alitas a $22.900 (antes $32.000).",
    segun: {"tipo": "monto_fijo", "valor": 9100, "dias": [6, 7], "franjas": null},
  },
  126: {
    // NewApple · Bono regalo x 30.000
    titulo: "🎁 $30.000 para tu tecnología",
    cuerpo: "NewApple te da un bono de $30.000 por compras mayores a $30.000. Úsalo en el producto que quieras.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": null},
  },
  127: {
    // Fun Bakery · Caja 3 galletas x 31.000
    titulo: "🍪 3 galletas de autor x $31.000",
    cuerpo: "La caja de 3 galletas de Fun Bakery sale a $31.000 (antes $35.000). Para compartir… o no.",
    segun: {"tipo": "monto_fijo", "valor": 4000, "dias": null, "franjas": null},
  },
  128: {
    // Fun Bakery · 10% descuento en bebidas
    titulo: "🥤 Algo para acompañar tu galleta",
    cuerpo: "10% en bebidas en Fun Bakery. Galleta + bebida = tarde resuelta.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": null, "franjas": null},
  },
  129: {
    // Kitchen Republic · 10% de descuento en almuerzo
    titulo: "🍽️ Almuerzo de autor con 10% menos",
    cuerpo: "Hoy de 12:00 m. a 5:00 p. m. tu almuerzo en Kitchen Republic tiene 10% de descuento.",
    segun: {"tipo": "porcentaje", "valor": 10, "dias": [1, 2, 3, 4, 5, 6], "franjas": [{"dias": [1, 2, 3, 4, 5, 6], "desde": "12:00", "hasta": "17:00"}]},
  },
  130: {
    // Kitchen Republic · Gratis entrada de la casa
    titulo: "🥗 La entrada va por la casa",
    cuerpo: "Pide una botella de licor en Kitchen Republic y la entrada de la casa va gratis.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": null},
  },
  131: {
    // Kitchen Republic · Paga 2 y lleva 3 postres
    titulo: "🍰 Paga 2 postres, llévate 3",
    cuerpo: "Cierra con broche de oro en Kitchen Republic: el tercer postre va por cuenta de la casa.",
    segun: {"tipo": "regalo", "valor": null, "dias": null, "franjas": null},
  },
}
