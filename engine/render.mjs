// Renderiza escenas de un episodio. Uso:
//   node render.mjs <episodio> <es|en> <escena|all> [--still t1,t2,...] [--jobs N]
// Escenas → <episodio>/build/<lang>/scenes/scene_NN.mp4 ; fotogramas de prueba → .../stills/
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";
import { encode, rasterize, svgFrame, KIT } from "./lib.mjs";

const ROOT = KIT + "episodios";
const [ep, lang, which] = process.argv.slice(2);
const opt = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const timeline = JSON.parse(fs.readFileSync(`${ROOT}/${ep}/build/${lang}/timeline.json`, "utf8"));
const mod = await import(pathToFileURL(`${ROOT}/${ep}/scenes.mjs`).href);
const out = `${ROOT}/${ep}/build/${lang}`;

function ctxFor(scene) {
  const missing = [];
  return {
    lang,
    at(es, en) {
      const re = lang === "es" ? es : en;
      const s = scene.sentences.find((x) => re.test(x.text));
      if (!s) { missing.push(String(re)); return 1e9; }
      return s.start - scene.start;
    },
    missing,
  };
}

const scenes = timeline.scenes.filter((s) => which === "all" || String(s.n) === which);
const still = opt("--still");

if (which === "all" && !still) {
  // reparte las escenas en procesos paralelos
  const jobs = Number(opt("--jobs") || 5), queue = [...scenes];
  const self = fileURLToPath(import.meta.url);
  const run = () => new Promise((res) => {
    const s = queue.shift();
    if (!s) return res();
    const p = spawn(process.execPath, [self, ep, lang, String(s.n)], { stdio: "inherit" });
    p.on("close", () => run().then(res));
  });
  await Promise.all(Array.from({ length: jobs }, run));
  process.exit(0);
}

for (const scene of scenes) {
  const draw = mod.SCENES[scene.n];
  const ctx = ctxFor(scene);
  const dur = scene.end - scene.start;
  const frame = (t) => draw(t, ctx) + mod.overlay(t + scene.start);
  if (still) {
    fs.mkdirSync(`${out}/stills`, { recursive: true });
    const times = still === "auto" ? scene.sentences.map((x) => x.start - scene.start + 1.2) : still.split(",").map(Number);
    times.forEach((t, i) => fs.writeFileSync(`${out}/stills/s${scene.n}_${String(i).padStart(2, "0")}.png`, rasterize(svgFrame(frame(t)), 0.5).asPng()));
    console.log(`escena ${scene.n}: ${times.length} fotogramas`, ctx.missing.length ? `SIN COINCIDENCIA: ${ctx.missing.join(" ")}` : "");
    continue;
  }
  fs.mkdirSync(`${out}/scenes`, { recursive: true });
  const t0 = Date.now();
  const n = await encode(`${out}/scenes/scene_${String(scene.n).padStart(2, "0")}.mp4`, dur, frame);
  console.log(`${lang} escena ${scene.n}: ${n} fotogramas en ${((Date.now() - t0) / 1000).toFixed(0)} s`, ctx.missing.length ? `SIN COINCIDENCIA: ${ctx.missing.join(" ")}` : "");
}
