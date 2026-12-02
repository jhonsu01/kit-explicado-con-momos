// Escenas del episodio. PLANTILLA: cópiala con `python execution/nuevo_episodio.py` y cambia el contenido.
//
// Reglas del motor (lee GUIA.md, sección «Escribir las escenas»):
// - Cada escena es una función (t, ctx) que devuelve SVG. t = segundos desde el inicio de la escena.
// - Coordenadas en un lienzo de 1080 de ancho por 1080 de alto: el motor las reparte a 1920 de ancho con X().
//   Los ayudantes (card, stamp, arrow, actor, robot, celu...) ya aplican X(); si dibujas a mano con rect/circ/text, usa X(x) o shift(x, ...).
//   coin() también aplica X() por dentro: NO le pases X(x) o se mueve dos veces.
// - Sincronía: at(ctx, /texto de la frase/) devuelve el segundo en que empieza esa frase dentro de la escena.
//   Si la expresión no coincide con ninguna frase, render.mjs avisa con «SIN COINCIDENCIA».
// - El suelo está en y = 905 (FL). Los personajes se paran ahí.
// - Evita los símbolos ✓ → ≠ ½ ↑ en los textos: las fuentes no los tienen. Escribe «SÍ», «Y LUEGO», «NO ES», «MITAD».
import {
  P, g, rect, circ, line, path, text, around, paper, floor, banner, card, stamp, arrow,
  robot, actor, pop, fade, clamp, lerp, easeOut, watermark, X, shift,
} from "../../engine/lib.mjs";

const FL = 905;
const op = (s, o) => (o >= 0.999 ? s : o <= 0 ? "" : `<g opacity="${o.toFixed(2)}">${s}</g>`);
const f1 = (n) => (Math.round(n * 10) / 10).toString();
const at = (ctx, re) => ctx.at(re, re);

/** Momo, el protagonista. face: null | "shock" | "happy" | "smug" | "think" | "sweat" | "cry" | "angry" | "money". */
const momo = (x, t, o = {}) => actor({ who: "momo", x, y: FL, scale: o.scale || 1.45, facing: o.facing ?? 1, actions: [{ action: o.action || "idle", start: 0, end: 999 }], face: o.face ?? null }, t);

function check(x, y, s = 1, col = P.green) {
  return g(circ(0, 0, 30, col) + path("M-14 0 l9 10 l18 -20", "none", P.white, 8), `translate(${f1(x)},${f1(y)}) scale(${s})`);
}

// ---------------- Escena 1 · Hola ----------------
export function s1(t, ctx) {
  const tKit = at(ctx, /video de prueba/), tReady = at(ctx, /ya puede crear videos/);
  let o = paper(t) + floor(FL);
  o += card(t, 0.4, 600, 300, ["¡HOLA!"], { size: 110, w: 420, color: P.yellow });
  if (t > tKit) o += card(t, tKit, 600, 520, ["KIT EXPLICADO CON MOMOS"], { size: 50, w: 640, color: P.white, accent: P.blue });
  if (t > tReady) o += stamp(t, tReady, 600, 720, "TU EQUIPO ESTÁ LISTO", P.green, 52, -5);
  o += momo(200, t, { action: "wave", face: "happy" });
  return o;
}

// ---------------- Escena 2 · Cómo funciona ----------------
export function s2(t, ctx) {
  const tGuion = at(ctx, /se escribe un guion/), tVoz = at(ctx, /genera una voz guía/), tMix = at(ctx, /mezcla la música/);
  let o = paper(t) + floor(FL) + banner(t, 0.2, "CÓMO FUNCIONA", P.blue);
  const steps = [[tGuion, "1. GUION CON FUENTES"], [tVoz, "2. VOZ GUÍA"], [tVoz + 1.5, "3. ESCENAS SINCRONIZADAS"], [tMix, "4. MÚSICA Y TELEPROMPTER"]];
  steps.forEach(([t0, lab], i) => {
    if (t < t0) return;
    o += check(X(380), 280 + i * 130, pop(t, t0)) + op(text(X(380) + 50, 296 + i * 130, lab, 50, P.ink, { anchor: "start" }), fade(t, t0));
  });
  o += robot(900, 860, 0.8, t, "happy");
  o += momo(150, t, { face: "think" });
  return o;
}

// ---------------- Escena 3 · Tu turno ----------------
export function s3(t, ctx) {
  const tYou = at(ctx, /te toca a ti/), tBye = at(ctx, /Nos vemos/);
  let o = paper(t) + floor(FL) + banner(t, 0.2, "TU TURNO", P.green);
  o += card(t, tYou, 600, 330, ["CREA · REVISA · GRABA"], { size: 70, w: 640, color: P.white, accent: P.green });
  if (t > tBye) o += stamp(t, tBye, 600, 560, "¡NOS VEMOS!", P.purple, 70, -4);
  o += momo(200, t, { action: t > tBye ? "wave" : "idle", face: "smug" });
  return o;
}

export const SCENES = { 1: s1, 2: s2, 3: s3 };
export const overlay = (t) => watermark(t);
