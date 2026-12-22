"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BirthdayPicker } from "./BirthdayPicker";
import { BlokkuWelcome } from "./BlokkuWelcome";
import type { Birthday } from "@/lib/plan";
import { saveBirthday, useHydrated, useStoredBirthday } from "@/lib/storage";

const TITLE = "display mt-3 text-[clamp(4rem,14vw,12rem)]";

/**
 * Lo que trae el HTML estático: el título se ve sin esperar al JavaScript. La página marca <html data-bday> antes de pintar,
 * así quien ya tiene fecha ve «Armando tu plan» y no la pregunta. El selector va invisible para reservar su lugar.
 */
export const PlanPlaceholder = ({ known }: { known?: boolean }) => (
  <section className="min-h-[80svh]">
    <h1 className="sr-only">Tu plan de cumpleaños: qué promos registrar y hasta cuándo</h1>
    {!known && (
      <div aria-hidden className="when-no-bday flex min-h-[80svh] flex-col sm:justify-center">
        <p className="mono-tag">Tu plan de cumpleaños</p>
        <p className={TITLE}>
          <span className="block">¿Cuándo</span>
          <span className="block text-hot">cumples?</span>
        </p>
        <div inert className="invisible">
          <BirthdayPicker size="lg" className="mt-10" />
        </div>
      </div>
    )}
    <div aria-hidden className={known ? undefined : "when-bday"}>
      <p className="mono-tag">Tu plan de cumpleaños</p>
      <p className="display mt-4 text-6xl sm:text-8xl">Armando tu plan…</p>
    </div>
  </section>
);

// El plan trae las ~500 promos: va en su propio archivo para que el selector de fecha no espere a que bajen.
const loadPlan = () => import("./Plan");
const Plan = dynamic(() => loadPlan().then((m) => m.Plan), { ssr: false, loading: () => <PlanPlaceholder known /> });

if (typeof window !== "undefined" && document.documentElement.dataset.bday === "1") void loadPlan();

function useBirthday(): Birthday | null {
  const params = useSearchParams();
  const stored = useStoredBirthday();
  const m = Number(params.get("m"));
  const d = Number(params.get("d"));
  const valid = m >= 1 && m <= 12 && d >= 1 && d <= new Date(2024, m, 0).getDate();
  // Quien abre un plan compartido y aún no tiene fecha se queda con esa.
  useEffect(() => {
    if (valid && !stored) saveBirthday({ m, d });
  }, [valid, stored, m, d]);
  if (valid) return { m, d };
  return stored;
}

export function PlanView() {
  const birthday = useBirthday();
  const [editing, setEditing] = useState(false);
  const hydrated = useHydrated();
  // Mientras elige su fecha, el plan ya va bajando.
  useEffect(() => void loadPlan(), []);

  if (!hydrated) return <PlanPlaceholder />;
  if (!birthday || editing) {
    return (
      <section className="flex min-h-[80svh] flex-col sm:justify-center">
        <BlokkuWelcome />
        <p className="mono-tag">Tu plan de cumpleaños</p>
        {/* Sin animación de entrada: el HTML ya trae este mismo título pintado. */}
        <h1 className={TITLE}>
          <span className="block">¿Cuándo</span>
          <span className="block text-hot">cumples?</span>
        </h1>
        <BirthdayPicker size="lg" className="mt-10" onDone={editing ? () => setEditing(false) : undefined} />
      </section>
    );
  }
  return <Plan birthday={birthday} onEdit={() => setEditing(true)} />;
}
