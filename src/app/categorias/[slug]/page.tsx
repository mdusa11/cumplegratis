import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PromoCard } from "@/components/PromoCard";
import { AdSlot } from "@/components/Ads";
import { ShowMore } from "@/components/ShowMore";
import { FaqList } from "@/components/FaqList";
import { SplitText } from "@/components/Reveal";
import { CountUp, TitleReveal } from "@/components/fx";
import { CATEGORY_GUIDE, isThinCategory } from "@/lib/category-guide";
import { CATEGORIES, GROUPS, byProminence, promos, type CategoryId } from "@/lib/promos";
import { PAGE_SIZE, breadcrumbs, clip, itemList, jsonLd } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(CATEGORIES).map((slug) => ({ slug }));
}

const year = new Date().getFullYear();

// Títulos con la frase que la gente busca (ver docs/seo-investigacion.md).
const CATEGORY_TITLE: Partial<Record<CategoryId, string>> = {
  cafe: "Café gratis en tu cumpleaños en México",
  postres: "Helado, pastel y postres gratis en tu cumpleaños",
  restaurantes: "Restaurantes que te regalan comida en tu cumpleaños",
  "comida-rapida": "Hamburguesa y pizza gratis en tu cumpleaños",
  belleza: "Regalos de cumpleaños en tiendas de belleza",
  ropa: "Descuentos de cumpleaños en tiendas de ropa",
  departamentales: "Descuento de cumpleaños en Liverpool y departamentales",
  tecnologia: "Descuentos de cumpleaños en tecnología",
  cine: "Cine gratis o 2x1 en tu cumpleaños: Cinépolis y Cinemex",
  parques: "Parques y balnearios gratis en tu cumpleaños",
  experiencias: "Boliche, karts y experiencias gratis en tu cumpleaños",
  bares: "Bares y bebidas gratis en tu cumpleaños",
  servicios: "Bancos y apps con regalo de cumpleaños",
  viajes: "Hoteles y viajes con descuento de cumpleaños",
};
const category = (slug: string) => (slug in CATEGORIES ? (slug as CategoryId) : null);
const inCategory = (c: CategoryId) => promos.filter((p) => p.category === c).sort(byProminence);

export async function generateMetadata({ params }: PageProps<"/categorias/[slug]">): Promise<Metadata> {
  const c = category((await params).slug);
  if (!c) return {};
  const list = inCategory(c);
  const label = CATEGORIES[c].label.toLowerCase();
  const brands = list.slice(0, 4).map((p) => p.brand).join(", ");
  return {
    title: `${CATEGORY_TITLE[c] ?? `Promos de cumpleaños de ${label} en México`} (${year})`,
    description: clip(
      list.length > 1
        ? `${list.length} promos de ${label} para tu cumpleaños: ${brands}${list.length > 4 ? " y más" : ""}. Requisitos, cuándo registrarte y cómo cobrarlo.`
        : `Qué promociones de ${label} hay para tu cumpleaños en México, qué piden y cómo cobrarlas.`,
    ),
    alternates: { canonical: `/categorias/${c}` },
    ...(isThinCategory(c) && { robots: { index: false, follow: true } }),
  };
}

export default async function CategoryPage({ params }: PageProps<"/categorias/[slug]">) {
  const c = category((await params).slug);
  if (!c) notFound();
  const { label, icon, group } = CATEGORIES[c];
  const list = inCategory(c);
  const free = list.filter((p) => p.benefitType === "gratis").length;
  const guide = CATEGORY_GUIDE[c];
  const siblings = (Object.keys(CATEGORIES) as CategoryId[]).filter((k) => k !== c && CATEGORIES[k].group === group);

  return (
    <div className="mx-auto max-w-7xl px-5 pt-26 pb-24 sm:px-8 md:pt-40">
      <nav className="mono-tag flex gap-2" aria-label="Migas">
        <Link href="/promos" className="-my-3.5 inline-block py-3.5 underline-offset-4 hover:underline">
          Promos
        </Link>
        <span>/</span>
        <span>{GROUPS[group].label}</span>
      </nav>
      <h1 className="display mt-4 text-[clamp(3.6rem,11vw,10rem)]">
        <SplitText text="Cumpleaños con" className="block text-[0.45em]" />
        <span className="flex items-center gap-[0.18em]">
          <Icon name={icon} shadow className="!size-[0.85em] !align-baseline" />
          <SplitText text={label} delay={0.25} className="block text-hot" />
        </span>
      </h1>
      <p className="mt-8 max-w-2xl text-xl font-medium">
        {list.length ? (
          <>
            <b className="display text-4xl">
              <CountUp value={list.length} />
            </b>{" "}
            {list.length === 1 ? "promoción" : "promociones"} de {label.toLowerCase()} para tu cumpleaños en México
            {list.length > 1 && free > 0 && <>, {free} de ellas totalmente gratis</>}.
            {list.length > PAGE_SIZE && " Primero las cadenas más conocidas y verificadas; luego los negocios locales."}
          </>
        ) : (
          <>Ahora mismo no hay ninguna promoción vigente de {label.toLowerCase()}. Estamos confirmando si las marcas la renuevan.</>
        )}
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        {siblings.map((s) => (
          <Link key={s} href={`/categorias/${s}`} className="chip bg-paper transition-colors hover:bg-acid">
            <Icon name={CATEGORIES[s].icon} /> {CATEGORIES[s].label}
          </Link>
        ))}
      </div>

      <ShowMore
        className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        first={list.slice(0, PAGE_SIZE).map((p) => ({ key: p.slug, node: <PromoCard promo={p} /> }))}
        rest={list.slice(PAGE_SIZE).map((p) => p.slug)}
      />

      {guide && (
        <section className="mt-14 sm:mt-20">
          <TitleReveal text={guide.title} className="text-4xl sm:text-7xl" />
          <div className="mt-3 max-w-3xl space-y-4 font-medium sm:mt-6 sm:text-lg">
            {guide.body.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
        </section>
      )}

      <AdSlot className="mt-24" />

      {guide && <FaqList items={guide.faq} className="mt-14" />}

      <p className="mt-14 text-lg font-medium">
        ¿Quieres ver solo lo que hay en tu ciudad?{" "}
        <Link href={`/promos?g=${group}&c=${c}`} className="underline underline-offset-4 hover:text-hot">
          Filtra {label.toLowerCase()} por tu zona →
        </Link>
      </p>

      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbs([["Promos", "/promos"], [label, `/categorias/${c}`]]))} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          itemList(
            `Promos de cumpleaños de ${label}`,
            list.slice(0, 50).map((p) => [`${p.brand}: ${p.benefit}`, `/promos/${p.slug}`]),
          ),
        )}
      />
    </div>
  );
}
