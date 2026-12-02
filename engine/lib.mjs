// Motor de los videos "explicado con momos": dibujo SVG 1920x1080 sobre el rig StickMotion (MIT, incluido en engine/stickmotion).
import { pathToFileURL } from "node:url";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

export const KIT = fileURLToPath(new URL("..", import.meta.url)).split("\\").join("/");
const req = createRequire(KIT + "package.json");
export const { Resvg } = req("@resvg/resvg-js");
const rig = await import(pathToFileURL(KIT + "engine/stickmotion/rig.js").href);
const tl = await import(pathToFileURL(KIT + "engine/stickmotion/timeline.js").href);
export const CONFIG = JSON.parse(fs.readFileSync(KIT + "config.json", "utf8"));
const { drawCharacter, skeleton, groundOffset } = rig;
const { poseAt, placeAt } = tl;

export const W = 1920, H = 1080, FPS = 30;
// Las escenas se escriben en coordenadas de 1080 de ancho; X() las reparte a lo ancho sin deformar los objetos.
export const layout = { sx: 1920 / 1080 };
export const X = (x) => x * layout.sx;
// Fuentes libres (SIL OFL) que descarga setup/fonts.py en fonts/.
export const FONTS = ["BebasNeue-Regular.ttf", "PatrickHand-Regular.ttf", "ArchivoBlack-Regular.ttf"].map((f) => KIT + "fonts/" + f);
for (const f of FONTS) if (!fs.existsSync(f)) throw new Error(`Falta la fuente ${f}. Ejecuta: python setup/fonts.py`);
export const P = {
  ink: "#1f1d1b", paper: "#f6f1e4", grid: "#e4dcc8", cream: "#efe6d2", red: "#d63a2f", red2: "#8e2a2a",
  amber: "#f2b33d", yellow: "#ffd23f", green: "#4f9a57", blue: "#3b84ad", navy: "#1c2333", gray: "#8a8f98",
  white: "#ffffff", money: "#6dbb5a", money2: "#3f8a3a", gold: "#e8b82e", purple: "#7b5ea7",
};

// Personajes de la serie (colores sobre los tipos de StickMotion).
export const CAST = {
  momo: { type: "persona", colors: { shirt: "#f2b33d", pants: "#3b5b8a", hair: "#3b2a20" } },
  vendedor: { type: "traidor", colors: { shirt: "#2b2f3a", shirt2: "#c0392b", pants: "#2b2f3a", hair: "#151515", extras: ["collar"] } },
  cunado: { type: "persona", colors: { shirt: "#5f8a5a", pants: "#34495e" } },
  extra: { type: "persona", colors: { shirt: "#8a8f98", pants: "#4a4f58" } },
  programador: { type: "persona", colors: { shirt: "#7b5ea7", pants: "#2b2f3a", hair: "#151515" } },
};

// ---------- utilidades ----------
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, x) => a + (b - a) * x;
export const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const backOut = (x) => { x = clamp(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
/** Aparición tipo "pop" desde el instante t0: devuelve escala 0..1 con rebote. */
export const pop = (t, t0, d = 0.35) => (t < t0 ? 0 : backOut((t - t0) / d));
export const fade = (t, t0, d = 0.3) => clamp((t - t0) / d);
const f = (n) => (Math.round(n * 10) / 10).toString();
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const g = (inner, tr = "", extra = "") => `<g${tr ? ` transform="${tr}"` : ""} ${extra}>${inner}</g>`;
/** Desplaza en horizontal un grupo dibujado alrededor de x hasta su posición en el cuadro ancho. */
export const shift = (x, inner) => (inner && X(x) !== x ? `<g transform="translate(${(Math.round((X(x) - x) * 10) / 10)},0)">${inner}</g>` : inner);
export const rect = (x, y, w, h, fill, rx = 0, extra = "") => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}" fill="${fill}" ${extra}/>`;
export const circ = (x, y, r, fill, extra = "") => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${extra}/>`;
export const line = (x1, y1, x2, y2, col, w = 6, extra = "") => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
export const path = (d, fill = "none", stroke = "none", w = 0, extra = "") => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

/** Texto. font: "bebas" | "hand" | "black" | "arial". */
export function text(x, y, s, size, fill = P.ink, { font = "bebas", anchor = "middle", stroke = null, sw = 0, weight = null, opacity = 1, rotate = 0 } = {}) {
  const fam = { bebas: "Bebas Neue", hand: "Patrick Hand", black: "Archivo Black", arial: "Archivo Black" }[font];
  const st = stroke ? ` stroke="${stroke}" stroke-width="${sw}" paint-order="stroke" stroke-linejoin="round"` : "";
  const w = weight ? ` font-weight="${weight}"` : "";
  const r = rotate ? ` transform="rotate(${rotate} ${f(x)} ${f(y)})"` : "";
  return `<text x="${f(x)}" y="${f(y)}" font-family="${fam}" font-size="${size}"${w} fill="${fill}" text-anchor="${anchor}" opacity="${opacity}"${st}${r}>${esc(s)}</text>`;
}

/** Escala alrededor de un punto. */
export const around = (x, y, s, rot = 0) => `translate(${f(x)},${f(y)}) rotate(${f(rot)}) scale(${f(Math.max(0.0001, s))}) translate(${f(-x)},${f(-y)})`;

// ---------- escenario ----------
export function paper(t = 0, tint = P.paper) {
  let o = rect(0, 0, W, H, tint);
  for (let x = 40; x < W; x += 60) o += line(x, 0, x, H, P.grid, 2);
  for (let y = 30; y < H; y += 60) o += line(0, y, W, y, P.grid, 2);
  return o;
}
export const floor = (y = 905, col = "#d9cfb6") => rect(0, y, W, H - y, col) + line(0, y, W, y, P.ink, 5);

/** Letrero de capítulo arriba (cinta roja). */
export function banner(t, t0, label, color = P.red) {
  const s = pop(t, t0, 0.4);
  if (s <= 0) return "";
  const w = Math.max(360, label.length * 30 + 90);
  return g(rect(W / 2 - w / 2, 34, w, 92, color, 18) + text(W / 2, 108, label, 76, P.white), around(W / 2, 80, s, -2));
}

/** Tarjeta con texto (varias líneas). */
export function card(t, t0, x, y, lines, { size = 54, w = 420, color = P.white, ink = P.ink, accent = null, rot = 0, font = "bebas" } = {}) {
  const s = pop(t, t0);
  if (s <= 0) return "";
  const h = lines.length * size * 1.05 + 36;
  let o = rect(x - w / 2 + 8, y - h / 2 + 10, w, h, "rgba(0,0,0,0.18)", 18);
  o += rect(x - w / 2, y - h / 2, w, h, color, 18, `stroke="${P.ink}" stroke-width="5"`);
  lines.forEach((ln, i) => {
    o += text(x, y - h / 2 + 18 + size * 0.86 + i * size * 1.05, ln, size, i === 0 && accent ? accent : ink, { font });
  });
  return shift(x, g(o, around(x, y, s, rot)));
}

/** Sello inclinado (p. ej. "SEC", "FTC"). */
export function stamp(t, t0, x, y, label, color = P.red, size = 64, rot = -10) {
  if (t < t0) return "";
  const k = clamp((t - t0) / 0.25);
  const s = lerp(2.2, 1, easeOut(k));
  const w = label.length * size * 0.52 + 50;
  const o = rect(x - w / 2, y - size * 0.75, w, size * 1.25, "none", 12, `stroke="${color}" stroke-width="9"`) + text(x, y + size * 0.33, label, size, color);
  return shift(x, g(o, around(x, y, s, rot), `opacity="${f(k)}"`));
}

/** Flecha gruesa curva de (x1,y1) a (x2,y2). */
export function arrow(x1, y1, x2, y2, col = P.red, w = 14, bend = 60, prog = 1) {
  x1 = X(x1); x2 = X(x2);
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend / 400, my = (y1 + y2) / 2 + (x2 - x1) * bend / 400;
  const ex = lerp(x1, x2, prog), ey = lerp(y1, y2, prog);
  if (prog <= 0.02) return "";
  const qx = lerp(x1, mx, prog), qy = lerp(y1, my, prog);
  const ang = Math.atan2(ey - qy, ex - qx);
  const hx = (a) => ex - 34 * Math.cos(ang + a), hy = (a) => ey - 34 * Math.sin(ang + a);
  return path(`M${f(x1)} ${f(y1)} Q${f(qx)} ${f(qy)} ${f(ex)} ${f(ey)}`, "none", col, w) + path(`M${f(hx(0.5))} ${f(hy(0.5))} L${f(ex)} ${f(ey)} L${f(hx(-0.5))} ${f(hy(-0.5))}`, "none", col, w);
}

/** Billete. */
export function bill(x, y, s = 1, rot = 0) {
  return g(rect(-46, -24, 92, 48, P.money, 6, `stroke="${P.money2}" stroke-width="4"`) + circ(0, 0, 14, P.money2) + text(0, 9, "$", 26, P.money, { font: "black" }), `translate(${f(X(x))},${f(y)}) rotate(${f(rot)}) scale(${f(s)})`);
}
export function coin(x, y, r = 30, label = "$") {
  return shift(x, circ(x, y, r, P.gold, `stroke="#b8891c" stroke-width="5"`) + text(x, y + r * 0.42, label, r * 1.2, "#8a6512", { font: "black" }));
}

/** Celular con contenido SVG dentro (coordenadas locales 0..w, 0..h). */
export function phone(x, y, s, inner, rot = 0) {
  const w = 230, h = 420;
  const o = rect(-w / 2, -h / 2, w, h, P.ink, 34) + rect(-w / 2 + 14, -h / 2 + 40, w - 28, h - 80, P.white, 12) + circ(0, h / 2 - 20, 9, "#444") +
    g(inner, `translate(${-w / 2 + 14},${-h / 2 + 40})`);
  return g(o, `translate(${f(X(x))},${f(y)}) rotate(${f(rot)}) scale(${f(s)})`);
}

/** Gráfica de línea (puntos 0..1) en una caja. prog = fracción dibujada. */
export function chart(x, y, w, h, pts, { col = P.green, prog = 1, axis = true, sw = 10, fillCol = null } = {}) {
  x = X(x); w = w * layout.sx;
  let o = "";
  if (axis) o += line(x, y + h, x + w, y + h, P.ink, 5) + line(x, y, x, y + h, P.ink, 5);
  const n = pts.length - 1, k = clamp(prog) * n;
  const xy = [];
  for (let i = 0; i <= Math.floor(k); i++) xy.push([x + (i / n) * w, y + h - pts[i] * h]);
  if (k % 1 > 0 && Math.floor(k) < n) {
    const i = Math.floor(k), a = pts[i], b = pts[i + 1], q = k - i;
    xy.push([x + ((i + q) / n) * w, y + h - lerp(a, b, q) * h]);
  }
  if (xy.length < 2) return o;
  const d = "M" + xy.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L");
  if (fillCol) o += path(d + ` L${f(xy[xy.length - 1][0])} ${f(y + h)} L${f(x)} ${f(y + h)}Z`, fillCol);
  return o + path(d, "none", col, sw);
}

/** Robot "bot de IA". */
export function robot(x, y, s = 1, t = 0, mood = "happy", map = true) {
  const blink = (t % 2.8) < 0.12;
  let o = line(0, -150, 0, -185, P.ink, 6) + circ(0, -192, 12, P.red);
  o += rect(-80, -150, 160, 120, "#cfd8dc", 26, `stroke="${P.ink}" stroke-width="6"`);
  o += blink ? line(-42, -92, -18, -92, P.ink, 7) + line(18, -92, 42, -92, P.ink, 7)
    : mood === "money" ? text(-30, -72, "$", 50, P.money2, { font: "black" }) + text(30, -72, "$", 50, P.money2, { font: "black" })
      : circ(-30, -92, 13, P.blue) + circ(30, -92, 13, P.blue);
  o += path("M-34 -58 q34 22 68 0", "none", P.ink, 6);
  o += rect(-95, -24, 190, 150, "#b0bec5", 22, `stroke="${P.ink}" stroke-width="6"`);
  o += rect(-50, 10, 100, 60, P.navy, 10) + text(0, 56, "AI", 48, P.yellow);
  return g(o, `translate(${f(map ? X(x) : x)},${f(y)}) scale(${f(s)})`);
}

// ---------- personajes con expresión ----------
/**
 * Dibuja un personaje de StickMotion + capa de expresión exagerada.
 * c: { who: "momo"|"vendedor"|..., x, y, scale, facing, actions, keys, path, prop, expression, face }
 * face: "shock" | "money" | "sweat" | "cry" | "smug" | "angry" | "happy" | "think" | null
 */
export function actor(c, t) {
  const base = CAST[c.who] || CAST.extra;
  const ch = { ...base, ...c, type: base.type, colors: { ...(base.colors || {}), ...(c.colors || {}) } };
  const pl = placeAt(ch, t);
  pl.x = X(pl.x);
  const pose = poseAt(ch, t, 0.3);
  if (c.face === "shock") { pose.mouth = "none"; pose.brows = 0; pose.eyes = 1; }
  if (c.face === "cry" || c.face === "sweat") { pose.mouth = c.face === "cry" ? "frown" : "fear"; }
  if (c.face === "angry") { pose.brows = 1; pose.mouth = "frown"; }
  if (c.face === "smug") { pose.mouth = "smile"; }
  if (c.face === "happy" || c.face === "money") pose.mouth = "open";
  const body = drawCharacter({ ...ch, ...pl }, pose, t);
  return body + faceOverlay(ch, pl, pose, c.face, t);
}

function faceOverlay(ch, pl, pose, face, t) {
  const extrasV = ch.who === "vendedor";
  const glasses = ch.who === "programador";
  if (!face && !extrasV && !glasses) return "";
  const s = (pl.scale || 1);
  const sk = skeleton(pose);
  const lift = ch.grounded === false ? 0 : groundOffset(pose);
  const outer = `translate(${f(pl.x)},${f(pl.y - (lift - pose.bob) * s)}) scale(${f(s * (pl.facing === -1 ? -1 : 1))},${f(s)}) rotate(${f(pose.R)})`;
  const head = `translate(${f(sk.neck[0])},${f(sk.neck[1])}) rotate(${f(pose.torso + pose.head)}) translate(0,-50)`;
  let o = "";
  // gafas redondas centradas en los ojos del rig (x = 0 y x = 16, y = 0)
  if (glasses && face !== "shock") o += circ(0, 0, 7.5, "none", `stroke="${P.ink}" stroke-width="2.6"`) + circ(16, 0, 7.5, "none", `stroke="${P.ink}" stroke-width="2.6"`) + line(7.5, -1, 8.5, -1, P.ink, 2.6) + line(-7.5, -1, -26, -4, P.ink, 2.6);
  if (extrasV) o += path("M-8 -9 h44 v10 q-2 12 -14 12 q-10 0 -12 -12 h-4 q-2 12 -12 12 q-12 0 -14 -12z", "#111", "#111", 2) + line(-12, -5, -36, -10, "#111", 4);
  if (face === "shock") {
    // ojos grandes y bien separados (izquierdo en -12, derecho en 24), pupilas pequeñas de susto
    o += `<ellipse cx="8" cy="0" rx="12" ry="7" fill="${P.skin || "#e3b087"}"/>`; // tapa los ojos originales del muñeco
    o += `<ellipse cx="-12" cy="-4" rx="10" ry="13" fill="${P.white}" stroke="${P.ink}" stroke-width="3"/><ellipse cx="24" cy="-4" rx="10" ry="13" fill="${P.white}" stroke="${P.ink}" stroke-width="3"/>`;
    o += circ(-10, -3, 3.6, P.ink) + circ(26, -3, 3.6, P.ink);
    o += path("M-24 -26 q10 -9 22 -3", "none", P.ink, 3.5) + path("M14 -29 q12 -6 22 3", "none", P.ink, 3.5);
    // boca en "O" de sorpresa con lengua
    o += `<ellipse cx="7" cy="22" rx="9" ry="12" fill="${P.ink}"/>` + `<ellipse cx="7" cy="29" rx="6" ry="4" fill="#d9534f"/>`;
  }
  if (face === "money") o += text(0, 8, "$", 26, P.money2, { font: "black" }) + text(18, 8, "$", 26, P.money2, { font: "black" });
  if (face === "sweat" || face === "shock") {
    const k = (t * 0.8) % 1;
    o += path(`M-34 ${f(-24 + k * 30)} q-8 12 0 18 q8 -6 0 -18z`, "#7ec8ef", "#3a8fc2", 2);
  }
  if (face === "cry") {
    const k = (t * 1.5) % 1;
    o += path(`M2 6 q-4 ${f(10 + k * 30)} 0 ${f(14 + k * 34)}`, "none", "#5fb3e6", 5) + path(`M20 6 q4 ${f(10 + k * 30)} 0 ${f(14 + k * 34)}`, "none", "#5fb3e6", 5);
  }
  if (face === "angry") o += path("M40 -34 l8 -8 m0 8 l-8 -8", "none", P.red, 4);
  if (face === "think") o += text(52, -40, "?", 40, P.ink, { font: "black" });
  if (face === "happy") o += path("M-4 -6 q6 -8 12 0 M12 -6 q6 -8 12 0", "none", P.ink, 3.5);
  return `<g transform="${outer}"><g transform="${head}">${o}</g></g>`;
}

/** Globo de diálogo/pensamiento. */
export function bubble(t, t0, x, y, w, h, inner, { think = false, tail = [0, 1] } = {}) {
  const s = pop(t, t0);
  if (s <= 0) return "";
  let o = rect(x - w / 2, y - h / 2, w, h, P.white, 40, `stroke="${P.ink}" stroke-width="5"`);
  if (think) o += circ(x + tail[0] * w * 0.3, y + h / 2 + 22, 14, P.white, `stroke="${P.ink}" stroke-width="5"`) + circ(x + tail[0] * w * 0.4, y + h / 2 + 50, 8, P.white, `stroke="${P.ink}" stroke-width="5"`);
  else o += path(`M${f(x + tail[0] * w * 0.25 - 18)} ${f(y + h / 2 - 3)} L${f(x + tail[0] * w * 0.35)} ${f(y + h / 2 + 46)} L${f(x + tail[0] * w * 0.25 + 18)} ${f(y + h / 2 - 3)}`, P.white, P.ink, 5) + rect(x + tail[0] * w * 0.25 - 16, y + h / 2 - 8, 32, 8, P.white);
  return shift(x, g(o + inner, around(x, y + h / 2, s)));
}

function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const WM = (() => {
  const r = mulberry(777), slots = [];
  let t = 0;
  while (t < 3600) { const d = 5 + r() * 5; slots.push({ t, d, x: 160 + r() * (W - 320), y: 150 + r() * (H - 300), rot: -8 + r() * 16 }); t += d; }
  return slots;
})();
/** Marca de agua (config.json → handle) que salta a una posición aleatoria cada 5 a 10 s, con fundido. */
export function watermark(t) {
  const s = WM.find((x) => t >= x.t && t < x.t + x.d) || WM[0];
  const k = Math.min(1, (t - s.t) / 0.4, (s.t + s.d - t) / 0.4);
  const drift = (t - s.t) * 6;
  return `<g opacity="${f(0.55 * Math.max(0, k))}" transform="rotate(${f(s.rot)} ${f(s.x)} ${f(s.y)})">` +
    text(s.x + drift, s.y, CONFIG.handle || "@tu_canal", 40, "rgba(255,255,255,0.9)", { stroke: "rgba(31,29,27,0.85)", sw: 5 }) + "</g>";
}

// ---------- render ----------
export function svgFrame(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${inner}</svg>`;
}
export function rasterize(svg, scale = 1) {
  return new Resvg(svg, { fitTo: { mode: "width", value: Math.round(W * scale) }, font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: "Bebas Neue" } }).render();
}

/** Codifica una escena a MP4 sin audio. draw(t) devuelve el SVG interior. */
export async function encode(out, dur, draw, onProgress = () => {}) {
  const n = Math.round(dur * FPS);
  const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", String(FPS), "-i", "-",
    "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", out], { stdio: ["pipe", "ignore", "pipe"], windowsHide: true });
  let err = "";
  ff.stderr.on("data", (d) => (err += d));
  const done = new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error(err.slice(-600))))));
  for (let i = 0; i < n; i++) {
    const img = rasterize(svgFrame(draw(i / FPS)));
    if (!ff.stdin.write(Buffer.from(img.pixels))) await new Promise((r) => ff.stdin.once("drain", r));
    if (i % 60 === 0) onProgress(i / n);
  }
  ff.stdin.end();
  await done;
  return n;
}
