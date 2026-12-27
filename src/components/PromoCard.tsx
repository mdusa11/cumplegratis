"use client";

import Link from "next/link";
import { Icon } from "./Icon";
import { useRef, type MouseEvent, type PointerEvent } from "react";
import { BenefitBadge } from "./BenefitBadge";
import { useLocation } from "./LocationProvider";
import { useOpenPromo } from "./PromoSheet";
import { availability } from "@/lib/availability";
import { CATEGORIES, GROUPS, WINDOW_LABEL, coverageIn, coverageLabel, expiryLabel, isEverywhere, groupOf, quickRules, ruleIcon, type Promo } from "@/lib/promo-meta";
import type { CitySlug, StateCode } from "@/lib/places";
import { cn } from "@/lib/site";

const MAX_BULLETS = 3;
// En celular la tarjeta va compacta: caben dos o tres por pantalla en vez de una y media.
const MAX_BULLETS_MOBILE = 2;

/** Tarjeta con inclinación 3D; al tocarla abre el panel de detalles (Cmd/Ctrl+clic abre la página). */
export function PromoCard({ promo, place }: { promo: Promo; /** En páginas de ciudad o estado: la cobertura se cuenta desde ahí. */ place?: { state: StateCode; city?: CitySlug } }) {
  const box = useRef<HTMLDivElement>(null);
  const openPromo = useOpenPromo();
  const { location } = useLocation();
  const cat = CATEGORIES[promo.category];
  const group = GROUPS[groupOf(promo)];
  const avail = location ? availability(promo, location) : null;
  const bullets = promo.requirements.length ? promo.requirements : quickRules(promo).map((r) => r.label);
  const local = promo.coverage === "ciudades" || promo.coverage === "estados";
  const expiry = expiryLabel(promo);
  // Atenuar la tarjeta entera dejaba los chips de color bajo 4.5:1; solo se atenúa el contenido.
  const dim = avail === "fuera" && "opacity-70 transition-opacity group-hover:opacity-100";

  const tilt = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || !box.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = -((e.clientY - r.top) / r.height - 0.5) * 10;
    const y = ((e.clientX - r.left) / r.width - 0.5) * 10;
    box.current.style.transform = `perspective(900px) rotateX(${x}deg) rotateY(${y}deg)`;
  };
  const reset = () => {
    if (box.current) box.current.style.transform = "";
  };
  const open = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    openPromo(promo);
  };

  return (
    <div ref={box} className="h-full min-w-0 transition-[transform,scale] duration-200 ease-out active:scale-[0.97]">
      <Link
        href={`/promos/${promo.slug}`}
        // Al tocarla se abre el panel, no la página: precargar la ficha de cada tarjeta visible era descarga perdida.
        prefetch={false}
        data-cursor="Ver"
        onClick={open}
        onPointerMove={tilt}
        onPointerLeave={reset}
        className={cn(
          "card group relative flex h-full flex-col overflow-hidden bg-paper p-4 transition-[box-shadow,opacity] duration-200 hover:shadow-hard-lg sm:p-5",
        )}
      >
        <span
          aria-hidden
          className="absolute -top-14 -right-14 size-32 rounded-full border-[2.5px] border-ink transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[2.6] sm:-top-16 sm:-right-16 sm:size-40"
          style={{ background: group.color }}
        />
        <div className={cn("relative flex items-start justify-between gap-3", dim)}>
          <span className="mono-tag pt-1">
            <Icon name={cat.icon} /> {cat.label}
          </span>
          <BenefitBadge type={promo.benefitType} />
        </div>
        <h3 className={cn("display relative mt-2 line-clamp-2 pt-[0.06em] pr-14 text-[2.1rem] leading-none break-words sm:mt-7 sm:pr-0 sm:text-[3.4rem]", dim)}>{promo.brand.replace(/\s*\([^)]*\)/g, "")}</h3>
        <p className={cn("relative mt-1 leading-snug font-bold sm:mt-2 sm:text-lg", dim)}>{promo.benefit}</p>

        {bullets.length > 0 && (
          <div className={cn("relative mt-2.5 sm:mt-4 sm:rounded-2xl sm:border-2 sm:border-dashed sm:border-ink/40 sm:bg-paper/70 sm:p-3", dim)}>
            <p className="mono-tag mb-1.5 !text-[0.65rem] max-sm:sr-only">Necesitas</p>
            <ul className="space-y-1">
              {bullets.slice(0, MAX_BULLETS).map((b, i) => (
                <li
                  key={b}
                  className={cn("flex gap-2 text-sm leading-snug transition-transform duration-300 group-hover:translate-x-1", i >= MAX_BULLETS_MOBILE && "max-sm:hidden")}
                  style={{ transitionDelay: `${i * 40}ms` }}
                >
                  <Icon name={ruleIcon(b)} className="!size-5" />
                  <span className="max-sm:line-clamp-1">{b}</span>
                </li>
              ))}
            </ul>
            {bullets.length > MAX_BULLETS_MOBILE && <p className="mt-1 pl-7 text-xs font-bold sm:hidden">+{bullets.length - MAX_BULLETS_MOBILE} más · toca para ver todo</p>}
            {bullets.length > MAX_BULLETS && <p className="mt-1 pl-7 text-xs font-bold max-sm:hidden">+{bullets.length - MAX_BULLETS} más · toca para ver todo</p>}
          </div>
        )}

        <div className="relative mt-auto flex flex-wrap gap-1.5 pt-3 sm:gap-2 sm:pt-5">
          <span className="chip bg-paper">
            <Icon name="calendar" /> {WINDOW_LABEL[promo.window]}
          </span>
          <span className={cn("chip max-w-full !whitespace-normal leading-tight", local ? "bg-sun" : "bg-paper")}>
            <Icon name={isEverywhere(promo) ? "mexico" : "pin"} /> {place ? coverageIn(promo, place) : coverageLabel(promo)}
          </span>
          {avail === "fuera" && <span className="chip bg-hot">Fuera de tu zona</span>}
          {(avail === "tu-ciudad" || avail === "cerca") && <span className="chip bg-acid">✓ Cerca de ti</span>}
          {avail === "en-linea" && <span className="chip bg-sky">En línea</span>}
          {expiry && (
            <span className="chip bg-hot">
              <Icon name="hourglass" /> <span suppressHydrationWarning>{expiry}</span>
            </span>
          )}
          {promo.confidence === "baja" && <span className="chip border-dashed bg-paper">Sin confirmar</span>}
        </div>
      </Link>
    </div>
  );
}
