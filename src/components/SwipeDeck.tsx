"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./Icon";
import { AnimatePresence, motion, useInView, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { useLocation } from "./LocationProvider";
import { useOpenPromo } from "./PromoSheet";
import { BenefitBadge } from "./BenefitBadge";
import { availability, isAvailable } from "@/lib/availability";
import { CATEGORIES, GROUPS, byProminence, coverageLabel, groupOf, inDeck, quickRules, type Promo } from "@/lib/promo-meta";

const THRESHOLD = 110;
export const buzz = () => navigator.vibrate?.(12);

/** Mazo de tarjetas: desliza a la derecha para ver la promo, a la izquierda para pasar. */
export function SwipeDeck({ first, total }: { first: Promo[]; total: number }) {
  const { location } = useLocation();
  const openPromo = useOpenPromo();
  const [index, setIndex] = useState(0);
  // El HTML trae las primeras; el mazo completo baja al deslizar, o al acercarse si hay que filtrar por ciudad.
  const [all, setAll] = useState<Promo[] | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, { once: true, margin: "600px" });
  const wanted = index > 0 || (near && !!location);
  useEffect(() => {
    if (!wanted) return;
    let alive = true;
    import("@/lib/promos").then(({ promos }) => alive && setAll(promos.filter(inDeck).sort(byProminence)));
    return () => {
      alive = false;
    };
  }, [wanted]);
  const list = useMemo(() => {
    const deck = all ?? first;
    return location ? deck.filter((p) => isAvailable(availability(p, location))) : deck;
  }, [all, first, location]);
  const [dir, setDir] = useState(0);

  if (list.length === 0) return null;
  const at = (i: number) => list[i % list.length];

  const decide = (direction: 1 | -1) => {
    buzz();
    setDir(direction);
    if (direction === 1) openPromo(at(index));
    setIndex((i) => i + 1);
  };

  return (
    <div ref={box} className="mx-auto flex max-w-md flex-col items-center">
      <div className="relative h-[27rem] w-full sm:h-[29rem]">
        <AnimatePresence custom={dir} initial={false}>
          {[2, 1, 0].map((depth) => {
            const n = index + depth;
            return <DeckCard key={n} promo={at(n)} depth={depth} onDecide={decide} />;
          })}
        </AnimatePresence>
      </div>
      <div className="mt-8 flex items-center gap-5">
        <motion.button
          type="button"
          whileTap={{ scale: 0.85, rotate: -12 }}
          onClick={() => decide(-1)}
          aria-label="Pasar"
          className="flex size-16 items-center justify-center rounded-full border-[2.5px] border-ink bg-paper text-2xl shadow-hard"
        >
          <Icon name="close" className="!size-7" />
        </motion.button>
        <p className="mono-tag w-20 text-center">
          {(index % list.length) + 1} / {all || location ? list.length : total}
        </p>
        <motion.button
          type="button"
          whileTap={{ scale: 0.85, rotate: 12 }}
          onClick={() => decide(1)}
          aria-label="Ver promo"
          className="flex size-16 items-center justify-center rounded-full border-[2.5px] border-ink bg-acid text-2xl shadow-hard"
        >
          <Icon name="heart" tone="var(--color-paper)" className="!size-8" />
        </motion.button>
      </div>
    </div>
  );
}

function DeckCard({ promo, depth, onDecide }: { promo: Promo; depth: number; onDecide: (d: 1 | -1) => void }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-16, 16]);
  const like = useTransform(x, [20, THRESHOLD], [0, 1]);
  const nope = useTransform(x, [-THRESHOLD, -20], [1, 0]);
  const top = depth === 0;
  const group = GROUPS[groupOf(promo)];
  const cat = CATEGORIES[promo.category];

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > THRESHOLD || info.velocity.x > 600) onDecide(1);
    else if (info.offset.x < -THRESHOLD || info.velocity.x < -600) onDecide(-1);
  };

  return (
    <motion.div
      className="absolute inset-0"
      style={{ zIndex: 10 - depth }}
      initial={{ scale: 0.82, y: 46, opacity: 0 }}
      animate={{ scale: 1 - depth * 0.06, y: depth * 18, opacity: depth > 1 ? 0.7 : 1, rotate: depth === 0 ? 0 : depth % 2 ? 3 : -3 }}
      exit="gone"
      variants={{ gone: (d: number) => ({ x: d * 520, rotate: d * 28, opacity: 0, transition: { duration: 0.4 } }) }}
      transition={{ type: "spring", stiffness: 300, damping: 26 }}
    >
      <motion.article
        drag={top ? "x" : false}
        dragSnapToOrigin
        dragElastic={0.9}
        onDragEnd={onDragEnd}
        whileDrag={{ scale: 1.03 }}
        style={{ x, rotate, background: group.color }}
        className="card relative flex h-full cursor-grab touch-pan-y flex-col overflow-hidden p-6 select-none active:cursor-grabbing"
      >
        <motion.span style={{ opacity: like }} className="display absolute top-24 left-6 z-10 -rotate-12 rounded-xl border-4 border-ink bg-acid px-3 py-1 text-3xl">
          ¡Me late!
        </motion.span>
        <motion.span style={{ opacity: nope }} className="display absolute top-24 right-6 z-10 rotate-12 rounded-xl border-4 border-ink bg-paper px-3 py-1 text-3xl">
          Paso
        </motion.span>
        <div className="flex items-start justify-between">
          <span className="mono-tag rounded-full border-2 border-ink bg-paper px-2.5 py-1">
            <Icon name={cat.icon} /> {cat.label}
          </span>
          <BenefitBadge type={promo.benefitType} />
        </div>
        <div className="mt-auto">
          <Icon name={cat.icon} tone="var(--color-paper)" shadow className="!size-20" />
          <h3 className="display mt-3 text-[clamp(3rem,13vw,4.5rem)] break-words">{promo.brand}</h3>
          <p className="mt-2 text-xl leading-tight font-bold">{promo.benefit}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {quickRules(promo).map((r) => (
              <span key={r.label} className="chip bg-paper !text-xs">
                <Icon name={r.icon} /> {r.label}
              </span>
            ))}
            <span className="chip bg-paper !text-xs">
              <Icon name="pin" /> {coverageLabel(promo)}
            </span>
          </div>
        </div>
      </motion.article>
    </motion.div>
  );
}
