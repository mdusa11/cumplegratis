// Texto de apoyo para las categorías con pocas promos: qué esperar, qué piden y en qué fijarse.

import type { QA } from "@/components/FaqList";
import { promos, type CategoryId } from "./promos";

/** Con menos de 2 promos la página queda accesible pero fuera de Google. */
export const isThinCategory = (c: CategoryId) => promos.filter((p) => p.category === c).length < 2;

type Guide = { title: string; body: string[]; faq: QA[] };

export const CATEGORY_GUIDE: Partial<Record<CategoryId, Guide>> = {
  cine: {
    title: "Cómo funciona en el *cine",
    body: [
      "En los cines el regalo de cumpleaños casi siempre está ligado al programa de lealtad: sin cuenta no hay promo. El registro es gratis en las cadenas grandes, pero tu fecha de nacimiento tiene que estar guardada antes de que llegue tu mes.",
      "Cinépolis ha dado 2x1 en boletos y en productos de dulcería durante todo el mes a los socios de Club Cinépolis, con exclusiones como salas VIP, 4DX e IMAX, premieres y preventas. La vigencia que publicó terminaba el 31 de diciembre de 2026, así que revisa su ficha antes de ir. Cinemex maneja un combo de cumpleaños: a precio especial en el nivel de entrada de Cinemex Loop y gratis en los niveles más altos.",
      "Fuera de las dos grandes, Citicinemas, en Culiacán, da un combo con entrada, palomitas y refresco a quien tiene su tarjeta CitiPremia. La entrada gratis de la Cineteca Nacional aparece en guías de la ciudad, pero no en su sitio oficial: por eso la marcamos «Sin confirmar».",
      "Un consejo práctico: el 2x1 rinde más los días en que el boleto es más caro. Si tu cine tiene un día con descuento general, compara, porque no suelen sumarse.",
    ],
    faq: [
      { q: "¿El cine es gratis el día de mi cumpleaños?", a: "En las cadenas grandes no hay una entrada gratis para todos. Lo habitual es un 2x1 o un combo a precio especial, y pide ser socio de su programa." },
      { q: "¿Puedo usar la promo en salas VIP o IMAX?", a: "En Cinépolis no: su promoción excluye VIP, 4DX e IMAX. En Cinemex el combo cambia de precio según el tipo de sala." },
      { q: "¿Con cuánta anticipación me registro?", a: "Hazlo antes de que empiece tu mes de cumpleaños. Si te registras con el mes ya iniciado, el beneficio puede no aparecer hasta el año siguiente." },
    ],
  },
  servicios: {
    title: "Bancos, apps y algo *más",
    body: [
      "Aquí el regalo no es un pastel: son puntos, descuentos o un servicio. Es la categoría donde más conviene leer la letra chica, porque varias opciones exigen pagar una membresía para recibir el beneficio.",
      "Las que no cuestan: BP te da puntos en tu primera carga del mes si tienes cuenta de BPme Rewards, y GreenSpa publica 15 % de descuento en todos sus servicios durante tu mes. HSBC da puntos dobles con su tarjeta Easy Points; sirve si ya la tienes, pero no es razón para sacar una tarjeta de crédito.",
      "Las que piden membresía: DiDi Club cuesta $69 al mes y en tu cumpleaños incluye 50 % en un viaje y 25 % en DiDi Food. LapiFan, de Laboratorios Lapi, cuesta $179 al año e incluye un check up con valor de $2,481. La membresía de Desértika Spa es mensual y el regalo son 100 puntos.",
      "Haz la resta antes de pagar: una membresía vale la pena si la ibas a usar de todos modos. En el caso de Raíces México, que es hospedaje, la promo cubre tu parte de la estancia si tu acompañante paga la tarifa completa, de domingo a jueves y con dos noches como mínimo.",
    ],
    faq: [
      { q: "¿Qué banco da regalo de cumpleaños en México?", a: "El que tenemos confirmado es HSBC, con puntos dobles durante tu mes en la tarjeta de crédito Easy Points. Si tu banco te da algo y no está aquí, avísanos y lo verificamos." },
      { q: "¿Conviene pagar una membresía por el regalo de cumpleaños?", a: "Solo si usarías el servicio el resto del año. Compara el costo de la membresía contra lo que vale el regalo y revisa si se renueva sola." },
      { q: "¿Hay algo gratis sin membresía?", a: "Los puntos de BPme Rewards y el descuento de GreenSpa no piden pagar membresía." },
    ],
  },
  viajes: {
    title: "Viajar en tu *cumpleaños",
    body: [
      "Los hoteles y agencias rara vez regalan una noche. Lo común es una tarifa especial, un cupón o un detalle durante la estancia, y casi siempre hay que ser socio de su programa, que suele ser gratis.",
      "PriceTravel tiene un cupón para hoteles y paquetes si reservas durante tu mes, con compra mínima de $5,000 en hotel o $10,000 en paquete y sin meses sin intereses. Brisas Rewards ofrece a sus socios una Tarifa de Cumpleaños para una estancia en tu mes, con fechas bloqueadas. RIU Class anuncia una sorpresa para sus socios, pero no publica en qué consiste.",
      "Ninguna de las tres dice de cuánto es el ahorro. Por eso recomendamos cotizar dos veces: primero sin cupón y luego con él, en la misma fecha y habitación. Compara también con el precio directo del hotel antes de pagar.",
      "En aerolíneas, algunos usuarios de Viva reportan un cupón por correo en su mes. La aerolínea no publica las condiciones, así que lo dejamos como «Sin confirmar».",
    ],
    faq: [
      { q: "¿Qué hoteles regalan algo en tu cumpleaños?", a: "Los programas de Brisas (Las Brisas y Galería Plaza) y RIU lo anuncian para sus socios. Además, varios restaurantes de hotel invitan el desayuno o la comida al cumpleañero sin que te hospedes: están en la categoría de restaurantes." },
      { q: "¿Hay vuelos gratis por cumpleaños?", a: "No conocemos ninguna aerolínea en México que regale un vuelo de cumpleaños. Desconfía de los mensajes que lo prometen a cambio de tus datos o de un pago." },
      { q: "¿Tengo que viajar en mi cumpleaños o basta con reservar?", a: "Depende: PriceTravel pide reservar durante tu mes; la tarifa de Brisas es para hospedarte dentro de tu mes." },
    ],
  },
  tecnologia: {
    title: "Pocas, pero *útiles",
    body: [
      "Las tiendas de tecnología casi no dan regalos de cumpleaños en México. La que lo ha publicado con reglas claras es Xiaomi: un cupón de 15 % en productos participantes de su tienda en línea, desde $500 de compra y con un tope de $2,000 de descuento.",
      "Sus términos cubrían del 1 de enero al 31 de diciembre de 2026. Si la marca los renueva, su ficha vuelve a la lista con la nueva fecha. Para recibirlo hay que tener una Cuenta Mi con la fecha de nacimiento registrada antes de que empiece tu mes.",
      "Si buscas un equipo y no hay promo vigente, revisa las tiendas departamentales: algunas dan descuento de cumpleaños. Pregunta antes si aplica en electrónica.",
    ],
    faq: [
      { q: "¿Xiaomi da descuento de cumpleaños?", a: "Publicó un cupón de 15 % en mi.com para 2026, con tope de $2,000. Abre su ficha para ver si ya confirmamos la vigencia actual." },
      { q: "¿Samsung regala algo en tu cumpleaños?", a: "No encontramos una promoción de cumpleaños publicada por Samsung en México. Si ves una, mándanos el enlace y la revisamos." },
    ],
  },
  mascotas: {
    title: "El cumple es de tu *mascota",
    body: [
      "En esta categoría quien cumple años no eres tú. Petco regala una galleta el día del cumpleaños de tu mascota si la tienes registrada en su app, sin costo.",
      "Crea el perfil de tu perro o gato con su fecha de nacimiento y preséntalo en tienda ese mismo día. Si lo adoptaste y no sabes cuándo nació, puedes usar la fecha de adopción o la que calculó tu veterinario.",
      "Si tu mascota come dieta especial o tiene alergias, pregunta los ingredientes antes de dársela.",
    ],
    faq: [
      { q: "¿Petco me da algo por mi cumpleaños?", a: "La promoción es para el cumpleaños de la mascota, no del dueño." },
      { q: "¿Conoces otra tienda de mascotas con regalo?", a: "Por ahora solo tenemos confirmada la de Petco. Si tu veterinaria o estética festeja a sus pacientes, cuéntanos y la agregamos." },
    ],
  },
};
