import Link from "next/link";
import { BusinessCta } from "@/components/BusinessCta";
import { Icon } from "@/components/Icon";
import { Suspense } from "react";
import { Hero } from "@/components/Hero";
import { BlokkuHomeCard } from "@/components/BlokkuWelcome";
import { Marquee } from "@/components/Marquee";
import { HowItWorks } from "@/components/HowItWorks";
import { PromoCard } from "@/components/PromoCard";
import { NextMonthBanner } from "@/components/NextMonthBanner";
import { nextMonthReach } from "@/lib/seo-pages";
import { BirthdayPicker } from "@/components/BirthdayPicker";
import { Faq, type QA } from "@/components/Faq";
import { Reveal, ScrollWords } from "@/components/Reveal";
import { jsonLd, MONTHS } from "@/lib/site";
import { CITIES, type CitySlug } from "@/lib/places";
import { ClipReveal, CountUp, Magnetic, TitleReveal } from "@/components/fx";
import { SwipeDeck } from "@/components/SwipeDeck";
import { GUIDES } from "@/lib/guides";
import { GROUPS, byProminence, groupOf, inDeck, promos, stats, type GroupId } from "@/lib/promos";

const featured = promos.filter((p) => p.benefitType === "gratis" && p.confidence === "alta").sort(byProminence);
const nextMonth = nextMonthReach();
// Solo lo que se pinta: cada promo que se pasa a un componente de cliente viaja completa en el HTML.
const stickers = featured.filter((p) => p.brand.length <= 11).slice(0, 3);
const deck = promos.filter(inDeck).sort(byProminence);

const TOP_CITIES: CitySlug[] = [
  "cdmx",
  "guadalajara",
  "monterrey",
  "puebla",
  "queretaro",
  "merida",
  "tijuana",
  "leon",
  "cancun",
  "toluca",
  "aguascalientes",
  "san-luis-potosi",
  "chihuahua",
  "hermosillo",
  "veracruz",
  "morelia",
];

const FAQ: QA[] = [
  {
    q: "¿Qué marcas regalan algo en tu cumpleaños en México?",
    a: `Tenemos ${stats.total} marcas: cafeterías como Starbucks, cines como Cinépolis y Cinemex, restaurantes, tiendas de belleza, ropa, tecnología y más. ${stats.free} regalan algo totalmente gratis.`,
  },
  {
    q: "¿Por qué hay que registrarse antes?",
    a: "La mayoría de las promos de cumpleaños vienen de programas de lealtad. Si te registras el mismo día, el sistema todavía no sabe que es tu cumpleaños. Por eso te decimos con cuánta anticipación entrar a cada uno.",
  },
  {
    q: "¿Cómo sé que una promo sigue vigente?",
    a: "Cada promo trae su fuente y un sello: Verificada (sitio oficial), Reportada (medios recientes) o Sin confirmar. Además, quien la cobra nos dice si le funcionó.",
  },
  {
    q: "¿Las promos aplican en mi ciudad?",
    a: "No todas están en todos los estados. Dinos tu ciudad (o usa tu ubicación) y te mostramos solo las que te quedan cerca: negocios locales primero y luego las cadenas nacionales.",
  },
  {
    q: "¿Cumplegratis cuesta algo?",
    a: "No. Es gratis y no necesitas cuenta. Tu fecha se guarda solo en tu navegador.",
  },
];

export default function Home() {
  const counts = promos.reduce<Record<GroupId, number>>((acc, p) => ({ ...acc, [groupOf(p)]: acc[groupOf(p)] + 1 }), {
    comida: 0,
    tiendas: 0,
    diversion: 0,
    servicios: 0,
  });

  return (
    <>
      <Suspense>
        <BlokkuHomeCard />
      </Suspense>
      <Hero featured={stickers} total={stats.total} row={featured.slice(0, 12)} />

      <div className="mx-auto max-w-7xl px-5 pt-8 pb-8 sm:px-8 sm:pb-14">
        <NextMonthBanner {...nextMonth} />
      </div>

      <Marquee className="-rotate-2 border-y-[2.5px] border-ink bg-ink py-4 text-paper">
        {promos.slice(0, 14).map((p) => (
          <span key={p.slug} className="display flex items-center text-5xl sm:text-6xl">
            <span className="px-6">{p.brand}</span>
            <span className="text-acid">{p.benefit}</span>
            <span className="px-6 text-4xl text-lilac">✺</span>
          </span>
        ))}
      </Marquee>

      <section className="border-y-[2.5px] border-ink bg-paper-2 mt-10 py-12 sm:mt-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="mono-tag">100% gratis</p>
              <TitleReveal text="Lo más regalado" className="mt-3 text-[clamp(2.7rem,9vw,8rem)]" />
            </div>
            <Magnetic>
              <Link href="/promos" className="btn btn-paper">
                Ver las {stats.total} →
              </Link>
            </Magnetic>
          </Reveal>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:mt-12 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.slice(0, 6).map((p, i) => (
              <Reveal key={p.slug} delay={(i % 3) * 0.08}>
                <PromoCard promo={p} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-36">
        <ScrollWords
          className="display text-[clamp(2.6rem,6.5vw,6rem)] leading-[0.95]"
          text="Cada año las marcas regalan miles de cafés, pasteles, boletos y descuentos a quien cumple. La mayoría se *pierden porque nadie sabe que existen. *Ya *no."
        />
      </section>

      <HowItWorks />

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-28">
        <p className="mono-tag">Explora</p>
        <TitleReveal text="¿Qué se te *antoja?" className="mt-3 text-[clamp(2.7rem,9vw,8rem)]" />
        <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-5">
          {(Object.keys(GROUPS) as GroupId[]).map((id, i) => (
            <Reveal key={id} delay={i * 0.08}>
              <Link
                href={`/promos?g=${id}`}
                data-cursor="Ver"
                className="card group relative flex h-full min-h-40 flex-col justify-between overflow-hidden p-4 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-hard-lg sm:min-h-64 sm:p-7"
                style={{ background: GROUPS[id].color }}
              >
                <div className="flex items-start justify-between">
                  <span className="mono-tag rounded-full border-2 border-ink bg-paper px-2 py-0.5 sm:px-3 sm:py-1">
                    <CountUp value={counts[id]} /> promos
                  </span>
                  <Icon name={GROUPS[id].icon} tone="var(--color-paper)" shadow className="!size-11 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-125 group-hover:-rotate-12 sm:!size-20" />
                </div>
                <div>
                  <h3 className="display text-[clamp(1.9rem,9vw,6rem)] break-words">{GROUPS[id].label}</h3>
                  <p className="mt-2 text-lg font-medium max-sm:hidden">{GROUPS[id].blurb}</p>
                </div>
                <span className="absolute right-6 bottom-6 hidden size-14 items-center justify-center rounded-full border-[2.5px] border-ink bg-paper text-2xl transition-transform duration-300 group-hover:rotate-[-45deg] sm:flex">
                  →
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="overflow-hidden py-10 sm:py-24">
        <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-5 sm:px-8">
          <div>
            <p className="mono-tag">De Tijuana a Mérida</p>
            <TitleReveal text="Explora por *ciudad" className="mt-3 text-[clamp(2.7rem,9vw,8rem)]" />
            <p className="mt-3 max-w-lg text-lg font-medium">No todo está en todos lados. Cada ciudad tiene sus propios regalos.</p>
          </div>
          <Magnetic>
            <Link href="/ciudades" className="btn btn-acid">
              Ver todas →
            </Link>
          </Magnetic>
        </div>
        <Marquee speed={35} className="mt-12 rotate-1 border-y-[2.5px] border-ink bg-lilac py-3">
          {TOP_CITIES.map((c) => (
            <Link
              key={c}
              href={`/ciudades/${c}`}
              className="display flex items-center text-5xl transition-colors hover:text-paper sm:text-6xl"
            >
              <span className="flex items-center gap-3 px-5">
                <Icon name="pin" className="!size-[0.8em]" /> {CITIES[c].name}
              </span>
            </Link>
          ))}
        </Marquee>
      </section>

      <section className="overflow-hidden px-5 py-12 sm:px-8 sm:py-32">
        <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-2">
          <div>
            <p className="mono-tag">Modo descubrir</p>
            <TitleReveal text="¿No sabes por dónde *empezar?" className="mt-3 text-[clamp(2.7rem,8vw,7rem)]" />
            <Reveal>
              <p className="mt-5 max-w-md text-xl font-medium">
                Desliza a la derecha lo que se te antoje y a la izquierda lo que no. Te mostramos solo lo que hay en tu zona.
              </p>
              <ul className="mt-6 space-y-2 text-lg font-semibold">
                <li className="flex items-center gap-2"><Icon name="arrowRight" /> Derecha: ver la promo completa</li>
                <li className="flex items-center gap-2"><Icon name="arrowRight" className="rotate-180" /> Izquierda: la siguiente</li>
              </ul>
            </Reveal>
          </div>
          <div data-no-fab>
            <SwipeDeck first={deck.slice(0, 12)} total={deck.length} />
          </div>
        </div>
      </section>

      <ClipReveal className="relative overflow-hidden bg-acid px-5 py-16 sm:px-8 sm:py-32" noFab>
        <div className="mx-auto max-w-5xl text-center">
          <TitleReveal text="¿Cuándo cumples?" className="text-[clamp(4rem,13vw,12rem)]" />
          <Reveal>
            <p className="mx-auto mt-6 max-w-xl text-xl font-medium">Te armamos tu calendario de regalos en dos segundos.</p>
          </Reveal>
          <Reveal delay={0.15} className="mt-10 flex justify-center">
            <BirthdayPicker size="lg" />
          </Reveal>
        </div>
      </ClipReveal>

      <section className="mx-auto max-w-6xl px-5 pt-14 sm:px-8 sm:pt-24">
        <p className="mono-tag">Guías</p>
        <TitleReveal text="Saca *todo tu cumple" className="mt-3 text-[clamp(2.7rem,8vw,6.5rem)]" />
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {GUIDES.map((g, i) => (
            <Reveal key={g.slug} delay={(i % 2) * 0.06} y={20}>
              <Link href={`/guias/${g.slug}`} className="card group flex items-center gap-4 bg-paper p-4 transition-[translate,box-shadow] hover:-translate-y-0.5 hover:shadow-hard-lg">
                <Icon name={g.icon} shadow className="!size-10 transition-transform duration-300 group-hover:scale-125" />
                <span className="display text-2xl sm:text-3xl">{g.short}</span>
                <span className="ml-auto text-2xl transition-transform group-hover:translate-x-1">→</span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-14 sm:px-8 sm:pt-24">
        <p className="mono-tag">Por mes</p>
        <TitleReveal text="¿En qué mes *cumples?" className="mt-3 text-[clamp(2.7rem,8vw,6.5rem)]" />
        <ul className="mt-8 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {MONTHS.map((m) => (
            <li key={m}>
              <Link href={`/cumpleanos/${m}`} className="chip w-full justify-center bg-paper !py-3 !text-base capitalize transition-colors hover:bg-acid">
                {m}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mx-auto max-w-6xl px-5 pt-14 sm:px-8 sm:pt-24">
        <BusinessCta />
      </div>

      <section id="faq" className="mx-auto max-w-5xl scroll-mt-28 px-5 py-14 sm:px-8 sm:py-28">
        <p className="mono-tag">Preguntas</p>
        <TitleReveal text="Lo que todos preguntan" className="mt-3 mb-12 text-[clamp(2.7rem,9vw,8rem)]" />
        <Faq items={FAQ} />
        <p className="mt-8 text-lg font-medium">
          ¿Más dudas?{" "}
          <Link href="/respuestas" className="font-bold underline underline-offset-4 hover:text-hot">
            Mira más preguntas respondidas →
          </Link>
        </p>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLd({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          })}
        />
      </section>
    </>
  );
}
