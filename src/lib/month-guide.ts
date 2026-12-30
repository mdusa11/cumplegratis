// Contenido propio de cada página /cumpleanos/[mes]: fechas del calendario, promos que no aplican en ellas y una selección por mes.

import { byProminence, promos, type Promo } from "./promos";
import type { QA } from "@/components/FaqList";

export type KeyDate = { label: string; name: string; official?: true };

const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const NAMES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fmt = (d: Date) => `${WEEKDAYS[d.getDay()]} ${d.getDate()} de ${NAMES[d.getMonth()]}`;

/** Enésimo día de la semana del mes (n desde 1): los puentes de febrero, marzo y noviembre caen en lunes por ley. */
const nth = (year: number, m: number, weekday: number, n: number) => {
  const first = new Date(year, m - 1, 1).getDay();
  return new Date(year, m - 1, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7);
};

/** Domingo de Pascua (calendario gregoriano, algoritmo de Meeus). */
export function easter(year: number) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const k = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return new Date(year, Math.floor(k / 31) - 1, (k % 31) + 1);
}

const holyWeek = (year: number) => {
  const e = easter(year);
  return { start: new Date(year, e.getMonth(), e.getDate() - 7), end: e };
};
export const holyWeekIn = (m: number, year: number) => {
  const { start, end } = holyWeek(year);
  return start.getMonth() + 1 === m || end.getMonth() + 1 === m;
};

export function keyDates(m: number, year: number): KeyDate[] {
  const day = (d: number, name: string, official?: true): [Date, string, true?] => [new Date(year, m - 1, d), name, official];
  const on = (date: Date, name: string, official?: true): [Date, string, true?] => [date, name, official];
  const byMonth: Record<number, [Date, string, true?][]> = {
    1: [day(1, "Año Nuevo", true), day(6, "Día de Reyes")],
    2: [on(nth(year, 2, 1, 1), "puente de la Constitución", true), day(14, "Día del Amor y la Amistad")],
    3: [on(nth(year, 3, 1, 3), "puente de Benito Juárez", true)],
    4: [day(30, "Día del Niño")],
    5: [day(1, "Día del Trabajo", true), day(10, "Día de las Madres"), day(15, "Día del Maestro")],
    6: [on(nth(year, 6, 0, 3), "Día del Padre")],
    7: [],
    8: [],
    9: [day(15, "noche del Grito"), day(16, "Día de la Independencia", true)],
    10: [day(31, "Halloween")],
    11: [day(1, "Día de Todos los Santos"), day(2, "Día de Muertos"), on(nth(year, 11, 1, 3), "puente de la Revolución", true)],
    12: [day(12, "Día de la Virgen de Guadalupe"), day(24, "Nochebuena"), day(25, "Navidad", true), day(31, "Fin de Año")],
  };
  const list: KeyDate[] = byMonth[m].map(([d, name, official]) => ({ label: fmt(d), name, ...(official && { official }) }));
  if (holyWeekIn(m, year)) {
    const { start, end } = holyWeek(year);
    list.push({ label: `del ${fmt(start)} al ${fmt(end)}`, name: "Semana Santa" });
  }
  return list;
}

/* ---------- Promos que cambian por la fecha (según los términos de cada marca) ---------- */

const NO_FESTIVOS = [
  "carvao-do-brasil", "brasa-do-brasilia", "sirloin-stockade", "mr-pampas-baja-california", "la-vaka-bajio", "domun-hotel-queretaro",
  "ta-shirloin-coacalco", "nikkori-sushi-saltillo", "las-espadas-chihuahua-juarez-aguascalientes", "fuego-real-merida",
  "camino-real-monterrey-brunch-cumpleanos", "camino-real-monterrey-desayuno-chicas-cumpleanos",
];
const NO_SEMANA_SANTA = ["aztlan-parque-urbano", "canon-de-las-flores-zapopan", "parque-acuatico-santa-rita-ayotlan", "las-estacas-morelos"];
const NO_DICIEMBRE: Record<string, string> = {
  "mr-pampas-baja-california": "No aplica en todo diciembre",
  "las-espadas-chihuahua-juarez-aguascalientes": "No aplica en diciembre, pero si cumples ese mes la cobras en noviembre o enero",
};
const MORALES: Record<number, string> = { 2: "el 14 de febrero", 5: "el Día de las Madres", 9: "el 15 de septiembre", 11: "en Día de Muertos", 12: "el 24 y el 31 de diciembre" };

/** Agrupadas por motivo, para no repetir la misma frase en cada marca. */
export function dateWarnings(m: number, year: number): { note: string; promos: Promo[] }[] {
  const notes = new Map<string, string>();
  const official = keyDates(m, year).filter((d) => d.official);
  if (official.length) for (const s of NO_FESTIVOS) notes.set(s, `No aplican en festivo oficial (${official.map((d) => d.label).join(" y ")})`);
  if (holyWeekIn(m, year)) for (const s of NO_SEMANA_SANTA) notes.set(s, "No aplican en Semana Santa");
  if (m === 12) for (const [s, n] of Object.entries(NO_DICIEMBRE)) notes.set(s, n);
  if (MORALES[m]) notes.set("hacienda-de-los-morales", `No aplica ${MORALES[m]}`);
  const groups = new Map<string, Promo[]>();
  for (const [slug, note] of notes) {
    const promo = promos.find((p) => p.slug === slug && p.confidence !== "baja");
    if (promo) groups.set(note, [...(groups.get(note) ?? []), promo]);
  }
  return [...groups].map(([note, list]) => ({ note, promos: list }));
}

/* ---------- Texto y selección de cada mes ---------- */

type Guide = { title: string; body: string[]; pickTitle: string; pickLead: string; pick: (p: Promo) => boolean; faq: QA[] };

const inCats = (...c: Promo["category"][]) => (p: Promo) => (c as string[]).includes(p.category);
const slugs = (...s: string[]) => (p: Promo) => s.includes(p.slug);
const text = (re: RegExp) => (p: Promo) => re.test(`${p.brand} ${p.benefit} ${p.details}`);

export const MONTH_GUIDE: Record<number, Guide> = {
  1: {
    title: "Cumplir en plena *cuesta",
    body: [
      "Si cumples en enero, tu festejo llega justo después de los gastos de Navidad y Reyes. Por eso esta página empieza por lo que no te pide nada a cambio: regalos sin compra mínima, sin registro y sin tener que juntar a un grupo.",
      "Enero también es el mes en que más cambian las promociones. Muchas marcas publican sus reglas por año y las renuevan en las primeras semanas, así que una promo que viste en diciembre puede tener otra fecha o pedir algo distinto. Antes de salir, abre la ficha y revisa hasta cuándo está vigente.",
      "Los registros van contra las fiestas: si la marca pide 30 días de anticipación y cumples a principios de enero, tenías que darte de alta a principios de diciembre. Si ya se te pasó, usa las que no piden registro y apúntate hoy en las demás para el año que viene.",
    ],
    pickTitle: "Gratis sin *gastar",
    pickLead: "Regalos confirmados que no piden compra mínima, registro ni un número de acompañantes.",
    pick: (p) => p.benefitType === "gratis" && !p.program && !p.minPurchase && !p.companions,
    faq: [
      { q: "¿Las promos de cumpleaños siguen valiendo en enero?", a: "Las que no tienen fecha de fin, sí. Las que publican vigencia por año suelen vencer el 31 de diciembre y renovarse en enero. Aquí quitamos de la lista las vencidas y las regresamos cuando la marca confirma la nueva fecha." },
      { q: "Cumplo el 1 de enero, ¿qué hago si está cerrado?", a: "Elige promos que duren tu semana o todo tu mes. Las que valen solo el día exacto se pierden si la sucursal no abre en Año Nuevo, así que llama antes de ir." },
    ],
  },
  2: {
    title: "Tu cumple contra el 14 de *febrero",
    body: [
      "Febrero es el mes más corto, así que una promo de «todo tu mes» te da dos o tres días menos que en otros meses. Y a la mitad está el 14, cuando los restaurantes trabajan con reservación y menús especiales que casi nunca se combinan con otras promociones.",
      "Lo más práctico es separar los dos festejos: cobra tu cumpleaños entre semana y lejos del 14. Muchas promos de buffet y de espadas aplican de lunes a viernes, y esos días también es más fácil que te den mesa.",
      "Si solo van dos personas, fíjate en cuántos acompañantes pide cada lugar. La mayoría de las comidas gratis exigen tres o cuatro personas pagando; las de abajo piden una sola.",
    ],
    pickTitle: "Con un *acompañante",
    pickLead: "Promos confirmadas que puedes cobrar yendo con una sola persona.",
    pick: (p) => p.companions === 1,
    faq: [
      { q: "¿Puedo usar mi promo de cumpleaños el 14 de febrero?", a: "Depende del lugar. Varios restaurantes excluyen fechas especiales; Hacienda de los Morales, por ejemplo, lo dice en sus reglas. Si tu cumple cae cerca, pregunta antes de reservar o ve otro día de tu semana o mes." },
      { q: "Nací el 29 de febrero, ¿cuándo cobro mis promos?", a: "Las de todo el mes las cobras cualquier día de febrero. Para las del día exacto no hay una regla general en los años sin 29: pregunta en la sucursal si te toman el 28 de febrero o el 1 de marzo." },
    ],
  },
  3: {
    title: "Primavera, *puente y salidas",
    body: [
      "Marzo es buen mes para festejar al aire libre: empieza la primavera y todavía no llegan las vacaciones largas de verano. Parques, balnearios y zoológicos son de los lugares que más regalan la entrada al cumpleañero.",
      "El detalle está en el calendario. El tercer lunes de marzo es puente por el natalicio de Benito Juárez, y algunos años la Semana Santa también cae en este mes. En esos días varios parques suspenden sus promociones, porque es cuando más gente llega.",
      "Si tu cumpleaños queda dentro de esas fechas, busca promos que duren todo el mes y ve un fin de semana normal. Lleva identificación con tu fecha de nacimiento; para menores casi siempre sirve la CURP o el acta.",
    ],
    pickTitle: "Parques para festejar *afuera",
    pickLead: "Parques, balnearios y zoológicos confirmados con entrada o regalo para el cumpleañero.",
    pick: inCats("parques"),
    faq: [
      { q: "¿Las promos de cumpleaños aplican en Semana Santa?", a: "En restaurantes casi siempre sí, pero varios parques y balnearios la excluyen por escrito, como Las Estacas, Cañón de las Flores o Santa Rita. Revisa la lista de fechas de esta página." },
      { q: "¿Qué llevo para entrar gratis a un parque?", a: "Identificación oficial si eres adulto. Para niñas y niños, acta de nacimiento o CURP. Algunos parques piden también copia, así que lleva una." },
    ],
  },
  4: {
    title: "Mes de niñas y *niños",
    body: [
      "Abril termina con el Día del Niño, y si quien cumple es menor de edad hay promociones hechas para esa edad: museos, parques bajo techo y centros de juego que dejan entrar gratis al festejado durante su semana o su mes.",
      "Casi todas funcionan igual: el niño o la niña no paga, pero los acompañantes sí, y hay que comprobar la fecha con acta de nacimiento o CURP. Algunas tienen límite de edad o solo aplican ciertos días de la semana, así que conviene leer la ficha antes de prometer el plan.",
      "Ojo con la segunda mitad del mes: alrededor del 30 de abril muchos lugares hacen eventos especiales y las promociones de cumpleaños pueden no combinarse con ellos. Si puedes, festeja una semana antes.",
    ],
    pickTitle: "Para los más *chicos",
    pickLead: "Promos confirmadas pensadas para niñas y niños que cumplen años.",
    pick: slugs("kidzania", "zoologico-guadalajara", "chuck-e-cheeses-mexico", "papalote-museo-del-nino-monterrey", "rancho-magico", "joeys-planet", "coryland-mty-monterrey", "flyers-jump-and-fun-baja-california", "pista-de-hielo-la-noria-puebla", "sears-tarjeta-magica-ninos"),
    faq: [
      { q: "¿Qué promos hay para un niño que cumple en abril?", a: "KidZania da entrada gratis a los socios de su programa en su mes, y Joey's Planet deja entrar gratis a los niños que cumplen en el mes ciertos días de la semana. En Monterrey, Papalote Museo del Niño da entrada gratis a menores de 15 en su semana al comprar un Súper Paquete." },
      { q: "¿Cómo compruebo la edad de mi hijo?", a: "Con acta de nacimiento o CURP. Para los centros de juego también suele servir una credencial escolar que traiga la fecha de nacimiento." },
    ],
  },
  5: {
    title: "Entre *mamá y el calor",
    body: [
      "Mayo tiene tres fechas que llenan restaurantes: el Día del Trabajo, el Día de las Madres y el Día del Maestro. La del 10 es de las más pesadas del año: hay filas, menús fijos y lugares que suspenden sus promociones ese día.",
      "Si cumples en la primera quincena, tienes dos salidas: ir en la semana siguiente con una promo que dure tu mes, o escoger algo que no necesite mesa. Un helado, una dona o un café de cumpleaños se piden en mostrador y caen bien con el calor de estas fechas.",
      "También puedes juntar los festejos a tu favor. Las promos de comida gratis piden tres o cuatro acompañantes, y en mayo es fácil que la familia ya esté reunida. Solo confirma antes que la cortesía aplique ese día.",
    ],
    pickTitle: "Helados y *postres",
    pickLead: "Postres confirmados para tu cumpleaños, casi todos de mostrador y sin reservar.",
    pick: inCats("postres"),
    faq: [
      { q: "¿Aplican las promos de cumpleaños el 10 de mayo?", a: "En muchos restaurantes sí, pero algunos excluyen el Día de las Madres en sus reglas y otros solo manejan menú especial. Llama un día antes o elige otra fecha de tu mes." },
      { q: "¿Dónde me dan helado gratis si cumplo en mayo?", a: "Abajo están las heladerías y postrerías confirmadas. Unas piden registro previo y otras solo tu identificación: cada tarjeta lo indica." },
    ],
  },
  6: {
    title: "Festejo en *grupo",
    body: [
      "Junio trae el Día del Padre, el tercer domingo del mes, y el inicio de las lluvias en buena parte del país. Es un mes para festejar bajo techo y con varias personas en la mesa.",
      "Ahí es donde más se ahorra. Los buffets, rodizios y restaurantes de cortes suelen regalar el consumo completo del cumpleañero, y es el regalo más caro que vas a encontrar. A cambio piden que tus acompañantes paguen el suyo: normalmente tres o cuatro adultos.",
      "Haz la cuenta antes de ir. Si son cinco y uno no paga, el descuento real es de una quinta parte entre todos. Pregunta si las bebidas van incluidas, porque casi nunca lo están, y si la promo vale en fin de semana.",
    ],
    pickTitle: "Buffets y *cortes",
    pickLead: "Buffets, rodizios y restaurantes de cortes confirmados que invitan al cumpleañero.",
    pick: (p) => p.category === "restaurantes" && p.benefitType === "gratis" && text(/buffet|rodizio|espadas|cortes/i)(p),
    faq: [
      { q: "¿Puedo usar mi promo de cumpleaños el Día del Padre?", a: "Si el restaurante no excluye esa fecha, sí. Es domingo, y varias promos de buffet solo valen de lunes a viernes, así que revisa los días en la ficha." },
      { q: "¿Cuántas personas necesito para que el cumpleañero coma gratis?", a: "Lo más común son tres o cuatro acompañantes que paguen su consumo. Hay lugares que piden cinco o más y unos cuantos que piden solo uno." },
    ],
  },
  7: {
    title: "Cumplir en *vacaciones",
    body: [
      "Julio no tiene días festivos oficiales, y eso juega a tu favor: las promos que dicen «no aplica en festivos» valen todo el mes. Lo que sí cambia es la cantidad de gente, porque a mitad de mes empiezan las vacaciones de verano de las escuelas.",
      "Si vas a un parque o a una actividad con cupo, reserva entre semana y llega a la hora de apertura. En los lugares que piden comprar en línea, hazlo uno o dos días antes, ya que la cortesía suele depender de la disponibilidad.",
      "¿Vas a estar de viaje en tu cumpleaños? Las cadenas nacionales te sirven en cualquier ciudad, pero los negocios locales no. Cambia tu ciudad en la página para ver qué hay en tu destino.",
    ],
    pickTitle: "Planes y *experiencias",
    pickLead: "Boliche, tirolesas, karts y otras actividades confirmadas con regalo para el cumpleañero.",
    pick: inCats("experiencias"),
    faq: [
      { q: "¿Sirven mis promos si estoy de vacaciones en otra ciudad?", a: "Las de cadenas nacionales sí, siempre que haya sucursal participante. Las de negocios locales solo se cobran en su ciudad. Busca tu destino en la sección de ciudades." },
      { q: "¿Hay días en que no apliquen las promos en julio?", a: "Julio no tiene festivos oficiales. Revisa solo si la promo es de lunes a viernes o si el lugar pide reservar." },
    ],
  },
  8: {
    title: "Regreso a clases con *descuento",
    body: [
      "En agosto el dinero se va en útiles, uniformes y zapatos. Si cumples este mes, tu descuento de cumpleaños puede servir para algo que de todos modos ibas a comprar, en lugar de gastarse en un antojo.",
      "Las tiendas de ropa y calzado casi siempre dan un porcentaje de descuento o un cupón en vez de un regalo. Piden estar en su programa de lealtad y mandan el cupón por correo o a la app al empezar tu mes, así que revisa también la carpeta de promociones.",
      "Compara antes de pagar: en regreso a clases hay rebajas generales, y muchos cupones de cumpleaños no se suman a productos ya rebajados. Usa el que te descuente más, y guarda el cupón si vence hasta fin de mes.",
    ],
    pickTitle: "Ropa y *calzado",
    pickLead: "Tiendas de ropa y calzado confirmadas con descuento o regalo de cumpleaños.",
    pick: inCats("ropa"),
    faq: [
      { q: "¿Puedo juntar mi cupón de cumpleaños con las rebajas?", a: "Normalmente no: la mayoría de los cupones no son acumulables con otras promociones. Pide en caja que te calculen el precio con cada opción." },
      { q: "¿Cuándo llega el cupón si cumplo en agosto?", a: "Muchas marcas lo envían el primer día del mes. Si te registras cuando agosto ya empezó, es posible que te llegue hasta el año siguiente." },
    ],
  },
  9: {
    title: "Festejo a la *mexicana",
    body: [
      "Septiembre gira alrededor del 15 y el 16. La noche del Grito muchos restaurantes cobran cena con espectáculo y quitan sus promociones habituales; el 16 es festivo oficial, y ahí dejan de valer las promos que excluyen días festivos.",
      "Fuera de esos dos días es un mes tranquilo para salir. La primera semana y los últimos diez días tienen menos movimiento, y puedes seguir con el ambiente patrio en un restaurante de comida mexicana.",
      "Si tu cumpleaños cae justo el 15 o el 16, revisa si la promo dura tu semana o tu mes. Si solo vale el día exacto, llama para confirmar que la respetan; no lo des por hecho.",
    ],
    pickTitle: "Comida *mexicana",
    pickLead: "Restaurantes de comida mexicana confirmados con cortesía para el cumpleañero.",
    pick: slugs("la-trrincheraa-guadalajara", "dona-lencha-tijuana", "mi-pueblito-buffet-leon", "carreta-polanco-zacatecas", "el-gran-pastor", "potzollcalli", "hacienda-de-los-morales"),
    faq: [
      { q: "Cumplo el 15 de septiembre, ¿me respetan la promo?", a: "No siempre. Hay restaurantes que excluyen esa noche en sus reglas, como Hacienda de los Morales. Si la promo dura tu mes, ve otro día; si es solo del día exacto, confirma por teléfono." },
      { q: "¿El 16 de septiembre cuenta como día festivo?", a: "Sí, es festivo oficial. Las promos que dicen «no aplica en días festivos» no valen ese día." },
    ],
  },
  10: {
    title: "Mes de café y *pan",
    body: [
      "Octubre es de los meses más fáciles para cobrar tu cumpleaños: no tiene días festivos oficiales y las vacaciones quedan lejos. Las promos que excluyen festivos valen los 31 días.",
      "También empieza a refrescar y aparece el pan de muerto, así que las cafeterías son un buen comienzo. La bebida o el postre de cumpleaños se piden en mostrador, no exigen ir en grupo y se pueden juntar varios en un mismo día si las sucursales quedan cerca.",
      "Si te registras en alguna app para cobrar, aprovecha y déjala lista para noviembre: en el Buen Fin las mismas tiendas mandan ofertas a sus socios.",
    ],
    pickTitle: "Cafeterías con *regalo",
    pickLead: "Cafés confirmados que te dan bebida, pan o postre en tu cumpleaños.",
    pick: inCats("cafe"),
    faq: [
      { q: "¿Qué café me regala algo si cumplo en octubre?", a: "Abajo están las cafeterías confirmadas. Las cadenas suelen pedir registro en su app antes de tu cumpleaños; varias cafeterías locales solo piden identificación." },
      { q: "¿Puedo cobrar varias promos el mismo día?", a: "Sí. Son de marcas distintas y no se estorban. Lo que no puedes es usar dos veces la misma ni sumarla con otra promoción del mismo lugar." },
    ],
  },
  11: {
    title: "Tu cupón y el Buen *Fin",
    body: [
      "En noviembre se cruzan Día de Muertos, el puente de la Revolución y el Buen Fin. Para quien cumple este mes la pregunta es cuándo conviene comprar: con el descuento de cumpleaños o con la oferta general.",
      "Casi nunca se pueden usar los dos en el mismo ticket. Una buena regla es gastar el cupón de cumpleaños en lo que no entre en oferta y dejar para el Buen Fin las compras grandes.",
      "En restaurantes, ten presente el lunes de puente: es festivo oficial y varias promos de buffet no aplican. El resto del mes no hay más interrupciones hasta diciembre.",
    ],
    pickTitle: "Belleza y *departamentales",
    pickLead: "Tiendas confirmadas de belleza y departamentales con regalo o descuento de cumpleaños.",
    pick: inCats("belleza", "departamentales"),
    faq: [
      { q: "¿Se suma el descuento de cumpleaños con el Buen Fin?", a: "Por lo general no. Los cupones de cumpleaños suelen decir que no son acumulables con otras promociones. Compara los dos precios y usa el que más te convenga." },
      { q: "¿Las promos valen el puente de noviembre?", a: "Las que excluyen días festivos no aplican el tercer lunes de noviembre. Las demás sí, en las sucursales que abran." },
    ],
  },
  12: {
    title: "Cumplir entre *posadas",
    body: [
      "Cumplir en diciembre tiene truco: hay restaurantes que apagan sus promociones todo el mes porque es su temporada más alta. Alguno te deja cobrarla antes o después, en noviembre o en enero, así que vale la pena preguntar.",
      "Las dos primeras semanas son las mejores. Después del 15 empiezan las posadas de empresas, los lugares se llenan y las reservaciones de grupos grandes tienen prioridad. Para el 24, 25 y 31, confirma que abran.",
      "Fíjate también en la vigencia. Muchas promos se publican por año y terminan el 31 de diciembre: si cumples a fin de mes, cobra antes de que acabe el año, porque en enero la regla puede ser otra.",
    ],
    pickTitle: "Sin registro y para todo tu *mes",
    pickLead: "Promos confirmadas que puedes cobrar cualquier día de tu mes con tu identificación, para esquivar las fechas llenas.",
    pick: (p) => p.window === "mes" && !p.program && !(p.slug in NO_DICIEMBRE),
    faq: [
      { q: "¿Qué lugares no aplican la promo en diciembre?", a: "Mr. Pampas en Baja California y Las Espadas la suspenden en diciembre, según sus reglas. Las Espadas la respeta en noviembre o enero si cumples en diciembre." },
      { q: "Cumplo el 24, 25 o 31 de diciembre, ¿cuándo festejo?", a: "Usa promos que duren tu semana o tu mes y ve antes del día 15 o entre Navidad y Año Nuevo, llamando primero para confirmar el horario." },
    ],
  },
};

export const monthPick = (m: number) => promos.filter((p) => p.confidence !== "baja" && MONTH_GUIDE[m].pick(p)).sort(byProminence);
