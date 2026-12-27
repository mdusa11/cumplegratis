import { BirthdayPicker } from "./BirthdayPicker";
import { cn } from "@/lib/site";

/** Siguiente paso tras leer una lista (mucha gente llega de ChatGPT, lee y se va): poner su fecha y ver en cuáles registrarse y hasta cuándo. */
export function PlanCta({ className }: { className?: string }) {
  return (
    <section className={cn("card bg-sun p-5 sm:p-8", className)}>
      <p className="mono-tag">Tu plan de cumpleaños</p>
      <h2 className="display mt-2 text-4xl sm:text-6xl">¿Cuándo es tu cumple?</h2>
      <p className="mt-2 max-w-2xl font-medium sm:text-lg">Te decimos en cuáles registrarte y hasta cuándo, para que no se te pase ningún regalo. Gratis y sin cuenta.</p>
      <BirthdayPicker className="mt-4 sm:mt-5" />
    </section>
  );
}
