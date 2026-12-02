// StickMotion — esqueleto articulado y dibujo SVG de los personajes.
// Motor propio (MIT). Inspirado en las ideas de los animadores stickman (articulaciones de largo fijo,
// cinemática directa + inversa, poses interpoladas); no contiene código de terceros.
//
// Convenciones:
//  - Todo se dibuja mirando hacia +x; facing = -1 espeja la figura.
//  - Ángulos en grados. Extremidades: 0 = colgando hacia abajo, positivo = hacia adelante (+x).
//  - torso / head: 0 = vertical, positivo = inclinado hacia adelante.
//  - kneeX: flexión de rodilla (negativa = la pierna se dobla hacia atrás, lo natural).
//  - elbX: flexión de codo (positiva = el antebrazo sube hacia adelante).
//  - R: giro de todo el cuerpo alrededor de la cadera (−90 = acostado boca arriba con la cabeza atrás).

export const PALETTE = {
  ink: "#1f1d1b", skin: "#e3b087", zskin: "#97a77c", zskin2: "#7d8d64", hair: "#3b2a20",
  red: "#c0392b", red2: "#8e2a2a", amber: "#f2b33d", white: "#ffffff", steel: "#9aa3a8", steel2: "#6e777c",
};

export const LIMBS = { torso: 92, neck: 50, upperArm: 40, foreArm: 37, thigh: 41, shin: 41, hand: 11, shoulderY: -86, shoulderX: 15, hipX: 9 };

export const CHARACTERS = {
  tu:      { label: "Protagonista (tú)", shirt: "#d9772b", shirt2: "#b45f1f", pants: "#34495e", hairStyle: "short", extras: ["hood"] },
  sara:    { label: "Sara, enfermera", shirt: "#7fb8c9", pants: "#5a7d8a", hair: "#5a3a26", hairStyle: "long", extras: ["cross", "bandage"] },
  inmune:  { label: "El inmune", shirt: "#5b6b55", pants: "#34495e", hairStyle: "short", extras: ["scar"] },
  doctora: { label: "La doctora", shirt: "#f4f2ea", pants: "#2e3238", hairStyle: "bun", extras: ["coat", "glasses"] },
  traidor: { label: "El traidor", shirt: "#6b3a2e", shirt2: "#4f2a22", pants: "#2e3238", hairStyle: "short", extras: ["beard", "facescar", "collar"] },
  nino:    { label: "El niño", shirt: "#3b84ad", pants: "#2e3238", hairStyle: "short", scale: 0.68, extras: [] },
  papa:    { label: "Papá del niño (guardia)", shirt: "#4b5a3a", pants: "#2e3238", hairStyle: "short", extras: ["cap", "badge"] },
  zombie:  { label: "Zombi", shirt: "#6b5a4e", pants: "#3a3f45", skin: "#97a77c", hairStyle: "zombie", zombie: true, extras: ["torn"] },
  persona: { label: "Persona genérica", shirt: "#4f6070", pants: "#34495e", hairStyle: "short", extras: [] },
};

export const PROPS = ["bat", "key", "walkie", "tube", "case", "none"];

export const BASE_POSE = {
  torso: 0, head: 0, R: 0, bob: 0,
  armF: 8, elbF: 6, armB: -8, elbB: 6,
  legF: 3, kneeF: 0, legB: -3, kneeB: 0,
  propAngle: 90, mouth: "smile", eyes: 1, brows: 0,
};

const D = Math.PI / 180;
const f = (n) => (Math.round(n * 10) / 10).toString();
const dir = (a) => [Math.sin(a * D), Math.cos(a * D)];
const rot = (x, y, a) => [x * Math.cos(a * D) - y * Math.sin(a * D), x * Math.sin(a * D) + y * Math.cos(a * D)];

export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}

const line = (a, b, col, w) => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
const circle = (p, r, col, extra = "") => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(r)}" fill="${col}" ${extra}/>`;

/** Posiciones de todas las articulaciones en el marco del cuerpo (cadera en 0,0, mirando a +x, sin R). */
export function skeleton(pose) {
  const L = LIMBS;
  const neck = rot(0, -L.torso, pose.torso);
  const sh = (x) => rot(x, L.shoulderY, pose.torso);
  const arm = (s, up, elb) => {
    const [ux, uy] = dir(up), [lx, ly] = dir(up + elb);
    const e = [s[0] + ux * L.upperArm, s[1] + uy * L.upperArm];
    return { s, e, h: [e[0] + lx * L.foreArm, e[1] + ly * L.foreArm], fore: up + elb };
  };
  const leg = (x, up, knee) => {
    const hp = [x, 0], [ux, uy] = dir(up), [lx, ly] = dir(up + knee);
    const k = [hp[0] + ux * L.thigh, hp[1] + uy * L.thigh];
    return { hp, k, ft: [k[0] + lx * L.shin, k[1] + ly * L.shin], shin: up + knee };
  };
  return {
    neck,
    armF: arm(sh(L.shoulderX), pose.armF, pose.elbF),
    armB: arm(sh(-L.shoulderX), pose.armB, pose.elbB),
    legF: leg(L.hipX, pose.legF, pose.kneeF),
    legB: leg(-L.hipX, pose.legB, pose.kneeB),
  };
}

/** Distancia de la cadera al suelo (para apoyar los pies en la línea del suelo). */
export function groundOffset(pose) {
  const sk = skeleton(pose);
  return Math.max(sk.legF.ft[1], sk.legB.ft[1]) + 7;
}

/** Cinemática inversa de dos huesos: devuelve [ángulo superior, flexión] para llevar la mano/pie a (tx, ty) desde la raíz. */
export function solveIK(root, target, l1, l2, bendSign = 1) {
  const dx = target[0] - root[0], dy = target[1] - root[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.001);
  const base = Math.atan2(dx, dy) / D; // ángulo desde abajo
  const a1 = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))) / D;
  const a2 = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)))) / D;
  return [base - bendSign * a1, bendSign * (180 - a2)];
}

function propSVG(kind, hand, fore, angle, s = 1) {
  if (!kind || kind === "none") return "";
  const tr = `translate(${f(hand[0])},${f(hand[1])}) rotate(${f(180 - (fore + angle))})`;
  let g = "";
  if (kind === "bat") g = `<path d="M-7 4 L7 4 L15 -150 Q15 -176 0 -180 Q-15 -176 -15 -150Z" fill="#c8954f"/><rect x="-8" y="-6" width="16" height="44" rx="5" fill="#3b2a20"/>`;
  else if (kind === "key") g = `<circle cx="0" cy="-8" r="16" fill="none" stroke="${PALETTE.amber}" stroke-width="8"/><rect x="-4" y="-80" width="8" height="58" fill="${PALETTE.amber}"/><rect x="4" y="-80" width="14" height="8" fill="${PALETTE.amber}"/><rect x="4" y="-64" width="10" height="8" fill="${PALETTE.amber}"/>`;
  else if (kind === "walkie") g = `<rect x="-20" y="-70" width="40" height="86" rx="8" fill="#2b2e33"/><rect x="8" y="-104" width="7" height="38" rx="3" fill="#2b2e33"/><rect x="-13" y="-60" width="26" height="18" rx="3" fill="#9fc7a4"/><circle cx="0" cy="4" r="5" fill="${PALETTE.red}"/>`;
  else if (kind === "tube") g = `<rect x="-7" y="-58" width="14" height="52" rx="6" fill="#dfeff4" stroke="${PALETTE.ink}" stroke-width="2.5"/><rect x="-5" y="-34" width="10" height="26" rx="4" fill="${PALETTE.red2}"/><rect x="-8" y="-64" width="16" height="9" rx="2" fill="${PALETTE.steel2}"/>`;
  else if (kind === "case") g = `<rect x="-40" y="10" width="80" height="54" rx="6" fill="${PALETTE.steel}"/><rect x="-6" y="18" width="12" height="36" fill="${PALETTE.red}"/><rect x="-18" y="30" width="36" height="12" fill="${PALETTE.red}"/><path d="M-14 10 q0 -14 14 -14 q14 0 14 14" fill="none" stroke="${PALETTE.ink}" stroke-width="5"/>`;
  return `<g transform="${tr}">${g}</g>`;
}

function headSVG(ch, pose, skin, t) {
  const hairC = ch.hair || PALETTE.hair;
  const o = [];
  if (ch.hairStyle === "long") o.push(`<path d="M-44 -6 Q-52 92 -30 112 L30 112 Q50 92 44 -6Z" fill="${hairC}"/>`);
  if (ch.hairStyle === "bun") o.push(circle([-30, -34], 20, hairC));
  o.push(`<rect x="-8" y="26" width="16" height="22" rx="4" fill="${skin}"/>`);
  o.push(circle([0, 0], 36, skin));
  if (ch.zombie) o.push(`<path d="M-34 -14 q10 -30 34 -28 q26 0 32 26 q-14 -10 -30 -6 q-18 -8 -36 8z" fill="${PALETTE.zskin2}"/>`);
  else if (ch.hairStyle === "long") o.push(`<path d="M-38 -2 Q-30 -42 0 -38 Q34 -40 40 0 Q10 -22 -38 -2Z" fill="${hairC}"/>`);
  else o.push(`<path d="M-36 -6 q0 -38 38 -38 q34 2 34 34 q-20 -14 -40 -12 q-14 2 -32 16z" fill="${hairC}"/>`);
  if ((ch.extras || []).includes("cap")) o.push(`<path d="M-40 -14 Q0 -66 40 -14Z" fill="#2e3a2a"/><rect x="-10" y="-22" width="66" height="10" rx="4" fill="#2e3a2a"/>`);
  if ((ch.extras || []).includes("beard")) o.push(`<path d="M-34 4 Q-30 46 0 48 Q30 46 34 4 Q0 26 -34 4Z" fill="${hairC}"/>`);
  if ((ch.extras || []).includes("facescar")) o.push(`<path d="M22 -28 L30 -2" stroke="${PALETTE.red2}" stroke-width="4"/>`);
  // ojos (parpadeo)
  const blink = pose.eyes < 0.5 || (t % 3.7) < 0.12;
  const ey = blink ? 1.2 : 4.5;
  if (ch.zombie) {
    o.push(`<ellipse cx="18" cy="-4" rx="8" ry="${blink ? 1.5 : 8}" fill="#fff"/><ellipse cx="0" cy="-4" rx="7" ry="${blink ? 1.5 : 7}" fill="#fff"/>` + circle([20, -3], 3, PALETTE.red2) + circle([2, -3], 3, PALETTE.red2));
  } else {
    o.push(`<ellipse cx="16" cy="0" rx="4.5" ry="${ey}" fill="${PALETTE.ink}"/><ellipse cx="0" cy="0" rx="4.5" ry="${ey}" fill="${PALETTE.ink}"/>`);
  }
  if ((ch.extras || []).includes("glasses")) o.push(`<circle cx="16" cy="0" r="11" fill="none" stroke="${PALETTE.ink}" stroke-width="3"/><circle cx="-1" cy="0" r="11" fill="none" stroke="${PALETTE.ink}" stroke-width="3"/>`);
  if (pose.brows) o.push(`<path d="M-6 ${-14 - 3 * pose.brows} L8 ${-12 + 3 * pose.brows} M10 ${-12 + 3 * pose.brows} L24 ${-14 - 3 * pose.brows}" stroke="${PALETTE.ink}" stroke-width="3.5" stroke-linecap="round"/>`);
  const m = pose.mouth;
  if (ch.zombie) o.push(`<rect x="0" y="16" width="20" height="7" rx="3" fill="${PALETTE.ink}"/>`);
  else if (m === "open") o.push(`<ellipse cx="10" cy="20" rx="8" ry="9" fill="${PALETTE.ink}"/>`);
  else if (m === "talk") o.push(`<ellipse cx="10" cy="20" rx="7" ry="${3 + 4 * Math.abs(Math.sin(t * 14))}" fill="${PALETTE.ink}"/>`);
  else if (m === "flat") o.push(`<path d="M4 20 h12" stroke="${PALETTE.ink}" stroke-width="3.5" stroke-linecap="round"/>`);
  else if (m === "fear") o.push(`<ellipse cx="10" cy="21" rx="5" ry="6" fill="${PALETTE.ink}"/>`);
  else if (m === "frown") o.push(`<path d="M3 23 q7 -6 14 0" stroke="${PALETTE.ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`);
  else if (m !== "none") o.push(`<path d="M2 18 q6 4 12 0" stroke="${PALETTE.ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`);
  return o.join("");
}

function torsoSVG(ch, shirt) {
  const ex = ch.extras || [];
  const o = [`<rect x="-34" y="-98" width="68" height="104" rx="22" fill="${shirt}"/>`];
  if (ch.zombie) o.push(`<path d="M-34 -14 l14 22 l10 -18 l12 20 l12 -22 l10 18 l10 -16 v6 h-68z" fill="${shirt}"/>` + circle([12, -60], 9, PALETTE.red2) + circle([-14, -32], 6, PALETTE.red2));
  if (ex.includes("hood")) o.push(`<rect x="-34" y="-98" width="68" height="26" rx="12" fill="${ch.shirt2}"/><rect x="-4" y="-70" width="8" height="50" rx="3" fill="${ch.shirt2}"/>`);
  if (ex.includes("collar")) o.push(`<rect x="-34" y="-98" width="68" height="22" rx="10" fill="${ch.shirt2}"/>`);
  if (ex.includes("cross")) o.push(`<rect x="-8" y="-80" width="16" height="40" fill="${PALETTE.red}"/><rect x="-20" y="-68" width="40" height="16" fill="${PALETTE.red}"/>`);
  if (ex.includes("coat")) o.push(`<path d="M-14 -98 L0 -60 L14 -98Z" fill="#4f6070"/><rect x="-2" y="-60" width="4" height="64" fill="#c9c5b8"/><rect x="8" y="-34" width="20" height="22" rx="3" fill="#dcd8cb"/>`);
  if (ex.includes("badge")) o.push(`<rect x="6" y="-70" width="22" height="14" rx="3" fill="#d8ccb2"/>`);
  return o.join("");
}

/**
 * Dibuja un personaje.
 * @param {object} c  { type, x, y (línea del suelo o cadera si grounded=false), scale, facing, prop, colors{} }
 * @param {object} pose  pose completa (BASE_POSE + valores animados)
 * @param {number} t  tiempo (para parpadeo y boca hablando)
 */
export function drawCharacter(c, pose, t = 0) {
  const ch = { ...(CHARACTERS[c.type] || CHARACTERS.persona), ...(c.colors || {}) };
  const s = (c.scale || 1) * (ch.scale || 1);
  const skin = ch.skin || PALETTE.skin;
  const sk = skeleton(pose);
  const L = LIMBS;
  const back = shade(ch.shirt, 0.82), pantsB = shade(ch.pants, 0.8);
  const prop = c.prop || "none";
  const o = [];
  // pierna y brazo de atrás
  for (const [lg, col] of [[sk.legB, pantsB]]) {
    o.push(line(lg.hp, lg.k, col, 20) + line(lg.k, lg.ft, col, 20));
    o.push(`<g transform="translate(${f(lg.ft[0])},${f(lg.ft[1])}) rotate(${f(-lg.shin)})"><rect x="-8" y="-4" width="30" height="13" rx="5" fill="${PALETTE.ink}"/></g>`);
  }
  if (c.propHand === "back") o.push(propSVG(prop, sk.armB.h, sk.armB.fore, pose.propAngle));
  // segundo objeto opcional en la mano de atrás (p. ej. tubo en una mano y bate en la otra)
  if (c.prop2 && c.prop2 !== "none" && !c.prop2Front) o.push(propSVG(c.prop2, sk.armB.h, sk.armB.fore, c.prop2Angle ?? pose.propAngle));
  o.push(line(sk.armB.s, sk.armB.e, back, 18) + line(sk.armB.e, sk.armB.h, back, 18) + circle(sk.armB.h, L.hand, shade(skin, 0.9)));
  // pierna de adelante
  o.push(line(sk.legF.hp, sk.legF.k, ch.pants, 20) + line(sk.legF.k, sk.legF.ft, ch.pants, 20));
  o.push(`<g transform="translate(${f(sk.legF.ft[0])},${f(sk.legF.ft[1])}) rotate(${f(-sk.legF.shin)})"><rect x="-8" y="-4" width="30" height="13" rx="5" fill="${PALETTE.ink}"/></g>`);
  // torso y cabeza
  o.push(`<g transform="rotate(${f(pose.torso)})">${torsoSVG(ch, ch.shirt)}</g>`);
  o.push(`<g transform="translate(${f(sk.neck[0])},${f(sk.neck[1])}) rotate(${f(pose.torso + pose.head)}) translate(0,-50)">${headSVG(ch, pose, skin, t)}</g>`);
  // segundo objeto delante del cuerpo (prop2Front): se dibuja sobre piernas y torso, con la mano de atrás encima
  if (c.prop2 && c.prop2 !== "none" && c.prop2Front) {
    o.push(propSVG(c.prop2, sk.armB.h, sk.armB.fore, c.prop2Angle ?? pose.propAngle));
    o.push(circle(sk.armB.h, L.hand, shade(skin, 0.9)));
  }
  // brazo de adelante + utilería
  const propBehind = prop === "bat" && c.propHand !== "back";
  if (propBehind) o.push(propSVG(prop, sk.armF.h, sk.armF.fore, pose.propAngle));
  o.push(line(sk.armF.s, sk.armF.e, ch.shirt, 18) + line(sk.armF.e, sk.armF.h, ch.shirt, 18));
  const ex = ch.extras || [];
  const mid = [(sk.armF.s[0] + sk.armF.e[0]) / 2, (sk.armF.s[1] + sk.armF.e[1]) / 2];
  if (ex.includes("bandage")) o.push(circle(mid, 10, "#f2f2f2") + circle(mid, 3.5, PALETTE.red));
  if (ex.includes("scar")) o.push(circle(mid, 9, "#d99a7c") + circle(mid, 4, "#b5655a"));
  o.push(circle(sk.armF.h, L.hand, skin));
  if (!propBehind && c.propHand !== "back") o.push(propSVG(prop, sk.armF.h, sk.armF.fore, pose.propAngle));
  const lift = c.grounded === false ? 0 : groundOffset(pose);
  const tr = `translate(${f(c.x)},${f(c.y - (lift - pose.bob) * s)}) scale(${f(s * (c.facing === -1 ? -1 : 1))},${f(s)}) rotate(${f(pose.R)})`;
  return `<g transform="${tr}">${o.join("")}</g>`;
}
