// StickMotion — biblioteca de acciones procedurales (ciclos y gestos).
// Cada acción recibe (t local en segundos, duración, params) y devuelve los valores de pose que cambia.

const S = Math.sin, C = Math.cos, PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const EASE = {
  linear: (x) => x,
  in: (x) => x * x,
  out: (x) => 1 - (1 - x) * (1 - x),
  inOut: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
  back: (x) => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2),
  hold: () => 0,
};
const seg = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a), 0, 1);

/** Brazo "con bate listo": mano adelante a la altura del pecho, bate hacia arriba. */
const batReady = { armF: 62, elbF: 78, propAngle: 55 };

export const ACTIONS = {
  idle: {
    desc: "De pie, respirando, balanceo suave.",
    params: { intensity: 1 },
    fn: (t, d, p) => {
      const k = p.intensity ?? 1;
      return { torso: 1.5 * k * S(t * 1.6), head: 2 * k * S(t * 0.9), armF: 8 + 3 * k * S(t * 1.6), armB: -8 - 3 * k * S(t * 1.6 + 0.4), bob: 1.2 * k * S(t * 3.2) };
    },
  },
  walk: {
    desc: "Caminar (ciclo). Combínalo con una trayectoria x/y.",
    params: { speed: 1, armSwing: 1 },
    fn: (t, d, p) => {
      const ph = 2 * PI * 1.7 * (p.speed ?? 1) * t, sw = p.armSwing ?? 1;
      return {
        torso: 4, head: -2,
        legF: 24 * S(ph), kneeF: -Math.max(0, 42 * S(ph - 1.3)),
        legB: -24 * S(ph), kneeB: -Math.max(0, 42 * S(ph + PI - 1.3)),
        armF: -20 * sw * S(ph), elbF: 18, armB: 20 * sw * S(ph), elbB: 18,
        bob: 3 * Math.abs(C(ph)),
      };
    },
  },
  run: {
    desc: "Correr (ciclo).",
    params: { speed: 1 },
    fn: (t, d, p) => {
      const ph = 2 * PI * 2.6 * (p.speed ?? 1) * t;
      return {
        torso: 13, head: -6,
        legF: 42 * S(ph), kneeF: -Math.max(10, 85 * S(ph - 1.1)),
        legB: -42 * S(ph), kneeB: -Math.max(10, 85 * S(ph + PI - 1.1)),
        armF: -48 * S(ph), elbF: 85, armB: 48 * S(ph), elbB: 85,
        bob: 7 * Math.abs(C(ph)), mouth: "open",
      };
    },
  },
  climb_stairs: {
    desc: "Subir escaleras rodilla arriba. Usa una trayectoria en diagonal. holdBat=true mantiene el bate empuñado.",
    params: { speed: 1, holdBat: false },
    fn: (t, d, p) => {
      const ph = 2 * PI * 1.5 * (p.speed ?? 1) * t;
      const o = {
        torso: 14, head: -8,
        legF: 38 + 30 * S(ph), kneeF: -45 - 40 * S(ph),
        legB: 38 + 30 * S(ph + PI), kneeB: -45 - 40 * S(ph + PI),
        armF: -30 * S(ph), elbF: 40, armB: 30 * S(ph), elbB: 40,
        bob: 6 * Math.abs(S(ph)),
      };
      if (p.holdBat) Object.assign(o, { armF: 62 + 8 * S(ph), elbF: 78, propAngle: 50 + 6 * S(ph) });
      return o;
    },
  },
  hold_bat: {
    desc: "De pie con el bate empuñado, listo, respirando.",
    params: {},
    fn: (t) => ({ ...batReady, torso: 3 + 1.5 * S(t * 1.6), armB: -14, elbB: 30, legF: 10, legB: -10, bob: 1.2 * S(t * 3.2), brows: 1, mouth: "flat" }),
  },
  swing_bat: {
    desc: "Batazo: carga atrás y golpe hacia adelante (dura lo que dure el segmento).",
    params: { impact: 0.55 },
    fn: (t, d, p) => {
      const x = t / Math.max(0.2, d), im = p.impact ?? 0.55;
      const wind = EASE.out(seg(x, 0, im * 0.7)), hit = EASE.in(seg(x, im * 0.7, im)), rec = EASE.inOut(seg(x, im, 1));
      const armF = 62 + (200 - 62) * wind + (70 - 200) * hit + (62 - 70) * rec;
      const torso = 3 - 14 * wind + 30 * hit - 16 * rec;
      const propAngle = 55 + 30 * wind - 40 * hit + 5 * rec;
      return { armF, elbF: 40 + 30 * rec, torso, armB: -20 + 40 * hit, elbB: 40, legF: 18, kneeF: -10, legB: -18, propAngle, mouth: hit > 0 ? "open" : "flat", brows: 1 };
    },
  },
  hands_up: {
    desc: "Manos en alto (rendición); wave>0 las agita.",
    params: { wave: 0.3, elbow: 20 },
    fn: (t, d, p) => {
      const w = p.wave ?? 0.3, e = p.elbow ?? 20;
      return { armF: 145 + 6 * w * S(t * 6), elbF: e, armB: -145 - 6 * w * S(t * 6 + 1), elbB: -e, torso: -2, head: 3 * S(t * 2), mouth: "fear" };
    },
  },
  point: {
    desc: "Señalar al frente con el brazo extendido.",
    params: { height: 0 },
    fn: (t, d, p) => ({ armF: 88 + (p.height ?? 0) + 3 * S(t * 4), elbF: 4, armB: -10, torso: 4, mouth: "open" }),
  },
  shout: {
    desc: "Gritar amenazando: inclinado, brazo señalando, sacudidas.",
    params: { intensity: 1 },
    fn: (t, d, p) => {
      const k = p.intensity ?? 1;
      return { torso: 9 + 5 * k * S(t * 9), head: -6 + 4 * S(t * 7), armF: 82 + 12 * k * S(t * 11), elbF: 8, armB: -25, elbB: 50, legF: 14, legB: -14, mouth: S(t * 9) > -0.4 ? "open" : "flat", brows: 1 };
    },
  },
  talk: {
    desc: "Hablar con gestos de manos.",
    params: {},
    fn: (t) => ({ armF: 30 + 18 * S(t * 3.3), elbF: 60 + 15 * S(t * 4.1), armB: -12, torso: 2 + 2 * S(t * 2), head: 4 * S(t * 2.5), mouth: "talk" }),
  },
  grab_hold: {
    desc: "Sujetar a alguien con el brazo delantero extendido (como el traidor con el niño).",
    params: { struggle: 1 },
    fn: (t, d, p) => {
      const k = p.struggle ?? 1;
      return { armF: 66 + 6 * k * S(t * 7), elbF: 22, armB: -18 - 8 * S(t * 3), elbB: 40, torso: 6 + 3 * k * S(t * 7), legF: 16, legB: -14, mouth: "flat", brows: 1 };
    },
  },
  struggle: {
    desc: "Forcejear (sujetado): brazos y piernas agitándose.",
    params: { intensity: 1 },
    fn: (t, d, p) => {
      const k = p.intensity ?? 1;
      return { armF: 120 + 35 * k * S(t * 9), elbF: 30 + 20 * S(t * 8), armB: -120 - 35 * k * S(t * 9 + 1), elbB: -30, legF: 18 * k * S(t * 7), kneeF: -20, legB: -18 * k * S(t * 7), kneeB: -20, torso: -6 + 5 * S(t * 6), head: 8 * S(t * 8), mouth: "open" };
    },
  },
  lie_hurt: {
    desc: "Acostado herido (usa grounded=false y la y del suelo), respira y estira un brazo.",
    params: { reach: 0.5 },
    fn: (t, d, p) => ({ R: -88, torso: 0, head: 8 + 4 * S(t * 1.2), armF: 30 + 25 * (p.reach ?? 0.5) * (0.5 + 0.5 * S(t * 1.1)), elbF: 20, armB: -10, legF: 8, kneeF: -20 + 6 * S(t), legB: -4, bob: 1.5 * S(t * 2.4), mouth: "frown", eyes: 0.4 + 0.6 * (S(t * 0.7) > -0.7) }),
  },
  hang: {
    desc: "Colgado de un borde con las manos arriba, pataleando (grounded=false).",
    params: { effort: 1 },
    fn: (t, d, p) => {
      const k = p.effort ?? 1;
      return { armF: 176 - 6 * k * S(t * 3), elbF: 6 + 10 * k * Math.max(0, S(t * 3)), armB: -176 + 6 * k * S(t * 3 + 1.5), elbB: -6, legF: 10 + 14 * k * S(t * 5), kneeF: -25, legB: -10 + 14 * k * S(t * 5 + PI), kneeB: -25, torso: 2 * S(t * 2), head: -10, mouth: "flat", brows: 1 };
    },
  },
  radio: {
    desc: "Hablar o escuchar por walkie-talkie (prop walkie en la mano delantera).",
    params: {},
    fn: (t) => ({ armF: 100, elbF: 75, propAngle: 0, armB: -10, head: -6 + 3 * S(t * 2), torso: 3, mouth: "talk" }),
  },
  fear: {
    desc: "Asustado: retrocede, manos frente a la cara.",
    params: {},
    fn: (t) => ({ armF: 110, elbF: 95, armB: -110, elbB: -95, torso: -8 + 2 * S(t * 12), head: -5, legF: 14, legB: -10, mouth: "fear" }),
  },
  zombie_walk: {
    desc: "Andar zombi: brazos al frente, cojera lenta.",
    params: { speed: 1 },
    fn: (t, d, p) => {
      const ph = 2 * PI * 0.9 * (p.speed ?? 1) * t;
      return { torso: 10 + 3 * S(ph * 2), head: 12 * S(ph * 0.5), legF: 16 * S(ph), kneeF: -Math.max(0, 25 * S(ph - 1.2)), legB: -16 * S(ph), kneeB: -10, armF: 82 + 6 * S(ph * 2), elbF: 8, armB: 74 + 6 * S(ph * 2 + 1), elbB: 10, bob: 3 * Math.abs(C(ph)) };
    },
  },
  look_around: {
    desc: "Mirar a los lados, alerta.",
    params: {},
    fn: (t) => ({ head: 14 * S(t * 1.4), torso: 3 * S(t * 1.4), armF: 10, armB: -10, brows: 1, mouth: "flat" }),
  },
  balance: {
    desc: "Haciendo equilibrio en un borde: brazos abiertos que oscilan, cuerpo tambaleándose.",
    params: { intensity: 1 },
    fn: (t, d, p) => {
      const k = p.intensity ?? 1;
      return { armF: 95 + 18 * k * S(t * 4.2), elbF: 10, armB: -95 + 18 * k * S(t * 4.2), elbB: -10, torso: 7 * k * S(t * 2.1), head: -5 * S(t * 2.1), legF: 6 + 4 * S(t * 2.1), legB: -6, mouth: "fear" };
    },
  },
  wave: {
    desc: "Saludar con la mano.",
    params: {},
    fn: (t) => ({ armF: 150, elbF: 20 + 28 * S(t * 10), armB: -8, mouth: "smile" }),
  },
  fall: {
    desc: "Caer de espaldas (rota todo el cuerpo durante el segmento).",
    params: { angle: -90 },
    fn: (t, d, p) => {
      const x = EASE.in(seg(t, 0, d));
      return { R: (p.angle ?? -90) * x, armF: 60 + 90 * x + 20 * S(t * 15), armB: -60 - 90 * x, legF: 20 * x, legB: 10 * x, mouth: "open" };
    },
  },
};

export function listActions() {
  return Object.entries(ACTIONS).map(([name, a]) => ({ name, description: a.desc, params: a.params }));
}
