"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { cacheFichas } from "@/lib/offline";
import { useStoredBirthday, useStoredLocation } from "@/lib/storage";

// Cada ficha pesa unos 20 KB: con 30 se iban 600 KB apenas abría la página y competían con el plan.
const MAX_FICHAS = 12;
const WAIT = 8000;
let done = false;

/** Guarda la ficha que estás viendo y, en ratos libres, las de tu plan o ciudad para abrirlas sin señal. */
export function OfflinePrefetch() {
  const pathname = usePathname();
  const birthday = useStoredBirthday();
  const location = useStoredLocation();

  useEffect(() => {
    const m = pathname.match(/\/promos\/([^/]+)\/?$/);
    if (m) cacheFichas([m[1]]);
  }, [pathname]);

  useEffect(() => {
    const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (done || net?.saveData || /2g|3g/.test(net?.effectiveType ?? "") || (!birthday && !location)) return;
    const handle = window.setTimeout(async () => {
      const [{ promos }, { buildPlan }, { availability, isAvailable }] = await Promise.all([import("@/lib/promos"), import("@/lib/plan"), import("@/lib/availability")]);
      const nearby = location ? promos.filter((p) => isAvailable(availability(p, location))) : promos;
      const plan = birthday ? buildPlan(birthday, nearby) : null;
      const ordered = plan ? [...plan.now.filter((i) => i.status === "urgente"), ...plan.later, ...plan.walkIn, ...plan.now.filter((i) => i.status === "tarde")].map((i) => i.promo) : nearby;
      done = true;
      cacheFichas(ordered.slice(0, MAX_FICHAS).map((p) => p.slug));
    }, WAIT);
    return () => window.clearTimeout(handle);
  }, [birthday, location]);

  return null;
}
