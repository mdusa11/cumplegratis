"use client";

import { useEffect, useState } from "react";
import type { Promo } from "./promo-meta";

export type PromoText = Pick<Promo, "details" | "howToClaim" | "windowNote" | "locationNote" | "sources">;

let text: Promise<Record<string, PromoText>> | null = null;
/** Texto largo de todas las promos (letra chiquita, cómo cobrar, fuentes). Las listas del navegador no lo traen: ver promos-min.mjs. */
export const loadPromoText = () =>
  (text ??= import("@/data/promos-text.json").then(
    (m) => m.default as Record<string, PromoText>,
    (e) => {
      text = null;
      throw e;
    },
  ));

/** La promo completa. `null` mientras baja el texto, `false` si no se pudo (sin conexión). */
export function usePromoText(promo: Promo): PromoText | null | false {
  const inline = promo.howToClaim !== undefined;
  const [loaded, setLoaded] = useState<PromoText | null | false>(null);
  useEffect(() => {
    if (inline) return;
    let alive = true;
    loadPromoText().then(
      (t) => alive && setLoaded(t[promo.slug] ?? false),
      () => alive && setLoaded(false),
    );
    return () => {
      alive = false;
    };
  }, [inline, promo.slug]);
  return inline ? promo : loaded;
}

/** En pantallas con listas: el texto baja al primer toque, para que al abrir una promo ya esté. */
export function usePreloadPromoText() {
  useEffect(() => {
    const go = () => void loadPromoText().catch(() => {});
    addEventListener("pointerdown", go, { once: true, passive: true });
    return () => removeEventListener("pointerdown", go);
  }, []);
}
