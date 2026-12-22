"use client";

import Link from "next/link";
import { track } from "@/lib/track";
import { ShareButton } from "./ShareButton";
import { Icon, type IconName } from "./Icon";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useDragControls, type PanInfo } from "motion/react";
import { BenefitBadge } from "./BenefitBadge";
import { DoneToggle } from "./PromoActions";
import { useLocation, locationName } from "./LocationProvider";
import { ReportChange } from "./ReportChange";
import { AVAILABILITY_LABEL, availability, isAvailable, type Availability } from "@/lib/availability";
import { CITIES, STATES } from "@/lib/places";
import { CATEGORIES, CONFIDENCE, GROUPS, WINDOW_LABEL, CONFIDENCE_RANK, byProminence, coverageLabel, groupOf, quickRules, ruleIcon, readableSources, validityText, type Promo } from "@/lib/promo-meta";
import { usePromoText } from "@/lib/promo-text";
import { cacheFichas } from "@/lib/offline";
import { lockScroll } from "@/lib/scroll";
import { cn } from "@/lib/site";
import { useMediaQuery } from "@/lib/storage";
import { loadPromos, useLazy } from "@/lib/use-lazy";

const SheetContext = createContext<(p: Promo) => void>(() => {});
export const useOpenPromo = () => useContext(SheetContext);

export function PromoSheetProvider({ children }: { children: ReactNode }) {
  const [promo, setPromo] = useState<Promo | null>(null);
  const close = useCallback(() => setPromo(null), []);
  const open = useCallback((p: Promo) => {
    setPromo(p);
    track("promo_open", { target: p.slug });
    cacheFichas([p.slug]);
  }, []);
  return (
    <SheetContext.Provider value={open}>
      {children}
      <AnimatePresence>{promo && <Sheet key={promo.slug} promo={promo} onClose={close} />}</AnimatePresence>
    </SheetContext.Provider>
  );
}

const STAGGER = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.15 } } };
const ITEM = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 320, damping: 28 } } };

const Loading = () => (
  <span role="status" className="block animate-pulse space-y-2">
    <span className="sr-only">Cargando…</span>
    <span className="block h-4 rounded-full bg-paper-2" />
    <span className="block h-4 w-2/3 rounded-full bg-paper-2" />
  </span>
);

const BANNER: Record<Availability, { bg: string; icon: IconName }> = {
  nacional: { bg: "bg-sky", icon: "mexico" },
  "tu-ciudad": { bg: "bg-acid", icon: "check" },
  cerca: { bg: "bg-acid", icon: "check" },
  "tu-estado": { bg: "bg-acid", icon: "check" },
  fuera: { bg: "bg-hot", icon: "warning" },
  "en-linea": { bg: "bg-sky", icon: "phone" },
  "sin-dato": { bg: "bg-paper-2", icon: "question" },
};

function Sheet({ promo, onClose }: { promo: Promo; onClose: () => void }) {
  const desktop = useMediaQuery("(min-width: 768px)");
  const drag = useDragControls();
  const { location, openPicker } = useLocation();
  const group = GROUPS[groupOf(promo)];
  const cat = CATEGORIES[promo.category];
  const rules = quickRules(promo);
  const avail = location ? availability(promo, location) : null;
  const text = usePromoText(promo);
  const sources = text ? readableSources(text.sources) : [];

  useEffect(() => {
    lockScroll(true);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => {
      lockScroll(false);
      window.removeEventListener("keydown", esc);
    };
  }, [onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 140 || info.velocity.y > 600) onClose();
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-end justify-end" role="dialog" aria-modal aria-label={`Promo de ${promo.brand}`}>
      <motion.button
        type="button"
        aria-label="Cerrar"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink/70 desk:bg-ink/55 desk:backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.aside
        initial={desktop ? { x: "100%" } : { y: "100%" }}
        animate={desktop ? { x: 0 } : { y: 0 }}
        exit={desktop ? { x: "100%" } : { y: "100%" }}
        transition={{ type: "spring", stiffness: 340, damping: 36 }}
        drag={desktop ? false : "y"}
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={onDragEnd}
        className="relative flex h-[90svh] w-full flex-col overflow-hidden rounded-t-[2rem] border-[2.5px] border-b-0 border-ink bg-paper md:h-full md:max-w-[560px] md:rounded-none md:rounded-l-[2rem] md:border-r-0 md:border-b-[2.5px]"
      >
        <div onPointerDown={(e) => drag.start(e)} className="absolute inset-x-0 top-0 z-10 h-8 touch-none md:hidden">
          <span className="mx-auto mt-3 block h-1.5 w-14 rounded-full bg-ink/70" />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-4 right-4 z-20 flex size-11 items-center justify-center rounded-full border-2 border-ink bg-paper text-xl transition-transform hover:rotate-90 md:top-5 md:right-5"
        >
          ✕
        </button>

        {/* Todo se desplaza junto: en pantallas bajas (tablet acostada) el encabezado fijo no dejaba leer los detalles. */}
        <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain">
          <header className="relative border-b-[2.5px] border-ink px-6 pt-9 pb-5 sm:px-8 md:pt-6" style={{ background: group.color }}>
            <p className="mono-tag">
              <Icon name={cat.icon} /> {cat.label}
            </p>
            <motion.h2
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1, type: "spring", stiffness: 260, damping: 22 }}
              className="display mt-2 pr-12 text-[clamp(2.6rem,min(12vw,9svh),4.5rem)] break-words"
            >
              {promo.brand}
            </motion.h2>
            <p className="mt-2 text-xl leading-tight font-bold sm:text-2xl">{promo.benefit}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <BenefitBadge type={promo.benefitType} />
              <span className="chip bg-paper">
                <Icon name="calendar" /> {WINDOW_LABEL[promo.window]}
              </span>
              <span className="chip bg-paper">{CONFIDENCE[promo.confidence].label}</span>
            </div>
          </header>

          <motion.div className="px-6 pb-32 sm:px-8" variants={STAGGER} initial="hidden" animate="show">
            {avail ? (
              <motion.div variants={ITEM} className={cn("card mt-6 flex items-start gap-3 p-4", BANNER[avail].bg)}>
                <Icon name={BANNER[avail].icon} tone={BANNER[avail].bg === "bg-acid" ? "var(--color-paper)" : undefined} className="!size-7" />
                <div className="flex-1">
                  <p className="display text-2xl">{avail === "fuera" ? "No está en tu zona" : AVAILABILITY_LABEL[avail]}</p>
                  <p className="text-sm font-medium">
                    {avail === "fuera" ? `Solo en: ${coverageLabel(promo)}.` : `Tu zona: ${locationName(location!).replace(/\.$/, "")}.`}{" "}
                    <button type="button" onClick={openPicker} className="underline underline-offset-2">
                      Cambiar
                    </button>
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.button
                variants={ITEM}
                type="button"
                onClick={openPicker}
                className="card mt-6 flex w-full items-center gap-3 bg-paper-2 p-4 text-left"
              >
                <Icon name="pin" className="!size-7" />
                <span className="font-semibold">¿Está en tu ciudad? Dinos dónde estás →</span>
              </motion.button>
            )}

            <Section title="Lo que necesitas">
              <div className="grid grid-cols-2 gap-2">
                {rules.map((r) => (
                  <motion.div key={r.label} variants={ITEM} className="flex items-center gap-2 rounded-2xl border-2 border-ink bg-paper p-3">
                    <Icon name={r.icon} className="!size-7" />
                    <span className="text-sm leading-tight font-bold">{r.label}</span>
                  </motion.div>
                ))}
              </div>
              {promo.requirements.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {promo.requirements.map((req) => (
                    <motion.li key={req} variants={ITEM} className="flex gap-3 text-lg leading-snug">
                      <Icon name={ruleIcon(req)} className="mt-0.5 !size-6" />
                      {req}
                    </motion.li>
                  ))}
                </ul>
              )}
            </Section>

            {promo.program && (
              <motion.div variants={ITEM} className="mt-4">
                <DoneToggle promo={promo} />
              </motion.div>
            )}

            <Section title="Cuándo">
              <motion.p variants={ITEM} className="text-lg">
                <Icon name="calendar" /> {text ? text.windowNote : WINDOW_LABEL[promo.window]}
              </motion.p>
              {validityText(promo) && (
                <motion.p variants={ITEM} className="mt-1 text-base font-semibold">
                  <Icon name="hourglass" /> {validityText(promo)}
                </motion.p>
              )}
            </Section>

            <Section title="Cómo cobrarlo">
              <motion.p variants={ITEM} className="text-lg">
                {text ? text.howToClaim : text === null ? <Loading /> : "No se pudo cargar el detalle. Revisa tu conexión y abre la página completa."}
              </motion.p>
            </Section>

            <Section title="Dónde">
              <motion.p variants={ITEM} className="text-lg font-semibold">
                <Icon name="pin" /> {coverageLabel(promo)}
              </motion.p>
              {text && text.locationNote && (
                <motion.p variants={ITEM} className="mt-1 text-base">
                  {text.locationNote}
                </motion.p>
              )}
              {(promo.cities.length > 0 || promo.states.length > 0) && (
                <motion.div variants={ITEM} className="mt-3 flex flex-wrap gap-1.5">
                  {promo.cities.length > 0
                    ? promo.cities.map((c) => (
                        <span key={c} className="chip bg-paper !text-xs">
                          {CITIES[c].name}
                        </span>
                      ))
                    : promo.states.map((s) => (
                        <span key={s} className="chip bg-paper !text-xs">
                          {STATES[s].name}
                        </span>
                      ))}
                </motion.div>
              )}
            </Section>

            {text !== false && (!text || text.details) && (
              <Section title="Letra chiquita">
                <motion.p variants={ITEM} className="text-base leading-relaxed">
                  {text ? text.details : <Loading />}
                </motion.p>
              </Section>
            )}

            <Section title="¿Qué tan segura es?">
              <motion.p variants={ITEM}>
                <b>{CONFIDENCE[promo.confidence].label}:</b> {CONFIDENCE[promo.confidence].hint}
                {" "}
                <Link href="/como-verificamos" onClick={onClose} className="font-bold underline underline-offset-2 hover:text-hot">
                  Cómo verificamos
                </Link>
              </motion.p>
              {sources.length > 0 && (
                <motion.ul variants={ITEM} className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                  {sources.map((s) => (
                    <li key={s}>
                      <a href={s} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2 hover:text-hot">
                        {new URL(s).hostname.replace("www.", "")}
                      </a>
                    </li>
                  ))}
                </motion.ul>
              )}
              <motion.div variants={ITEM}>
                <ReportChange slug={promo.slug} brand={promo.brand} className="mt-3" />
              </motion.div>
            </Section>

            <Similar promo={promo} />
          </motion.div>
        </div>

        <motion.footer
          initial={{ y: 80 }}
          animate={{ y: 0 }}
          transition={{ delay: 0.25, type: "spring", stiffness: 300, damping: 28 }}
          className="absolute inset-x-0 bottom-0 flex gap-2 border-t-[2.5px] border-ink bg-paper p-3 desk:bg-paper/95 desk:backdrop-blur sm:px-8 sm:py-4"
        >
          {promo.signupUrl && (
            <a href={promo.signupUrl} target="_blank" rel="noopener noreferrer nofollow" data-promo={promo.slug} {...(promo.program && { "data-register": promo.slug, "data-program": promo.program })} className="btn btn-ink min-w-0 flex-1 !px-3 !text-base sm:!px-4 sm:!text-lg">
              {promo.program ? "Registrarme" : "Sitio oficial"} ↗︎
            </a>
          )}
          <Link href={`/promos/${promo.slug}`} onClick={onClose} className="btn btn-paper min-w-0 flex-1 !px-3 !text-base sm:!px-4 sm:!text-lg">
            Página completa
          </Link>
          <ShareButton path={`/promos/${promo.slug}/`} text={`${promo.brand}: ${promo.benefit} en tu cumpleaños. Así se cobra:`} label="Compartir" iconOnly className="h-full !px-3" />
        </motion.footer>
      </motion.aside>
    </div>
  );
}

function Similar({ promo }: { promo: Promo }) {
  const { location } = useLocation();
  const [list] = useLazy(loadPromos, true);
  const open = useOpenPromo();
  const near = useMemo(
    () =>
      (list ?? [])
        .filter((p) => p.category === promo.category && p.slug !== promo.slug && (!location || isAvailable(availability(p, location))))
        // Primero lo confirmado: recomendar algo «sin confirmar» junto a una marca verificada resta confianza.
        .sort((a, b) => CONFIDENCE_RANK[a.confidence] - CONFIDENCE_RANK[b.confidence] || byProminence(a, b))
        .slice(0, 3),
    [list, promo, location],
  );
  if (near.length === 0) return null;
  return (
    <Section title={location ? "Parecidas en tu zona" : `Más de ${CATEGORIES[promo.category].label.toLowerCase()}`}>
      <ul className="space-y-2">
        {near.map((p) => (
          <motion.li key={p.slug} variants={ITEM}>
            <button type="button" onClick={() => open(p)} className="card flex w-full items-center justify-between gap-3 bg-paper p-3 text-left transition-colors hover:bg-paper-2">
              <span className="min-w-0">
                <span className="display block truncate text-2xl">{p.brand.replace(/\s*\([^)]*\)/g, "")}</span>
                <span className="block text-sm leading-snug font-semibold">{p.benefit}</span>
              </span>
              <BenefitBadge type={p.benefitType} />
            </button>
          </motion.li>
        ))}
      </ul>
    </Section>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <motion.h3 variants={ITEM} className="mono-tag mb-3">
        {title}
      </motion.h3>
      {children}
    </section>
  );
}
