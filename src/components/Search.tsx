"use client";

import Link from "next/link";
import { track } from "@/lib/track";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Icon } from "./Icon";
import { useLocation } from "./LocationProvider";
import { useOpenPromo } from "./PromoSheet";
import { AVAILABILITY_RANK, availability, type Availability } from "@/lib/availability";
import { CITIES, STATES } from "@/lib/places";
import { loadPromoText } from "@/lib/promo-text";
import { CATEGORIES, GROUPS, byProminence, groupOf, normalize, type Promo } from "@/lib/promo-meta";
import { lockScroll } from "@/lib/scroll";
import { MONTHS, cn, whatsappUrl } from "@/lib/site";

export const openSearch = () => window.dispatchEvent(new Event("cg:search"));

const MAX = 40;
const SUGGESTIONS = ["Starbucks", "Cine", "Pastel", "Spa", "Hamburguesa", "Tepic", "Sin registro"];

// Sin apóstrofes, puntos ni guiones: «dominos» encuentra Domino's y «mcdonalds» McDonald's.
// Sin emojis ni signos: «🚨 carolina» no encontraba nada.
const norm = (s: string) => normalize(s).replace(/['’‘`.\-]/g, "").replace(/[^\p{L}\p{N}\s&+/$%]/gu, " ").replace(/\s+/g, " ").trim();

function editDistance(a: string, b: string) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/** «12 de marzo», «12 marzo» o «12/03» como cumpleaños. */
function parseDate(q: string): { d: number; m: number } | null {
  const slash = q.match(/^(\d{1,2})\/(\d{1,2})$/);
  const words = q.match(/^(\d{1,2})\s+(?:de\s+)?([a-z]+)$/);
  const d = Number((slash ?? words)?.[1]);
  const m = slash ? Number(slash[2]) : words ? MONTHS.indexOf(words[2]) + 1 : 0;
  return m >= 1 && m <= 12 && d >= 1 && d <= new Date(2024, m, 0).getDate() ? { d, m } : null;
}

type Entry = { p: Promo; brand: string; text: string };

// Texto buscable de cada promo: marca, programa, regalo, categoría y dónde aplica (incluidas las sucursales de cadenas).
// Las ~500 promos se descargan hasta que alguien abre el buscador, no en cada página.
let index: Promise<Entry[]> | null = null;
const loadIndex = () =>
  (index ??= Promise.all([import("@/lib/promos"), loadPromoText()]).then(([{ promos }, notes]) =>
    promos.map((p) => {
  const places = [...p.cities, ...(p.presence?.cities ?? [])].map((c) => CITIES[c].name);
  const states = [...p.states, ...(p.presence?.states ?? [])].map((s) => STATES[s].name);
  const cat = CATEGORIES[p.category];
  return {
    p,
    brand: norm(p.brand),
    text: norm(
      [p.brand, p.program, p.benefit, cat.label, GROUPS[cat.group].label, notes[p.slug]?.locationNote, p.program ? "" : "sin registro", ...places, ...states].join(" "),
    ),
  };
    }),
  ));

const CHIP: Partial<Record<Availability, [string, string]>> = {
  "tu-ciudad": ["En tu ciudad", "bg-acid"],
  cerca: ["Cerca de ti", "bg-acid"],
  "tu-estado": ["En tu estado", "bg-sun"],
  nacional: ["Todo México", "bg-paper"],
  "en-linea": ["En línea", "bg-sky"],
  fuera: ["No está en tu zona", "bg-hot"],
};

export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const { location } = useLocation();
  const openPromo = useOpenPromo();

  useEffect(() => {
    const show = () => setOpen(true);
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as Element | null)?.closest?.("input, textarea, select, [contenteditable]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("cg:search", show);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("cg:search", show);
      window.removeEventListener("keydown", key);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    // Sin conexión: se olvida el intento para que al volver a abrir lo pida de nuevo.
    loadIndex().then(setEntries, () => {
      index = null;
    });
    lockScroll(true);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    const t = setTimeout(() => input.current?.focus(), 60);
    return () => {
      lockScroll(false);
      window.removeEventListener("keydown", esc);
      clearTimeout(t);
    };
  }, [open]);

  const q = norm(query.trim());
  const results = useMemo(() => {
    if (q.length < 2 || !entries) return [];
    const words = q.split(/\s+/);
    return entries.filter((e) => words.every((w) => e.text.includes(w)))
      .map((e) => ({
        p: e.p,
        a: location ? availability(e.p, location) : null,
        score: e.brand.startsWith(q) ? 0 : e.brand.includes(q) ? 1 : 2,
      }))
      .sort(
        (x, y) =>
          x.score - y.score || (x.a && y.a ? AVAILABILITY_RANK[x.a] - AVAILABILITY_RANK[y.a] : 0) || byProminence(x.p, y.p),
      );
  }, [q, location, entries]);

  // Atajos a páginas de mes, ciudad o estado: buscar «noviembre» o «puebla» lleva directo a esa página.
  const shortcuts = useMemo(() => {
    if (q.length < 3) return [];
    const slug = (s: string) => normalize(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const out: { href: string; label: string }[] = [];
    const date = parseDate(q);
    if (date) out.push({ href: `/mi-cumple/?m=${date.m}&d=${date.d}`, label: `Ver mi plan para el ${date.d} de ${MONTHS[date.m - 1]}` });
    for (const m of MONTHS) if (m.startsWith(q)) out.push({ href: `/cumpleanos/${m}`, label: `Cumpleaños en ${m}` });
    for (const [c, info] of Object.entries(CITIES)) if (normalize(info.name).startsWith(q)) out.push({ href: `/ciudades/${c}`, label: `Promos en ${info.name}` });
    for (const st of Object.values(STATES)) if (normalize(st.name).startsWith(q)) out.push({ href: `/estados/${slug(st.name)}`, label: `Promos en ${st.name}` });
    return out.slice(0, 4);
  }, [q]);

  // Sin resultados: la marca de nombre más parecido (hasta 2 letras de diferencia).
  const didYouMean = useMemo(() => {
    if (q.length < 3 || !entries || results.length > 0) return null;
    let best: { e: Entry; dist: number } | null = null;
    for (const e of entries) {
      const dist = Math.min(editDistance(q, e.brand), editDistance(q, e.brand.split(" ")[0]));
      if (dist <= 2 && (!best || dist < best.dist || (dist === best.dist && byProminence(e.p, best.e.p) < 0))) best = { e, dist };
    }
    return best?.e.p.brand.replace(/\s*\([^)]*\)/g, "") ?? null;
  }, [q, entries, results.length]);

  // Se registra lo que la gente busca (y si encontró algo) cuando deja de escribir.
  useEffect(() => {
    if (q.length < 2 || !entries) return;
    const t = setTimeout(() => track("search", { target: q, value: results.length }), 1200);
    return () => clearTimeout(t);
  }, [q, results.length, entries]);

  const close = () => setOpen(false);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex justify-center px-3 pt-3 sm:px-6 sm:pt-[8vh]" role="dialog" aria-modal aria-label="Buscar promos">
          <motion.button
            type="button"
            aria-label="Cerrar búsqueda"
            onClick={close}
            className="absolute inset-0 cursor-default bg-ink/70 desk:bg-ink/55 desk:backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            initial={{ y: -24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -24, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="card relative flex max-h-[min(80svh,46rem)] w-full max-w-2xl flex-col self-start overflow-hidden bg-paper shadow-hard-lg"
          >
            <div className="flex items-center gap-3 border-b-[2.5px] border-ink p-3 sm:p-4">
              <Icon name="search" className="!size-7 shrink-0" />
              <input
                ref={input}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Busca un lugar, ciudad o regalo…"
                aria-label="Buscar"
                enterKeyHint="search"
                className="min-w-0 flex-1 bg-transparent text-xl font-semibold outline-none placeholder:text-ink/60 sm:text-2xl"
              />
              <button type="button" onClick={close} aria-label="Cerrar" className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-ink">
                <Icon name="close" />
              </button>
            </div>

            <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
              {q.length < 2 ? (
                <div>
                  <p className="mono-tag opacity-70">Prueba con</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button key={s} type="button" onClick={() => setQuery(s)} className="chip bg-paper transition-colors hover:bg-acid">
                        {s}
                      </button>
                    ))}
                  </div>
                  <p className="mt-4 text-sm font-medium opacity-70">Busca entre {entries?.length ?? "cientos de"} promos de todo México, sin importar tu zona.</p>
                </div>
              ) : !entries ? (
                <p className="py-6 text-center font-medium opacity-70">Cargando…</p>
              ) : results.length === 0 && shortcuts.length === 0 ? (
                <div className="py-6 text-center">
                  <p className="display text-4xl">No lo tenemos… aún</p>
                  {didYouMean && (
                    <p className="mt-2 font-semibold">
                      ¿Quisiste decir{" "}
                      <button type="button" onClick={() => setQuery(didYouMean)} className="underline underline-offset-4 hover:text-hot">
                        {didYouMean}
                      </button>
                      ?
                    </p>
                  )}
                  <p className="mt-2 font-medium">Si sabes que «{query.trim()}» regala algo en tu cumpleaños, avísanos.</p>
                  <a
                    href={whatsappUrl(`Hola, ¿${query.trim()} tiene promo de cumpleaños? No la encontré en Cumplegratis.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-ink mt-4 gap-2 !text-lg"
                  >
                    <Icon name="whatsapp" /> Avisar por WhatsApp
                  </a>
                </div>
              ) : (
                <>
                  {shortcuts.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {shortcuts.map((s) => (
                        <Link key={s.href} href={s.href} onClick={close} className="chip gap-1 bg-acid font-semibold">
                          <Icon name={s.href.startsWith("/cumpleanos") || s.href.startsWith("/mi-cumple") ? "calendar" : "pin"} /> {s.label}
                        </Link>
                      ))}
                    </div>
                  )}
                  <p className="mono-tag mb-2 opacity-70">
                    {results.length} {results.length === 1 ? "resultado" : "resultados"}
                  </p>
                  <ul className="space-y-2">
                    {results.slice(0, MAX).map(({ p, a }) => {
                      const chip = a && CHIP[a];
                      return (
                        <li key={p.slug}>
                          <button
                            type="button"
                            onClick={() => {
                              close();
                              openPromo(p);
                            }}
                            className={cn(
                              "flex w-full items-center gap-3 rounded-2xl border-2 border-ink bg-paper p-3 text-left transition-colors hover:bg-paper-2",
                              a === "fuera" && "opacity-70",
                            )}
                          >
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink" style={{ background: GROUPS[groupOf(p)].color }}>
                              <Icon name={CATEGORIES[p.category].icon} tone="var(--color-paper)" className="!size-6" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="display block truncate text-2xl">{p.brand}</span>
                              <span className="block truncate text-sm font-medium">{p.benefit}</span>
                            </span>
                            {chip && <span className={cn("chip hidden shrink-0 !text-xs sm:inline-flex", chip[1])}>{chip[0]}</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {results.length > MAX && (
                    <Link href={`/promos/?q=${encodeURIComponent(query.trim())}`} onClick={close} className="btn btn-paper mt-3 w-full !text-lg">
                      Ver los {results.length} en el catálogo
                    </Link>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
