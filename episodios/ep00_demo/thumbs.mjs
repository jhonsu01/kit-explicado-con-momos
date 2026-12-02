// Miniaturas 1280x720 A y B. Uso (desde la carpeta del episodio): node thumbs.mjs
// Consejos: caras exageradas (face: "shock"), letrero grande de 2 a 5 palabras, contraste alto, nada pequeño.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { Resvg, FONTS, P, g, rect, line, text, actor, layout } from "../../engine/lib.mjs";

const TW = 1280, TH = 720;
layout.sx = 1; // la miniatura usa coordenadas reales, sin repartir a lo ancho
const OUT = fileURLToPath(new URL("./output/", import.meta.url));
fs.mkdirSync(OUT, { recursive: true });

function bg(col = "#fbf6ea", grid = "#ece3cf") {
  let o = rect(0, 0, TW, TH, col);
  for (let x = 0; x < TW; x += 64) o += line(x, 0, x, TH, grid, 3);
  for (let y = 0; y < TH; y += 64) o += line(0, y, TW, y, grid, 3);
  return o;
}
const sign = (x, y, w, h, label, size, fill, ink, rot) =>
  g(rect(-w / 2, -h / 2, w, h, fill, 20, `stroke="${P.ink}" stroke-width="8"`) + text(0, size * 0.36, label, size, ink, ink === P.white ? { stroke: P.ink, sw: 5 } : {}), `translate(${x},${y}) rotate(${rot})`);
function save(o, name) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${TH}" viewBox="0 0 ${TW} ${TH}">${o}</svg>`;
  const png = new Resvg(svg, { fitTo: { mode: "width", value: TW }, font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: "Bebas Neue" } }).render().asPng();
  fs.writeFileSync(OUT + name, png);
  console.log(OUT + name);
}

// A
{
  let o = bg();
  o += actor({ who: "momo", x: 330, y: 1330, scale: 3.7, facing: 1, actions: [{ action: "idle", start: 0, end: 9 }], face: "shock" }, 1.0);
  o += sign(820, 330, 760, 150, "¡MI PRIMER VIDEO!", 120, P.red, P.white, -4);
  save(o, "miniatura_A_es.png");
}
// B
{
  let o = bg("#1f2433", "#2a3045");
  o += actor({ who: "momo", x: 330, y: 1300, scale: 3.4, facing: 1, actions: [{ action: "wave", start: 0, end: 9 }], face: "happy" }, 1.0);
  o += sign(820, 330, 720, 150, "HECHO CON MOMOS", 120, P.yellow, P.ink, 3);
  save(o, "miniatura_B_es.png");
}
