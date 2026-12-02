// StickMotion — evalúa una animación (spec) en un instante y devuelve el SVG del fotograma.
import { BASE_POSE, drawCharacter } from "./rig.js";
import { ACTIONS, EASE } from "./actions.js";

const NUMERIC = Object.keys(BASE_POSE).filter((k) => typeof BASE_POSE[k] === "number");
const lerp = (a, b, x) => a + (b - a) * x;

function blendPose(a, b, w) {
  const o = { ...a };
  for (const k of NUMERIC) o[k] = lerp(a[k] ?? BASE_POSE[k], b[k] ?? BASE_POSE[k], w);
  for (const k of ["mouth"]) o[k] = w < 0.5 ? a[k] : b[k];
  return o;
}

function actionPose(seg, t) {
  const a = ACTIONS[seg.action];
  if (!a) throw new Error(`Acción desconocida: ${seg.action}`);
  const local = t - seg.start;
  return { ...BASE_POSE, ...a.fn(local, seg.end - seg.start, seg.params || {}), ...(seg.pose || {}) };
}

/** Pose del personaje en el instante t: acciones con fundido + claves manuales encima. */
export function poseAt(ch, t, blend = 0.3) {
  const segs = (ch.actions && ch.actions.length ? ch.actions : [{ action: "idle", start: 0, end: 1e9 }])
    .map((s) => ({ ...s, start: s.start ?? 0, end: s.end ?? 1e9 })).sort((a, b) => a.start - b.start);
  let cur = segs.findIndex((s) => t >= s.start && t < s.end);
  if (cur < 0) cur = t < segs[0].start ? 0 : segs.length - 1;
  let pose = actionPose(segs[cur], Math.max(segs[cur].start, Math.min(t, segs[cur].end)));
  const prev = segs[cur - 1];
  const bl = segs[cur].blend ?? blend;
  if (prev && t - segs[cur].start < bl) {
    const w = EASE.inOut((t - segs[cur].start) / bl);
    pose = blendPose(actionPose(prev, Math.min(t, prev.end)), pose, w);
  }
  if (ch.keys && ch.keys.length) {
    const ks = [...ch.keys].sort((a, b) => a.t - b.t);
    let i = ks.findIndex((k) => k.t > t);
    const a = i <= 0 ? ks[i === 0 ? 0 : ks.length - 1] : ks[i - 1], b = i <= 0 ? a : ks[i];
    const x = a === b ? 0 : (EASE[b.ease || "inOut"] || EASE.inOut)((t - a.t) / (b.t - a.t));
    for (const k of new Set([...Object.keys(a.pose || {}), ...Object.keys(b.pose || {})])) {
      const va = a.pose?.[k] ?? pose[k], vb = b.pose?.[k] ?? pose[k];
      pose[k] = typeof va === "number" && typeof vb === "number" ? lerp(va, vb, x) : (x < 0.5 ? va : vb);
    }
  }
  if (ch.expression) pose.mouth = ch.expression;
  return pose;
}

/** Interpola la trayectoria (x, y, scale, facing) con su easing. */
export function placeAt(ch, t) {
  const path = ch.path && ch.path.length ? [...ch.path].sort((a, b) => a.t - b.t) : [{ t: 0, x: ch.x ?? 540, y: ch.y ?? 1700 }];
  let i = path.findIndex((k) => k.t > t);
  const a = i <= 0 ? path[i === 0 ? 0 : path.length - 1] : path[i - 1], b = i <= 0 ? a : path[i];
  const x = a === b ? 0 : (EASE[b.ease || "inOut"] || EASE.inOut)((t - a.t) / (b.t - a.t));
  const pick = (k, def) => lerp(a[k] ?? ch[k] ?? def, b[k] ?? a[k] ?? ch[k] ?? def, x);
  return {
    x: pick("x", 540), y: pick("y", 1700), scale: pick("scale", ch.scale ?? 1.8),
    facing: (x < 0.5 ? a.facing : b.facing) ?? ch.facing ?? 1,
  };
}

function backgroundSVG(spec, bgHref) {
  if (bgHref) return `<image href="${bgHref}" x="0" y="0" width="${spec.width}" height="${spec.height}" preserveAspectRatio="none"/>`;
  if (spec.background && spec.background.startsWith("#")) return `<rect width="100%" height="100%" fill="${spec.background}"/>`;
  return "";
}

/** SVG completo del fotograma en el instante t. */
export function frameSVG(spec, t, opts = {}) {
  const W = spec.width || 1080, H = spec.height || 1920;
  const chars = [...(spec.characters || [])].sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
  const body = chars.map((ch) => {
    if ((ch.from ?? -1) > t || (ch.to ?? 1e9) < t) return "";
    const pl = placeAt(ch, t);
    const pose = poseAt(ch, t, spec.blend ?? 0.3);
    return drawCharacter({ ...ch, ...pl }, pose, t + (ch.timeOffset || 0));
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${backgroundSVG({ ...spec, width: W, height: H }, opts.bgHref)}${body}</svg>`;
}

export function specDuration(spec) {
  if (spec.duration) return spec.duration;
  let m = 1;
  for (const ch of spec.characters || []) for (const s of ch.actions || []) if (s.end && s.end < 1e8) m = Math.max(m, s.end);
  return m;
}
