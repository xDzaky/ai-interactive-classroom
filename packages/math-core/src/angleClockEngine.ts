/**
 * angleClockEngine.ts — V13 Geometry Core Engines:
 * 1. Angle Classification (7 Indonesian textbook categories: Nol, Lancip, Siku-Siku, Tumpul, Lurus, Refleks, Penuh)
 * 2. Exact Analog Clock Angle Solver (HH:MM -> θ_pendek, θ_panjang, Δθ + KaTeX steps)
 * 3. Parallel Lines & Transversal 8-Angle Analyzer (A1..A4, B1..B4) + Algebraic Angle Equation Solver
 * 4. Fold & Rotational Symmetry Catalog (all 12 textbook 2D shapes)
 */

export type AngleClassId =
  | "nol"
  | "lancip"
  | "siku"
  | "tumpul"
  | "lurus"
  | "refleks"
  | "penuh";

export interface AngleClassification {
  id: AngleClassId;
  label: string;
  rangeText: string;
  color: string;
}

export function classifyAngleDeg(deg: number): AngleClassification {
  const norm = Math.abs(deg);
  if (norm < 1e-4) {
    return { id: "nol", label: "Sudut Nol", rangeText: "0°", color: "#64748B" };
  }
  if (norm < 90 - 1e-4) {
    return { id: "lancip", label: "Sudut Lancip", rangeText: "0° < θ < 90°", color: "#16A34A" };
  }
  if (Math.abs(norm - 90) <= 1e-4) {
    return { id: "siku", label: "Sudut Siku-Siku", rangeText: "90°", color: "#2563EB" };
  }
  if (norm < 180 - 1e-4) {
    return { id: "tumpul", label: "Sudut Tumpul", rangeText: "90° < θ < 180°", color: "#D97706" };
  }
  if (Math.abs(norm - 180) <= 1e-4) {
    return { id: "lurus", label: "Sudut Lurus", rangeText: "180°", color: "#7C3AED" };
  }
  if (norm < 360 - 1e-4) {
    return { id: "refleks", label: "Sudut Refleks", rangeText: "180° < θ < 360°", color: "#E11D48" };
  }
  return { id: "penuh", label: "Putaran Penuh", rangeText: "360°", color: "#0F172A" };
}

export interface ClockAngleResult {
  hours: number;
  minutes: number;
  hourHandDeg: number;
  minuteHandDeg: number;
  smallerAngleDeg: number;
  reflexAngleDeg: number;
  classification: AngleClassification;
  stepsLatex: string[];
}

function fmtAngle(v: number): string {
  const r = Math.round(v * 100) / 100;
  return Number.isInteger(r) ? String(r) : String(r);
}

/**
 * Exact textbook analog clock angle solver:
 *   θ_pendek = ((H % 12) + M / 60) * 30°
 *   θ_panjang = M * 6°
 *   Δθ = min(|θ_1 - θ_2|, 360° - |θ_1 - θ_2|)
 */
export function solveClockAngle(hours: number, minutes: number): ClockAngleResult {
  const h12 = ((Math.floor(hours) % 12) + 12) % 12;
  const m = ((minutes % 60) + 60) % 60;
  const hourHandDeg = (h12 + m / 60) * 30;
  const minuteHandDeg = m * 6;
  const rawDiff = Math.abs(hourHandDeg - minuteHandDeg);
  const smallerAngleDeg = Math.min(rawDiff, 360 - rawDiff);
  const reflexAngleDeg = 360 - smallerAngleDeg;

  const stepsLatex = [
    `\\theta_{\\text{pendek}} = \\left(${h12} + \\frac{${m}}{60}\\right) \\times 30^\\circ = ${fmtAngle(hourHandDeg)}^\\circ`,
    `\\theta_{\\text{panjang}} = ${m} \\times 6^\\circ = ${fmtAngle(minuteHandDeg)}^\\circ`,
    `\\Delta\\theta = \\left|${fmtAngle(hourHandDeg)}^\\circ - ${fmtAngle(minuteHandDeg)}^\\circ\\right| = ${fmtAngle(rawDiff)}^\\circ${rawDiff > 180 ? ` \\implies 360^\\circ - ${fmtAngle(rawDiff)}^\\circ = ${fmtAngle(smallerAngleDeg)}^\\circ` : ""}`,
  ];

  return {
    hours: h12,
    minutes: m,
    hourHandDeg,
    minuteHandDeg,
    smallerAngleDeg,
    reflexAngleDeg,
    classification: classifyAngleDeg(smallerAngleDeg),
    stepsLatex,
  };
}

// ─── Parallel Lines & Transversal (A1..A4, B1..B4) ───────────────────────────

export type TransversalRelationId =
  | "sehadap"
  | "bertolak_belakang"
  | "berpelurus"
  | "dalam_berseberangan"
  | "luar_berseberangan"
  | "dalam_sepihak"
  | "luar_sepihak";

export interface TransversalRelationSpec {
  id: TransversalRelationId;
  label: string;
  property: "sama_besar" | "jumlah_180";
  propertyText: string;
  pairs: Array<[string, string]>;
}

/**
 * Standard Indonesian textbook numbering (MODUL_MATEMATIKA_MEITRIA-LAILY.pdf):
 * Line a (top):    A1 (top-left, obtuse) | A2 (top-right, acute)
 *                  A4 (bot-left, acute)  | A3 (bot-right, obtuse)
 * Line b (bottom): B1 (top-left, obtuse) | B2 (top-right, acute)
 *                  B4 (bot-left, acute)  | B3 (bot-right, obtuse)
 */
export const TRANSVERSAL_RELATIONS: TransversalRelationSpec[] = [
  {
    id: "sehadap",
    label: "Sehadap",
    property: "sama_besar",
    propertyText: "Sama besar (∠A = ∠B)",
    pairs: [["A1", "B1"], ["A2", "B2"], ["A3", "B3"], ["A4", "B4"]],
  },
  {
    id: "bertolak_belakang",
    label: "Bertolak Belakang",
    property: "sama_besar",
    propertyText: "Sama besar",
    pairs: [["A1", "A3"], ["A2", "A4"], ["B1", "B3"], ["B2", "B4"]],
  },
  {
    id: "berpelurus",
    label: "Berpelurus (180°)",
    property: "jumlah_180",
    propertyText: "Berjumlah 180°",
    pairs: [["A1", "A2"], ["A2", "A3"], ["A3", "A4"], ["A4", "A1"]],
  },
  {
    id: "dalam_berseberangan",
    label: "Dalam Berseberangan",
    property: "sama_besar",
    propertyText: "Sama besar",
    pairs: [["A4", "B2"], ["A3", "B1"]],
  },
  {
    id: "luar_berseberangan",
    label: "Luar Berseberangan",
    property: "sama_besar",
    propertyText: "Sama besar",
    pairs: [["A1", "B3"], ["A2", "B4"]],
  },
  {
    id: "dalam_sepihak",
    label: "Dalam Sepihak",
    property: "jumlah_180",
    propertyText: "Berjumlah 180°",
    pairs: [["A4", "B1"], ["A3", "B2"]],
  },
  {
    id: "luar_sepihak",
    label: "Luar Sepihak",
    property: "jumlah_180",
    propertyText: "Berjumlah 180°",
    pairs: [["A1", "B4"], ["A2", "B3"]],
  },
];

export function computeTransversalAngles(acuteDeg: number): Record<string, number> {
  const a = Math.max(15, Math.min(165, acuteDeg));
  const b = 180 - a;
  return {
    A1: b, A2: a, A3: b, A4: a,
    B1: b, B2: a, B3: b, B4: a,
  };
}

export interface AngleEquationSolution {
  x: number;
  angle1Deg: number;
  angle2Deg: number;
  stepsLatex: string[];
}

/**
 * Solves algebraic angle pair equations:
 * - supplementary: (a1*x + b1) + (a2*x + b2) = 180
 * - complementary: (a1*x + b1) + (a2*x + b2) = 90
 * - equal:         a1*x + b1 = a2*x + b2
 */
export function solveLinearAngleEquation(
  a1: number,
  b1: number,
  a2: number,
  b2: number,
  relation: "supplementary" | "complementary" | "equal",
): AngleEquationSolution | null {
  const fmtTerm = (a: number, b: number) =>
    `${a}x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}`;

  if (relation === "equal") {
    const da = a1 - a2;
    if (Math.abs(da) < 1e-9) return null;
    const x = (b2 - b1) / da;
    const ang = a1 * x + b1;
    return {
      x,
      angle1Deg: ang,
      angle2Deg: ang,
      stepsLatex: [
        `(${fmtTerm(a1, b1)})^\\circ = (${fmtTerm(a2, b2)})^\\circ`,
        `${fmtAngle(da)}x = ${fmtAngle(b2 - b1)} \\implies x = ${fmtAngle(x)}^\\circ`,
        `\\theta_1 = \\theta_2 = ${fmtAngle(ang)}^\\circ`,
      ],
    };
  }

  const target = relation === "supplementary" ? 180 : 90;
  const sumA = a1 + a2;
  const sumB = b1 + b2;
  if (Math.abs(sumA) < 1e-9) return null;
  const x = (target - sumB) / sumA;
  const ang1 = a1 * x + b1;
  const ang2 = a2 * x + b2;
  return {
    x,
    angle1Deg: ang1,
    angle2Deg: ang2,
    stepsLatex: [
      `(${fmtTerm(a1, b1)})^\\circ + (${fmtTerm(a2, b2)})^\\circ = ${target}^\\circ`,
      `${fmtAngle(sumA)}x + ${fmtAngle(sumB)} = ${target} \\implies ${fmtAngle(sumA)}x = ${fmtAngle(target - sumB)}`,
      `x = ${fmtAngle(x)}^\\circ,\\quad \\theta_1 = ${fmtAngle(ang1)}^\\circ,\\; \\theta_2 = ${fmtAngle(ang2)}^\\circ`,
    ],
  };
}

// ─── Fold & Rotational Symmetry Catalog ──────────────────────────────────────

export interface SymmetryShapeSpec {
  id: string;
  name: string;
  foldSymmetry: number | "∞";
  rotationalSymmetry: number | "∞";
  /** Angles in degrees (0 < deg <= 360) where shape maps onto itself */
  rotationAnglesDeg: number[];
  /** Fold axis lines in normalized [-1..1] box coords: [x1, y1, x2, y2] */
  foldAxes: Array<[number, number, number, number]>;
  /** Vertex polygon in normalized [-1..1] coords (empty for circle) */
  vertices: Array<[number, number]>;
  vertexLabels: string[];
}

export const SYMMETRY_SHAPES_CATALOG: SymmetryShapeSpec[] = [
  {
    id: "persegi",
    name: "Persegi",
    foldSymmetry: 4,
    rotationalSymmetry: 4,
    rotationAnglesDeg: [90, 180, 270, 360],
    foldAxes: [
      [0, -1.15, 0, 1.15],
      [-1.15, 0, 1.15, 0],
      [-1.05, -1.05, 1.05, 1.05],
      [-1.05, 1.05, 1.05, -1.05],
    ],
    vertices: [[-0.8, 0.8], [0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]],
    vertexLabels: ["A", "B", "C", "D"],
  },
  {
    id: "persegi_panjang",
    name: "Persegi Panjang",
    foldSymmetry: 2,
    rotationalSymmetry: 2,
    rotationAnglesDeg: [180, 360],
    foldAxes: [
      [0, -0.95, 0, 0.95],
      [-1.15, 0, 1.15, 0],
    ],
    vertices: [[-0.95, 0.6], [0.95, 0.6], [0.95, -0.6], [-0.95, -0.6]],
    vertexLabels: ["A", "B", "C", "D"],
  },
  {
    id: "belah_ketupat",
    name: "Belah Ketupat",
    foldSymmetry: 2,
    rotationalSymmetry: 2,
    rotationAnglesDeg: [180, 360],
    foldAxes: [
      [0, -1.1, 0, 1.1],
      [-1.1, 0, 1.1, 0],
    ],
    vertices: [[-0.85, 0], [0, 0.95], [0.85, 0], [0, -0.95]],
    vertexLabels: ["A", "B", "C", "D"],
  },
  {
    id: "jajar_genjang",
    name: "Jajar Genjang",
    foldSymmetry: 0,
    rotationalSymmetry: 2,
    rotationAnglesDeg: [180, 360],
    foldAxes: [],
    vertices: [[-0.95, 0.55], [0.55, 0.55], [0.95, -0.55], [-0.55, -0.55]],
    vertexLabels: ["A", "B", "C", "D"],
  },
  {
    id: "segitiga_sama_sisi",
    name: "Segitiga Sama Sisi",
    foldSymmetry: 3,
    rotationalSymmetry: 3,
    rotationAnglesDeg: [120, 240, 360],
    foldAxes: [
      [0, -1.1, 0, 1.0],
      [-0.95, 0.55, 0.95, -0.55],
      [0.95, 0.55, -0.95, -0.55],
    ],
    vertices: [[-0.866, 0.5], [0.866, 0.5], [0, -1.0]],
    vertexLabels: ["A", "B", "C"],
  },
  {
    id: "segitiga_sama_kaki",
    name: "Segitiga Sama Kaki",
    foldSymmetry: 1,
    rotationalSymmetry: 1,
    rotationAnglesDeg: [360],
    foldAxes: [[0, -1.1, 0, 1.0]],
    vertices: [[-0.65, 0.75], [0.65, 0.75], [0, -0.95]],
    vertexLabels: ["A", "B", "C"],
  },
  {
    id: "segitiga_siku",
    name: "Segitiga Siku-Siku",
    foldSymmetry: 0,
    rotationalSymmetry: 1,
    rotationAnglesDeg: [360],
    foldAxes: [],
    vertices: [[-0.75, 0.7], [0.85, 0.7], [-0.75, -0.8]],
    vertexLabels: ["A", "B", "C"],
  },
  {
    id: "trapesium_sama_kaki",
    name: "Trapesium Sama Kaki",
    foldSymmetry: 1,
    rotationalSymmetry: 1,
    rotationAnglesDeg: [360],
    foldAxes: [[0, -0.95, 0, 0.95]],
    vertices: [[-0.95, 0.65], [0.95, 0.65], [0.55, -0.65], [-0.55, -0.65]],
    vertexLabels: ["A", "B", "C", "D"],
  },
  {
    id: "trapesium_siku",
    name: "Trapesium Siku-Siku",
    foldSymmetry: 0,
    rotationalSymmetry: 1,
    rotationAnglesDeg: [360],
    foldAxes: [],
    vertices: [[-0.85, 0.65], [0.95, 0.65], [0.35, -0.65], [-0.85, -0.65]],
    vertexLabels: ["A", "B", "C", "D"],
  },
  {
    id: "layang_layang",
    name: "Layang-Layang",
    foldSymmetry: 1,
    rotationalSymmetry: 1,
    rotationAnglesDeg: [360],
    foldAxes: [[0, -1.1, 0, 1.1]],
    vertices: [[-0.7, -0.2], [0, 0.95], [0.7, -0.2], [0, -0.95]],
    vertexLabels: ["A", "B", "C", "D"],
  },
  {
    id: "lingkaran",
    name: "Lingkaran",
    foldSymmetry: "∞",
    rotationalSymmetry: "∞",
    rotationAnglesDeg: [45, 90, 135, 180, 225, 270, 315, 360],
    foldAxes: [
      [0, -1.1, 0, 1.1],
      [-1.1, 0, 1.1, 0],
      [-0.85, -0.85, 0.85, 0.85],
      [-0.85, 0.85, 0.85, -0.85],
    ],
    vertices: [],
    vertexLabels: ["O"],
  },
];
