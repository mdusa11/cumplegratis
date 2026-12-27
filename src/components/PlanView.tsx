"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BirthdayPicker } from "./BirthdayPicker";
import { BlokkuWelcome } from "./BlokkuWelcome";
import type { Birthday } from "@/lib/plan";
import { saveBirthday, useStoredBirthday } from "@/lib/storage";

const TITLE = "display mt-3 text-[clamp(4rem,14vw,12rem)]";

type Stage = "html" | "pick" | "loading";

/**
 * «html» es lo que trae el archivo estático: el título se ve sin esperar al JavaScript. La página marca <html data-bday> antes
 * de pintar, así quien ya tiene fecha ve «Armando tu plan» y no la pregunta; el selector va invisible para reservar su lugar.
 * Las tres etapas comparten los mismos elementos: si React los cambiara por copias, Google contaría la copia como la carga.
 */
const PlanIntro = ({ stage, onDone }: { stage: Stage; onDone?: () => void }) => (
  <section className="min-h-[90svh] sm:min-h-[80svh]">
    <h1 className="sr-only">Tu plan de cumpleaños: qué promos registrar y hasta cuándo</h1>
    {stage !== "loading" && (
      <div className={`flex min-h-[90svh] sm:min-h-[80svh] flex-col sm:justify-center ${stage === "html" ? "when-no-bday" : ""}`}>
        {stage === "pick" && <BlokkuWelcome />}
        <p className="mono-tag">Tu plan de cumpleaños</p>
        <p className={TITLE}>
          <span className="block">¿Cuándo</span>
          <span className="block text-hot">cumples?</span>
        </p>
        <div inert={stage === "html"} className={stage === "html" ? "invisible" : undefined}>
          <BirthdayPicker size="lg" className="mt-10" onDone={onDone} />
        </div>
      </div>
    )}
    {stage !== "pick" && (
      <div className={stage === "html" ? "when-bday" : undefined}>
        <p className="mono-tag">Tu plan de cumpleaños</p>
        <p className="display mt-4 text-6xl sm:text-8xl">Armando tu plan…</p>
      </div>
    )}
  </section>
);

// El plan trae las ~500 promos: va en su propio archivo para que el selector de fecha no espere a que bajen.
const loadPlan = () => import("./Plan");
type PlanModule = Awaited<ReturnType<typeof loadPlan>>;

if (typeof window !== "undefined" && document.documentElement.dataset.bday === "1") loadPlan().catch(() => {});

/** Aparte porque useSearchParams obliga a un Suspense, y ese cambiaría el título ya pintado por una copia. */
function SharedDate({ onChange }: { onChange: (b: Birthday | null) => void }) {
  const params = useSearchParams();
  const m = Number(params.get("m"));
  const d = Number(params.get("d"));
  const valid = m >= 1 && m <= 12 && d >= 1 && d <= new Date(2024, m, 0).getDate();
  useEffect(() => onChange(valid ? { m, d } : null), [valid, m, d, onChange]);
  return null;
}

const RELOADED = "cg:plan-reload";

function usePlan() {
  const [mod, setMod] = useState<PlanModule | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let off = false;
    const go = () =>
      loadPlan().then(
        (m) => !off && setMod(m),
        () => {
          if (off) return;
          // Con internet, el archivo ya no existe porque se publicó otra versión: se recarga la página, una sola vez.
          try {
            if (navigator.onLine && !sessionStorage.getItem(RELOADED)) {
              sessionStorage.setItem(RELOADED, "1");
              window.location.reload();
              return;
            }
          } catch {}
          timer = setTimeout(go, 3000);
        },
      );
    go();
    return () => {
      off = true;
      clearTimeout(timer);
    };
  }, []);
  return mod;
}

export function PlanView() {
  // undefined: todavía no se lee el enlace.
  const [shared, setShared] = useState<Birthday | null | undefined>();
  return (
    <>
      <Suspense fallback={null}>
        <SharedDate onChange={setShared} />
      </Suspense>
      <PlanBody shared={shared} />
    </>
  );
}

function PlanBody({ shared }: { shared: Birthday | null | undefined }) {
  const stored = useStoredBirthday();
  const birthday = shared ?? stored;
  const [editing, setEditing] = useState(false);
  const plan = usePlan();
  // Quien abre un plan compartido y aún no tiene fecha se queda con esa.
  useEffect(() => {
    if (shared && !stored) saveBirthday(shared);
  }, [shared, stored]);

  if (shared === undefined) return <PlanIntro stage="html" />;
  if (!birthday || editing) return <PlanIntro stage="pick" onDone={editing ? () => setEditing(false) : undefined} />;
  if (!plan) return <PlanIntro stage="loading" />;
  return <plan.Plan birthday={birthday} onEdit={() => setEditing(true)} />;
}
