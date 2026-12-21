const { PI, sin, cos, exp, sqrt, atan2, hypot, log10 } = Math;
const tau = 2 * PI;
type Control = [
  name: string,
  min: number,
  max: number,
  step: number,
  initial: number,
  unit: string,
];
export type Plot = {
  x: string;
  y: string;
  max: number;
  min?: number;
  log?: boolean;
  dots?: boolean;
  curves: ((x: number) => number)[];
  labels: string[];
};
type Experiment = {
  name: string;
  tip: string;
  controls: Control[];
  compute: (...args: number[]) => {
    metrics: [string, number, string][];
    plots: Plot[];
  };
};
const volts: Control = ["Source E", 1, 24, 1, 6, "V"],
  res: Control = ["Résistance R", 10, 500, 10, 100, "Ω"],
  cap: Control = ["Capacité C", 1, 100, 1, 10, "µF"],
  coil: Control = ["Inductance L", 10, 500, 10, 100, "mH"],
  freq: Control = ["Fréquence", 10, 500, 10, 50, "Hz"];
export function firstOrder(start: number, end: number, t: number, T: number) {
  return end + (start - end) * exp(-t / T);
}
// Réponse libre en tension, normalisée par U(0), pour un courant initial nul.
export function freeRLC(t: number, w: number, a: number) {
  const d = a * a - w * w;
  if (Math.abs(d) < 1e-10 * w * w) return (1 + a * t) * exp(-a * t);
  if (d < 0) {
    const b = sqrt(-d);
    return exp(-a * t) * (cos(b * t) + (a * sin(b * t)) / b);
  }
  const b = sqrt(d);
  return ((a + b) * exp((-a + b) * t) - (a - b) * exp((-a - b) * t)) / (2 * b);
}
export function transfer(mode: string, r: number, q = 1) {
  const second = mode === "bp" || mode === "lp2";
  const real = second ? 1 - r * r : 1,
    imag = second ? r / q : r;
  const diff = mode === "hp" || mode === "bp";
  return {
    gain: (diff ? imag : 1) / hypot(real, imag),
    phase: (((diff ? PI / 2 : 0) - atan2(imag, real)) * 180) / PI,
  };
}
function bode(mode: string, name: string): Experiment {
  const second = ["bp", "lp2"].includes(mode);
  return {
    name,
    tip: second
      ? "Repérez la pulsation propre. Diminuez R pour augmenter la sélectivité."
      : "Doublez C et suivez le déplacement de la coupure à −3 dB.",
    controls: second ? [res, cap, coil] : [res, cap],
    compute: (R, c, l) => {
      const C = c * 1e-6,
        L = l * 1e-3,
        f = 1 / (tau * (second ? sqrt(L * C) : R * C)),
        q = second ? sqrt(L / C) / R : 1;
      const curves = (phase: boolean): Plot => ({
        x: "f (Hz) · log",
        y: phase ? "Phase (°)" : "Gain (dB)",
        min: f / 100,
        max: f * 100,
        log: true,
        labels: [phase ? "φ" : "G"],
        curves: [
          (x) =>
            phase
              ? transfer(mode, x / f, q).phase
              : 20 * log10(transfer(mode, x / f, q).gain),
        ],
      });
      return {
        metrics: [
          [second ? "f₀" : "Coupure", f, "Hz"],
          second ? ["Qualité", q, ""] : ["Constante", R * C * 1000, "ms"],
        ],
        plots: [curves(false), curves(true)],
      };
    },
  };
}
function divider(parallel: boolean): Experiment {
  return {
    name: parallel ? "Résistances en parallèle" : "Diviseur de tension",
    tip: parallel
      ? "Augmentez R₂ et observez le courant fourni par la source."
      : "À source constante, recherchez les valeurs de R₁ et R₂ qui donnent la moitié de E.",
    controls: [
      volts,
      ["R₁", 10, 500, 10, 100, "Ω"],
      ["R₂", 10, 500, 10, 200, "Ω"],
    ],
    compute: (E, a, b) => {
      const r = parallel ? (a * b) / (a + b) : a + b;
      return {
        metrics: [
          ["Équivalente", r, "Ω"],
          ["Courant", (1000 * E) / r, "mA"],
          ["U₂", parallel ? E : (E * b) / r, "V"],
          ["Puissance", (E * E) / r, "W"],
        ],
        plots: [
          {
            x: "E (V)",
            max: 24,
            y: "I (mA)",
            labels: ["I total"],
            curves: [(x) => (1000 * x) / r],
          },
        ],
      };
    },
  };
}
function transient(rc: boolean): Experiment {
  return {
    name: rc ? "RC · charge et décharge" : "RL · montée et décroissance",
    tip: "À t = τ, il reste 36,8 % de l’écart initial. Comparez montée et décroissance après mise à zéro de la source.",
    controls: [volts, res, rc ? cap : coil],
    compute: (E, R, v) => {
      const T = rc ? (R * v) / 1000 : v / R,
        peak = rc ? E : (1000 * E) / R,
        unit = rc ? "V" : "mA";
      return {
        metrics: [
          ["τ", T, "ms"],
          ["À τ ↑", firstOrder(0, peak, T, T), unit],
          ["Durée ≈", 5 * T, "ms"],
          [
            "Stock final ↑",
            rc ? (v * E * E) / 2000 : (v * (E / R) ** 2) / 2,
            "mJ",
          ],
        ],
        plots: [
          {
            x: "t (ms)",
            y: rc ? "Uc (V)" : "i (mA)",
            max: 6 * T,
            labels: ["Montée", "Descente"],
            curves: [
              (t) => firstOrder(0, peak, t, T),
              (t) => firstOrder(peak, 0, t, T),
            ],
          },
        ],
      };
    },
  };
}
export const experiments: Record<string, Experiment> = {
  series: divider(false),
  parallel: divider(true),
  source: {
    name: "Générateur de Thévenin",
    tip: "Comparez tension à vide et tension en charge. Pour quelle charge la puissance reçue est-elle maximale ?",
    controls: [
      volts,
      ["Interne r", 1, 100, 1, 50, "Ω"],
      ["Charge R", 1, 500, 1, 100, "Ω"],
    ],
    compute: (E, r, R) => ({
      metrics: [
        ["Courant", (E / (r + R)) * 1000, "mA"],
        ["Tension", (E * R) / (r + R), "V"],
        ["Charge", R * (E / (r + R)) ** 2, "W"],
      ],
      plots: [
        {
          x: "Charge (Ω)",
          y: "P (W)",
          max: 500,
          labels: ["Puissance utile"],
          curves: [(x) => x * (E / (r + x)) ** 2],
        },
      ],
    }),
  },
  rc: transient(true),
  rl: transient(false),
  rlc: {
    name: "LC et RLC · régime libre",
    tip: "Le condensateur est initialement chargé à E. Essayez R = 0 puis cherchez le régime critique.",
    controls: [volts, ["Résistance R", 0, 500, 1, 30, "Ω"], coil, cap],
    compute: (E, R, l, c) => {
      const L = l / 1000,
        C = c * 1e-6,
        w = 1 / sqrt(L * C),
        a = R / (2 * L);
      return {
        metrics: [
          ["f₀", w / tau, "Hz"],
          ["R critique", 2 * w * L, "Ω"],
          ["Amortissement", a / w, ""],
          ["Énergie initiale", C * E * E * 500, "mJ"],
        ],
        plots: [
          {
            x: "t (ms)",
            y: "Uc (V)",
            max: Math.max((5000 * tau) / w, (10000 * a) / (w * w)),
            labels: [
              R === 0
                ? "Libre"
                : Math.abs(a - w) < 1e-7
                  ? "Critique"
                  : a < w
                    ? "Pseudo-périodique"
                    : "Apériodique",
            ],
            curves: [(x) => E * freeRLC(x / 1000, w, a)],
          },
        ],
      };
    },
  },
  scope: {
    name: "Oscilloscope à deux voies",
    tip: "Une phase positive avance la voie B. Mesurez l’écart entre deux maxima voisins.",
    controls: [
      freq,
      ["Amplitude A", 1, 10, 1, 4, "V"],
      ["Amplitude B", 1, 10, 1, 2, "V"],
      ["Phase de B", -180, 180, 5, -60, "°"],
    ],
    compute: (f, A, B, p) => ({
      metrics: [
        ["Période", 1000 / f, "ms"],
        ["Retard B", ((-p / 360) * 1000) / f, "ms"],
        ["A efficace", A / sqrt(2), "V"],
      ],
      plots: [
        {
          x: "t (ms)",
          y: "u (V)",
          max: 2000 / f,
          labels: ["Voie A", "Voie B"],
          curves: [
            (t) => A * sin((tau * f * t) / 1000),
            (t) => B * sin((tau * f * t) / 1000 + (p * PI) / 180),
          ],
        },
      ],
    }),
  },
  lp: bode("lp", "RC · passe-bas"),
  hp: bode("hp", "RC · passe-haut"),
  bp: bode("bp", "RLC · passe-bande et résonance"),
  lp2: bode("lp2", "RLC · passe-bas"),
  spectrum: {
    name: "Spectre et filtrage RC",
    tip: "Entrée formée de deux sinus de fréquences f et 3f. Comparez les amplitudes avant et après filtrage passe-bas.",
    controls: [freq, ["Harmonique 3", 0, 3, 0.1, 1, "V"], res, cap],
    compute: (f, A, R, C) => {
      const fc = 1e6 / (tau * R * C),
        term = (n: number, t: number) => {
          const h = transfer("lp", (n * f) / fc);
          return h.gain * sin((tau * n * f * t) / 1000 + (h.phase * PI) / 180);
        };
      return {
        metrics: [
          ["Coupure", fc, "Hz"],
          ["Sortie à f", 2 * transfer("lp", f / fc).gain, "V"],
          ["Sortie à 3f", A * transfer("lp", (3 * f) / fc).gain, "V"],
        ],
        plots: [
          {
            x: "t (ms)",
            y: "u (V)",
            max: 2000 / f,
            labels: ["Entrée", "Sortie"],
            curves: [
              (t) =>
                2 * sin((tau * f * t) / 1000) +
                A * sin((3 * tau * f * t) / 1000),
              (t) => 2 * term(1, t) + A * term(3, t),
            ],
          },
          {
            x: "f (Hz)",
            y: "Crête (V)",
            max: 4 * f,
            labels: ["Spectre initial", "Filtré"],
            dots: true,
            curves: [
              (x) => (x === f ? 2 : x === 3 * f ? A : 0),
              (x) =>
                (x === f ? 2 : x === 3 * f ? A : 0) *
                transfer("lp", x / fc).gain,
            ],
          },
        ],
      };
    },
  },
  sample: {
    name: "Acquisition et échantillonnage",
    tip: "Réduisez la fréquence d’acquisition sous le double de la fréquence du signal. Observez le repliement.",
    controls: [freq, ["Acquisition", 100, 2000, 50, 400, "Hz"]],
    compute: (f, fe) => ({
      metrics: [
        ["Pas", 1000 / fe, "ms"],
        ["Fréquence apparente", Math.abs(f - fe * Math.round(f / fe)), "Hz"],
      ],
      plots: [
        {
          x: "t (ms)",
          y: "u (V)",
          max: 50,
          labels: ["Signal", "Échantillons"],
          curves: [
            (t) => cos((tau * f * t) / 1000),
            (t) => cos((tau * f * Math.floor((t * fe) / 1000 + 1e-9)) / fe),
          ],
        },
      ],
    }),
  },
  flux: {
    name: "Induction · spire en rotation",
    tip: "L’angle entre la normale à la spire et B croît à vitesse constante. Repérez les instants où le flux est maximal.",
    controls: [
      ["Champ B", 10, 500, 10, 100, "mT"],
      ["Surface", 1, 100, 1, 50, "cm²"],
      freq,
      ["Spires", 1, 200, 1, 50, ""],
    ],
    compute: (b, s, f, n) => {
      const flux = n * b * s * 1e-7,
        w = tau * f;
      return {
        metrics: [
          ["Flux lié crête", flux * 1000, "mWb"],
          ["F.é.m. crête", flux * w, "V"],
        ],
        plots: [
          {
            x: "t (ms)",
            y: "Φ (mWb)",
            max: 2000 / f,
            labels: ["Flux lié"],
            curves: [(t) => 1000 * flux * cos((w * t) / 1000)],
          },
          {
            x: "t (ms)",
            y: "e (V)",
            max: 2000 / f,
            labels: ["F.é.m."],
            curves: [(t) => flux * w * sin((w * t) / 1000)],
          },
        ],
      };
    },
  },
  transformer: {
    name: "Transformateur parfait",
    tip: "Les tensions indiquées sont efficaces. Testez un rapport de spires inférieur puis supérieur à 1.",
    controls: [
      ["Primaire", 1, 24, 1, 12, "V"],
      ["Spires N₁", 10, 500, 10, 100, ""],
      ["Spires N₂", 10, 500, 10, 50, ""],
    ],
    compute: (u, a, b) => ({
      metrics: [
        ["Rapport", b / a, ""],
        ["Secondaire", (u * b) / a, "V"],
      ],
      plots: [
        {
          x: "t (ms)",
          y: "u (V)",
          max: 40,
          labels: ["Primaire", "Secondaire"],
          curves: [1, b / a].map(
            (k) => (t) => sqrt(2) * u * k * sin((PI * t) / 10),
          ),
        },
      ],
    }),
  },
  motor: {
    name: "Machine à courant continu",
    tip: "En régime établi, le couple baisse quand la vitesse augmente. Au-delà de la vitesse à vide idéale, la machine devient génératrice.",
    controls: [
      volts,
      ["Induit R", 1, 20, 1, 3, "Ω"],
      ["Constante K", 0.01, 0.3, 0.01, 0.1, "V·s/rad"],
      ["Vitesse", 0, 300, 5, 40, "rad/s"],
    ],
    compute: (U, R, K, w) => ({
      metrics: [
        ["F.é.m.", K * w, "V"],
        ["Courant", (U - K * w) / R, "A"],
        ["Couple", (K * (U - K * w)) / R, "N·m"],
      ],
      plots: [
        {
          x: "ω (rad/s)",
          y: "Couple (N·m)",
          max: Math.max(w, (1.2 * U) / K),
          labels: ["Couple électromagnétique"],
          curves: [(x) => (K * (U - K * x)) / R],
        },
      ],
    }),
  },
};
export function validSettings(key: string, v: number[]) {
  if (!Object.hasOwn(experiments, key) || !Array.isArray(v)) return false;
  const controls = experiments[key].controls;
  return (
    controls.length === v.length &&
    v.every(
      (x, i) =>
        Number.isFinite(x) && x >= controls[i][1] && x <= controls[i][2],
    )
  );
}
