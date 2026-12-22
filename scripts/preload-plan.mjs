// Después del build: quien ya tiene fecha necesita el plan y las promos de inmediato, pero van en archivos aparte que el
// navegador solo descubre al terminar de arrancar React. Aquí se agrega su precarga al script de /mi-cumple que detecta la fecha.
import { readdir, readFile, writeFile } from "node:fs/promises";

const OUT = new URL("../out/", import.meta.url);
const PAGE = new URL("mi-cumple/index.html", OUT);
const MARK = 'document.documentElement.dataset.bday="1"';

const dir = new URL("_next/static/chunks/", OUT);
const chunks = await Promise.all((await readdir(dir)).filter((f) => f.endsWith(".js")).map(async (f) => ({ f, code: await readFile(new URL(f, dir), "utf8") })));
const plan = chunks.filter((c) => c.code.includes("Secciones del plan"));
const data = chunks.filter((c) => c.code.split("registerDaysBefore").length > 100 && c.code.split("howToClaim").length < 100);
const html = await readFile(PAGE, "utf8");

if (plan.length !== 1 || data.length !== 1 || html.split(MARK).length < 2) {
  // La página funciona igual, solo sin la precarga.
  console.warn(`⚠ preload-plan: no se agregó (plan ${plan.length}, promos ${data.length}, marca ${html.split(MARK).length - 1})`);
} else {
  // La ruta base (GitHub Pages u otra) se toma de los scripts que ya trae la página.
  const base = html.match(/src="([^"]*\/_next\/static\/chunks\/)/)[1];
  const urls = [plan[0].f, data[0].f].filter((f) => !html.includes(`${f}"`)).map((f) => base + f);
  const add = `;${JSON.stringify(urls)}.forEach(function(u){var l=document.createElement("link");l.rel="preload";l.as="script";l.href=u;document.head.appendChild(l)})`;
  // Solo en la etiqueta <script>, no en la copia que React guarda para hidratar.
  const at = html.indexOf(MARK) + MARK.length;
  // El if original no lleva llaves: se envuelven las dos acciones.
  const start = html.indexOf(MARK);
  await writeFile(PAGE, `${html.slice(0, start)}{${MARK}${add}}${html.slice(at)}`);
  console.log(`✓ preload-plan: ${urls.length} archivos`);
}
