"use client";

import Link from "next/link";
import { ShareButton } from "./ShareButton";
import { Icon, type IconName } from "./Icon";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { BirthdayPicker, burst } from "./BirthdayPicker";
import { BenefitBadge } from "./BenefitBadge";
import { CountUp } from "./fx";
import { InstallCard } from "./PwaInstall";
import { GiftPlan } from "./GiftPlan";
import { LocationBand, locationName, useLocation } from "./LocationProvider";
import { useOpenPromo } from "./PromoSheet";
import { availability, channel, isAvailable } from "@/lib/availability";
import { ChannelFilter } from "./ChannelFilter";
import { countChannels, type ChannelPick } from "@/lib/channels";
import { byProminence, days, groupOf, promos, validityText, type Promo } from "@/lib/promos";
import { postJson } from "./SuggestForm";
import { SplitText } from "./Reveal";
import { buildIcs } from "@/lib/ics";
import { track } from "@/lib/track";
import { LAST_CALL_DAYS, SAFE_DAYS, buildPlan, formatDate, type Birthday, type PlanItem } from "@/lib/plan";
import { AdSlot } from "./Ads";
import { API_ENABLED, MONTHS, REMINDERS_ON, SITE, cn } from "@/lib/site";
import { ReminderSignup } from "./ReminderSignup";
import { BlokkuWelcome } from "./BlokkuWelcome";
import { saveBirthday, toggleDone, useDone, useHydrated, useStoredBirthday } from "@/lib/storage";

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

// Ocupa lo mismo que la vista final y deja el título en el HTML para buscadores (sin parpadeo para quien ya guardó su fecha).
export const PlanPlaceholder = () => (
  <section className="min-h-[80svh]">
    <h1 className="sr-only">Tu plan de cumpleaños: qué promos registrar y hasta cuándo</h1>
  </section>
);

export function PlanView() {
  const birthday = useBirthday();
  const [editing, setEditing] = useState(false);
  const hydrated = useHydrated();

  // Hasta leer localStorage se reserva la misma altura: así el pie no sube y baja al aparecer el plan.
  if (!hydrated) return <PlanPlaceholder />;
  if (!birthday || editing) {
    return (
      <section className="flex min-h-[80svh] flex-col sm:justify-center">
        <BlokkuWelcome />
        <p className="mono-tag">Tu plan de cumpleaños</p>
        <h1 className="display mt-3 text-[clamp(4rem,14vw,12rem)]">
          <SplitText text="¿Cuándo" className="block" />
          <SplitText text="cumples?" delay={0.15} className="block text-hot" />
        </h1>
        <BirthdayPicker size="lg" className="mt-10" onDone={editing ? () => setEditing(false) : undefined} />
      </section>
    );
  }
  return <Plan birthday={birthday} onEdit={() => setEditing(true)} />;
}

function Plan({ birthday, onEdit }: { birthday: Birthday; onEdit: () => void }) {
  const { location, openPicker } = useLocation();
  const reminder = useSearchParams().get("recordatorio");
  const [pick, setPick] = useState<ChannelPick>("todas");
  const nearby = useMemo(() => (location ? promos.filter((p) => isAvailable(availability(p, location))) : promos), [location]);
  const counts = useMemo(() => countChannels(nearby, (p) => channel(p, location)), [nearby, location]);
  const plan = useMemo(
    () => buildPlan(birthday, pick === "todas" ? nearby : nearby.filter((p) => channel(p, location) === pick)),
    [birthday, nearby, pick, location],
  );
  const done = useDone();
  // Gratis primero y luego las marcas conocidas: por fecha límite salían en orden alfabético y Starbucks quedaba escondido.
  const free = (i: PlanItem) => (i.promo.benefitType === "gratis" ? 0 : 1);
  const order = (a: PlanItem, b: PlanItem) => free(a) - free(b) || byProminence(a.promo, b.promo);
  const urgent = plan.now.filter((i) => i.status === "urgente").sort(order);
  const late = plan.now.filter((i) => i.status === "tarde").sort(order);
  const later = [...plan.later].sort(order);
  const walkIn = [...plan.walkIn].sort(order);
  const stillNow = [...plan.still.walkIn].sort(order);
  const stillMember = [...plan.still.member].sort(order);
  const monthEnd = formatDate(new Date(new Date().getFullYear(), birthday.m, 0));
  // Con el cumpleaños encima, lo que sí se cobra es lo que no pide registro: va primero.
  const walkInFirst = plan.daysLeft < LAST_CALL_DAYS;
  const needSignup = [...plan.now, ...plan.later];
  const doneCount = needSignup.filter((i) => done.includes(i.promo.slug)).length;
  const isToday = plan.daysLeft === 0;

  const downloadIcs = () => {
    track("share", { target: "calendario" });
    const blob = new Blob([buildIcs([...urgent, ...late, ...later], plan.birthday)], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cumplegratis-mi-cumple.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const shareImage = async () => {
    if (busy) return;
    setBusy(true);
    track("share", { target: "imagen" });
    try {
      const all = [...urgent, ...late, ...later, ...walkIn].map((i) => i.promo);
      // Lo que antoja compartir: comida y planes gratis de marcas conocidas antes que puntos o descuentos.
      const appeal = (p: Promo) => (groupOf(p) === "comida" ? 0 : groupOf(p) === "diversion" ? 1 : 2);
      const top = all.filter((p) => p.benefitType === "gratis" && p.confidence === "alta").sort((a, b) => appeal(a) - appeal(b) || byProminence(a, b));
      const brands = [...top, ...all.filter((p) => !top.includes(p))].slice(0, 3).map((p) => ({ brand: p.brand, benefit: p.benefit }));
      const { renderShareCard } = await import("./ShareCard");
      const blob = await renderShareCard({
        day: birthday.d,
        month: MONTHS[birthday.m - 1],
        total: plan.total,
        toRegister: needSignup.length,
        walkIn: plan.walkIn.length,
        brands,
        city: location ? locationName(location) : undefined,
      });
      const file = new File([blob], "cumplegratis-mi-cumple.png", { type: "image/png" });
      const url = `${SITE.url}/mi-cumple/?m=${birthday.m}&d=${birthday.d}&utm_source=compartido`;
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text: `Mira cuántos regalos me tocan en mi cumple: ${url}` });
        } catch {}
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        let copied = false;
        try {
          await navigator.clipboard.writeText(url);
          copied = true;
        } catch {}
        setNotice(copied ? "Imagen descargada y enlace copiado." : "Imagen descargada.");
        setTimeout(() => setNotice(""), 4000);
      }
    } catch {
      setNotice("No se pudo crear la imagen. Intenta otra vez.");
      setTimeout(() => setNotice(""), 4000);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (isToday) burst({ x: 0.5, y: 0.3 });
  }, [isToday]);

  const walkInGroup = <Group id="sin-registro" icon="id" title="Sin registro" hint="Solo llega en tu fecha con identificación oficial." items={walkIn} birthday={plan.birthday} done={done} />;

  return (
    <>
      <LocationBand />
      <BlokkuWelcome />
      {reminder && (
        <p role="status" className={cn("card mb-6 p-4 font-semibold", reminder === "ok" ? "bg-acid" : "bg-hot")}>
          {reminder === "ok" ? `Listo: tus recordatorios están activos. ${plan.daysLeft > 30 ? "Te escribimos 30 días antes de tu cumple." : plan.daysLeft > 1 ? "Te escribimos antes de tu cumple; mientras, empieza por la lista de abajo." : "Te escribimos para tu próximo cumple."}` : "Ese enlace ya no es válido. Suscríbete otra vez desde aquí abajo."}
        </p>
      )}
      <section className="pb-12">
        <p className="mono-tag">
          Tu cumple: {birthday.d} de {MONTHS[birthday.m - 1]} ·{" "}
          <button type="button" onClick={onEdit} className="-my-3.5 inline-block py-3.5 underline underline-offset-4 hover:text-hot">
            cambiar
          </button>{" "}
          · <Icon name="pin" /> {location ? locationName(location) : "Todo México"} ·{" "}
          <button type="button" onClick={openPicker} className="-my-3.5 inline-block py-3.5 underline underline-offset-4 hover:text-hot">
            {location ? "cambiar zona" : "elegir mi ciudad"}
          </button>
        </p>
        {isToday ? (
          <h1 className="display mt-4 text-[clamp(5rem,20vw,18rem)]">
            <SplitText text="¡Hoy es" className="block" />
            <SplitText text="tu cumple!" delay={0.2} className="block text-hot" />
          </h1>
        ) : (
          <h1 className="display mt-4 flex flex-wrap items-end gap-x-6 text-[clamp(5rem,22vw,20rem)]">
            <Countdown value={plan.daysLeft} />
            <span className="pb-[0.12em] text-[0.32em] leading-[0.9]">
              {plan.daysLeft === 1 ? "día" : "días"}
              <br />
              para tu cumple
            </span>
          </h1>
        )}

        <div className="mt-8">
          <ChannelFilter id="plan-channel" value={pick} onChange={setPick} counts={counts} />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">
          <Stat value={plan.total} label="regalos te esperan" color="var(--color-acid)" />
          <Stat value={needSignup.length} label="por registrar" color="var(--color-hot)" />
          <Stat value={plan.walkIn.length} label="solo con tu INE" color="var(--color-sky)" />
        </div>
        <div className="plan-actions mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
        <ShareButton
          path={`/mi-cumple/?m=${birthday.m}&d=${birthday.d}`}
          text={`En mi cumple me regalan ${plan.total} cosas: café, pastel, cine y más. Arma tu plan gratis en Cumplegratis:`}
          label="Compartir"
        />
        <button type="button" onClick={downloadIcs} aria-label="Agregar a mi calendario" className="btn btn-paper gap-2">
          <Icon name="calendar" /> Calendario
        </button>
        <button type="button" onClick={shareImage} disabled={busy} className="btn btn-paper gap-2 disabled:opacity-50">
          <Icon name="share" /> {busy ? "Generando…" : "Como imagen"}
        </button>
        <GiftPlan total={promos.length} />
        </div>
        {notice && (
          <p role="status" className="mt-3 font-semibold">
            {notice}
          </p>
        )}

        {needSignup.length > 0 && (
          <div className="card mt-6 bg-paper p-5">
            <div className="flex items-baseline justify-between gap-4">
              <p className="display text-3xl">Tu avance</p>
              <p className="mono-tag">
                {doneCount}/{needSignup.length} registros
              </p>
            </div>
            <div className="mt-3 h-5 overflow-hidden rounded-full border-2 border-ink bg-paper-2">
              <motion.div
                className="h-full rounded-full bg-acid"
                initial={{ width: 0 }}
                animate={{ width: `${(doneCount / needSignup.length) * 100}%` }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Arriba: al final del plan (cientos de promos) casi nadie llegaba. Apagados no se muestran: AdSense rechaza secciones "muy pronto". */}
      {REMINDERS_ON && <ReminderSignup birthday={birthday} city={location?.city} className="mb-8" />}
      <p className="card mb-4 bg-paper-2 p-4 text-base font-medium">
        <Icon name="bulb" className="mr-1" /> Las fechas son <b>hasta cuándo registrarte</b> en cada programa (no cuándo cobrar). El regalo lo cobras en tu cumpleaños: el {birthday.d} de {MONTHS[birthday.m - 1]}.
      </p>
      <nav aria-label="Secciones del plan" className="sticky top-[5.25rem] z-30 -mx-5 flex gap-2 overflow-x-auto border-y-2 border-ink bg-paper px-5 py-2 transition-[top] duration-[450ms] ease-[var(--ease-out-expo)] in-data-[nav=hidden]:top-0 sm:-mx-8 sm:px-8">
        {[
          { id: "este-mes", label: "Todavía este mes", n: stillNow.length + stillMember.length },
          ...(walkInFirst ? [{ id: "sin-registro", label: "Sin registro", n: walkIn.length }] : []),
          { id: "ya", label: "Regístrate ya", n: urgent.length + late.length },
          { id: "despues", label: "Más adelante", n: later.length },
          ...(walkInFirst ? [] : [{ id: "sin-registro", label: "Sin registro", n: walkIn.length }]),
        ]
          .filter((a) => a.n > 0)
          .map((a) => (
            <a key={a.id} href={`#${a.id}`} className="chip shrink-0 bg-paper transition-colors hover:bg-acid">
              {a.label} <span className="rounded-full bg-paper-2 px-1.5 text-xs">{a.n}</span>
            </a>
          ))}
      </nav>
      <Group
        id="este-mes"
        icon="gift"
        title="Todavía este mes"
        hint={`Ya cumpliste, pero estas valen todo tu mes y no piden registro. Cóbralas a más tardar el ${monthEnd}.`}
        items={stillNow}
        birthday={new Date()}
        done={done}
        extra={{ title: "Si ya estabas registrado", hint: "También valen todo tu mes. Revisa tu app o tu correo.", items: stillMember }}
      />
      {walkInFirst && walkInGroup}
      <Group
        id="ya"
        icon="fire"
        title="Regístrate ya"
        hint="Empieza por aquí: su fecha límite está cerca o la marca no la publica."
        items={urgent}
        birthday={plan.birthday}
        done={done}
        extra={{ title: "Quizá ya no alcanzas (intenta igual)", hint: "Su plazo ya pasó o falta muy poco. Algunas marcas igual lo aceptan, o te sirve para el próximo año.", items: late }}
      />
      <Group id="despues" icon="calendar" title="Más adelante" hint="Tienes tiempo, pero no lo dejes para el final." items={later} birthday={plan.birthday} done={done} />
      {later.length > 0 && walkIn.length > 0 && <AdSlot className="my-6" />}
      {!walkInFirst && walkInGroup}

      <InstallCard />
      {!REMINDERS_ON && API_ENABLED && <ReminderForm birthday={birthday} />}
    </>
  );
}

function Countdown({ value }: { value: number }) {
  return (
    <span role="img" className="inline-flex overflow-hidden" aria-label={String(value)}>
      {String(value)
        .split("")
        .map((digit, i) => (
          <motion.span
            key={`${i}-${digit}`}
            aria-hidden
            initial={{ y: "100%", rotate: 10 }}
            animate={{ y: "0%", rotate: 0 }}
            transition={{ delay: 0.15 + i * 0.08, type: "spring", stiffness: 200, damping: 18 }}
            className="inline-block"
          >
            {digit}
          </motion.span>
        ))}
    </span>
  );
}

function Stat({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, rotate: -3 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.4 }}
      className="card !rounded-2xl p-3 sm:!rounded-3xl sm:p-5"
      style={{ background: color }}
    >
      <p className="display text-5xl sm:text-7xl">
        <CountUp value={value} />
      </p>
      <p className="text-sm leading-tight font-semibold sm:text-lg">{label}</p>
    </motion.div>
  );
}

type Extra = { title: string; hint: string; items: PlanItem[] };

function Group({ id, icon, title, hint, items, birthday, done, extra }: { id: string; icon: IconName; title: string; hint: string; items: PlanItem[]; birthday: Date; done: string[]; extra?: Extra }) {
  if (items.length === 0 && !extra?.items.length) return null;
  return (
    <section id={id} className="scroll-mt-36 py-10">
      <h2 className="display flex items-center gap-3 text-5xl sm:text-7xl">
        <Icon name={icon} shadow className="!size-[0.8em]" />
        {title}
      </h2>
      {items.length > 0 && <p className="mt-2 text-lg font-medium">{hint}</p>}
      <Rows items={items} birthday={birthday} done={done} />
      {extra && extra.items.length > 0 && (
        <div className={items.length ? "mt-10" : "mt-6"}>
          <h3 className="display text-3xl text-ink/70 sm:text-4xl">{extra.title}</h3>
          <p className="mt-1 text-base font-medium opacity-70">{extra.hint}</p>
          <Rows items={extra.items} birthday={birthday} done={done} />
        </div>
      )}
    </section>
  );
}

const GROUP_LIMIT = 10;

function Rows({ items, birthday, done }: { items: PlanItem[]; birthday: Date; done: string[] }) {
  const [all, setAll] = useState(false);
  if (items.length === 0) return null;
  // Las ya registradas bajan al final del grupo (el orden original se conserva dentro de cada mitad).
  const sorted = [...items.filter((i) => !done.includes(i.promo.slug)), ...items.filter((i) => done.includes(i.promo.slug))];
  const list = all ? sorted : sorted.slice(0, GROUP_LIMIT);
  return (
    <>
    <ul className="mt-6 space-y-3">
      {list.map((item, i) => (
        <motion.li
          key={item.promo.slug}
          layout="position"
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ delay: Math.min(i, 6) * 0.05, type: "spring", stiffness: 260, damping: 26 }}
        >
          <Row item={item} birthday={birthday} checked={done.includes(item.promo.slug)} />
        </motion.li>
      ))}
    </ul>
    {sorted.length > GROUP_LIMIT && !all && (
      <button type="button" onClick={() => setAll(true)} className="btn btn-paper mt-5">
        Ver los {sorted.length - GROUP_LIMIT} restantes
      </button>
    )}
    </>
  );
}

function Row({ item, birthday, checked }: { item: PlanItem; birthday: Date; checked: boolean }) {
  const { promo, registerBy, status, estimated } = item;
  // La vigencia publicada termina antes de su cumple: no se la prometemos.
  const endsBefore = promo.validUntil && new Date(`${promo.validUntil}T23:59:59`) < birthday;
  const openPromo = useOpenPromo();
  const needsSignup = status !== "sin-registro";
  const toggle = (e: React.MouseEvent) => {
    navigator.vibrate?.(checked ? 8 : [12, 40, 18]);
    if (!checked) burst({ x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight });
    toggleDone(promo.slug);
  };

  return (
    // Toda la tarjeta abre el detalle; la casilla y los enlaces conservan su propia acción.
    <div
      onClick={(e) => !(e.target as Element).closest("a, button") && openPromo(promo)}
      className={cn(
        "card flex cursor-pointer flex-wrap items-center gap-4 p-4 transition-[colors,translate,box-shadow] hover:-translate-y-0.5 hover:shadow-hard-lg sm:flex-nowrap sm:p-5",
        checked ? "bg-paper-2 opacity-60" : "bg-paper",
      )}
    >
      {needsSignup && (
        <button
          type="button"
          onClick={toggle}
          aria-pressed={checked}
          aria-label={checked ? `Marcar ${promo.brand} como pendiente` : `Marcar ${promo.brand} como registrado`}
          className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl border-[2.5px] border-ink transition-colors", checked ? "bg-acid" : "bg-paper hover:bg-paper-2")}
        >
          <AnimatePresence>
            {checked && (
              <motion.svg initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={3.5}>
                <motion.path d="M4 12.5l5 5L20 6.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3 }} />
              </motion.svg>
            )}
          </AnimatePresence>
        </button>
      )}
      <div className={cn("min-w-0 flex-1", needsSignup && "basis-[60%] sm:basis-0")}>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/promos/${promo.slug}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              openPromo(promo);
            }}
            className={cn("display text-3xl hover:text-hot sm:text-4xl", checked && "line-through decoration-4")}
          >
            {promo.brand}
          </Link>
          <BenefitBadge type={promo.benefitType} className="!text-sm" />
        </div>
        <p className="mt-1 font-medium">{promo.benefit}</p>
        {endsBefore && <p className="mt-1 text-sm font-bold">{validityText(promo)}, antes de tu cumple. Confirma que siga.</p>}
        {promo.requirements.length > 0 && (
          <p className="mt-1 text-sm opacity-80">
            {promo.requirements.slice(0, 2).join(" · ")}
            {promo.requirements.length > 2 && " · …"}
          </p>
        )}
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 empty:hidden sm:w-auto sm:shrink-0">
        {registerBy && (
          <span className="flex flex-col gap-1">
            <span className={cn("chip self-start", status === "tarde" ? "bg-paper-2" : status === "urgente" ? "bg-sun" : "bg-paper")}>
              <Icon name="register" /> {status === "tarde" ? "Quizá ya no alcanzas" : item.asap ? "Regístrate hoy mismo" : `Regístrate antes del ${formatDate(registerBy)}`}
            </span>
            {status !== "tarde" && (
              <span className="pl-1 text-xs font-medium opacity-70">
                {item.asap
                  ? "La marca no dice con cuánta anticipación."
                  : estimated
                  ? `Sugerido: ${SAFE_DAYS} días antes. La marca no dice cuántos.`
                  : `La marca pide ${days(promo.registerDaysBefore ?? 0)} de anticipación.`}
              </span>
            )}
          </span>
        )}
        {promo.signupUrl && needsSignup && !checked && (
          <a href={promo.signupUrl} target="_blank" rel="noopener noreferrer nofollow" data-promo={promo.slug} data-register={promo.slug} data-program={promo.program ?? ""} className="btn btn-ink !px-4 !py-2 !text-base">
            Registrarme ↗︎
          </a>
        )}
      </div>
    </div>
  );
}

function ReminderForm({ birthday }: { birthday: Birthday }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState("sending");
    try {
      await postJson("/api/reminders", { email, month: birthday.m, day: birthday.d });
      setState("ok");
    } catch {
      setState("error");
    }
  };

  return (
    <section className="card my-16 bg-lilac p-7 sm:p-10">
      <p className="mono-tag">Recordatorios</p>
      <h2 className="display mt-2 text-5xl sm:text-7xl">Te avisamos a tiempo</h2>
      <p className="mt-3 max-w-xl text-lg font-medium">Un correo cuando toque registrarte y otro cuando arranque tu mes. Nada de spam.</p>
      {!API_ENABLED && <p className="display mt-6 text-4xl">Muy pronto <Icon name="mail" shadow /></p>}
      <AnimatePresence mode="wait">
        {!API_ENABLED ? null : state === "ok" ? (
          <motion.p key="ok" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="display mt-6 text-4xl">
            Te mandamos un correo para confirmar <Icon name="mail" shadow />
          </motion.p>
        ) : (
          <motion.form key="form" exit={{ opacity: 0 }} onSubmit={submit} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <label className="flex-1">
              <span className="sr-only">Correo</span>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" className="field" />
            </label>
            <button type="submit" disabled={state === "sending"} className="btn btn-ink disabled:opacity-60">
              {state === "sending" ? "Guardando…" : "Avísenme"}
            </button>
          </motion.form>
        )}
      </AnimatePresence>
      {state === "ok" && <p className="mt-3 max-w-xl font-medium">Revisa que traiga tu fecha correcta y confírmalo. Si no te llega o cambiaste la fecha, vuelve a pedirlo en unos 5 minutos.</p>}
      {state === "error" && <p className="mt-3 font-semibold">No se pudo guardar. Intenta en un rato.</p>}
      {API_ENABLED && state !== "ok" && (
        <p className="mt-4 text-sm font-medium">
          Solo guardamos tu correo y tu día y mes de cumpleaños para mandarte los recordatorios. Al suscribirte aceptas el{" "}
          <Link href="/privacidad" className="underline underline-offset-2">
            Aviso de privacidad
          </Link>
          . Te puedes dar de baja cuando quieras.
        </p>
      )}

    </section>
  );
}
