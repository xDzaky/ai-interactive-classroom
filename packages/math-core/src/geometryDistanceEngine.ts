/**
 * geometryDistanceEngine.ts — V12 Zero-Mismatch Exact 2D & 3D Geometry Distance & Angle Engine
 *
 * Implements ALL 5 Hukum V12:
 * - Single-source canonical cube/cuboid coordinates (Z-up math: A=(0,0,0), B=(1,0,0), C=(1,1,0), D=(0,1,0),
 *   E=(0,0,1), F=(1,0,1), G=(1,1,1), H=(0,1,1) -> maps via toThree to front face ABFE at +Z).
 * - Exact rationalized radical algebra (`ExactRadical`: \frac{a\sqrt{2}}{2}, \frac{a\sqrt{6}}{3}, \frac{3a}{2}).
 * - Complete 6-case Point-to-Line classifier (fixes C->BE bug permanently: detects t=0 / t=1 right angle!).
 * - Abstract anchors: edge midpoints, arbitrary ratio λ = m/(m+n), face centers, space center.
 * - Full 5 modes:
 *   1. point_to_point  (Jarak Titik ke Titik — Rusuk, Diagonal Sisi/Ruang, Midpoint, Pusat Sisi)
 *   2. point_to_line   (Jarak Titik ke Garis — 6 Kasus Eksak + Perpanjangan Garis jika t ∉ [0,1])
 *   3. point_to_plane  (Jarak Titik ke Bidang — Proyeksi Ortogonal + Bidang Sisi/Diagonal/Segitiga)
 *   4. line_to_line    (Jarak 2 Garis Bersilangan / Sejajar — Normal Bersama u1 × u2)
 *   5. angle_3d        (Sudut 2 Garis, Sudut Garis-Bidang, Sudut Dihedral 2 Bidang)
 */
import {
  approximateRational,
  formatExactRadicalLatex,
  formatRationalLatex,
  scaleExactRadical,
  sqrtRational,
  type ExactRadical,
} from "./exactRadical.js";

export type Vec3 = [number, number, number];

export interface AnchorRef {
  label: string;
  /** Normalized unit-cube or 3D coordinates (scaled by `edgeLength` for numeric cm) */
  unitPos: Vec3;
}

export type Angle3DKind = "line_line" | "line_plane" | "plane_plane";

export type DistanceQuery =
  | { mode: "point_to_point"; p1: AnchorRef; p2: AnchorRef }
  | { mode: "point_to_line"; point: AnchorRef; lineStart: AnchorRef; lineEnd: AnchorRef }
  | { mode: "point_to_plane"; point: AnchorRef; planeVertices: AnchorRef[]; planeName: string }
  | {
      mode: "line_to_line";
      line1Start: AnchorRef;
      line1End: AnchorRef;
      line2Start: AnchorRef;
      line2End: AnchorRef;
    }
  | {
      mode: "angle_3d";
      angleKind: Angle3DKind;
      line1Start?: AnchorRef;
      line1End?: AnchorRef;
      line2Start?: AnchorRef;
      line2End?: AnchorRef;
      plane1Vertices?: AnchorRef[];
      plane1Name?: string;
      plane2Vertices?: AnchorRef[];
      plane2Name?: string;
    };

export interface DistanceDerivationResult {
  id: string;
  mode: DistanceQuery["mode"];
  title: string;
  methodBadge: string;
  symbolicResultLatex: string;
  numericResultLatex: string;
  numericValue: number;
  exactRadical?: ExactRadical;
  /** Projection parameter t for point_to_line (for testing & extension visualization) */
  projectionT?: number;
  /** Computed angle in degrees (for angle_3d mode) */
  angleDegrees?: number;
  stepsLatex: string[];
  helperGeometry: {
    distanceSegment: [Vec3, Vec3];
    footPoint?: { label: string; pos: Vec3 };
    secondaryFootPoint?: { label: string; pos: Vec3 };
    helperTriangle?: [Vec3, Vec3, Vec3];
    /** Dashed extension line from segment endpoint to O when t < 0 or t > 1 */
    extensionSegment?: [Vec3, Vec3];
    /** Reference line segments (for line_to_line or angle_3d) */
    referenceSegments?: Array<[Vec3, Vec3]>;
    rightAngleMarkers: Array<{ vertex: Vec3; u: Vec3; v: Vec3 }>;
    highlightedPlane?: Vec3[];
    highlightedPlane2?: Vec3[];
    edgeLabels: Array<{ p1: Vec3; p2: Vec3; latex: string }>;
  };
}

const EPS = 1e-7;

function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function add(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function scale(a: Vec3, s: number): Vec3 {
  return [a[0] * s, a[1] * s, a[2] * s];
}
function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
function normSq(a: Vec3): number {
  return dot(a, a);
}
function norm(a: Vec3): number {
  return Math.sqrt(normSq(a));
}
function fmtDec(n: number): string {
  const r = Math.round(n);
  if (Math.abs(n - r) < 1e-4) return String(r);
  return Number(n.toFixed(2)).toString();
}

// ─── Abstract & Canonical Anchor Builders ────────────────────────────────────

/** Creates midpoint anchor M = (U + V) / 2 */
export function createMidpointAnchor(u: AnchorRef, v: AnchorRef, label?: string): AnchorRef {
  return {
    label: label ?? `M_{${u.label}${v.label}}`,
    unitPos: [
      (u.unitPos[0] + v.unitPos[0]) / 2,
      (u.unitPos[1] + v.unitPos[1]) / 2,
      (u.unitPos[2] + v.unitPos[2]) / 2,
    ],
  };
}

/**
 * Creates arbitrary ratio anchor K dividing UV in ratio m : n:
 *   K = (n * U + m * V) / (m + n) = U + λ(V - U), where λ = m / (m + n)
 */
export function createRatioAnchor(
  u: AnchorRef,
  v: AnchorRef,
  m: number,
  n: number,
  label = "K",
): AnchorRef {
  const denom = Math.max(EPS, m + n);
  const lambda = m / denom;
  return {
    label,
    unitPos: [
      u.unitPos[0] + lambda * (v.unitPos[0] - u.unitPos[0]),
      u.unitPos[1] + lambda * (v.unitPos[1] - u.unitPos[1]),
      u.unitPos[2] + lambda * (v.unitPos[2] - u.unitPos[2]),
    ],
  };
}

/** Creates face / polygon center anchor O = average of vertices */
export function createFaceCenterAnchor(vertices: AnchorRef[], label = "O"): AnchorRef {
  const k = Math.max(1, vertices.length);
  let sx = 0, sy = 0, sz = 0;
  for (const v of vertices) {
    sx += v.unitPos[0];
    sy += v.unitPos[1];
    sz += v.unitPos[2];
  }
  return { label, unitPos: [sx / k, sy / k, sz / k] };
}

/**
 * Canonical unit-cube anchors ABCD.EFGH (Math Z-up: A front-left-bottom, B front-right-bottom,
 * C back-right-bottom, D back-left-bottom, E..H directly above A..D).
 */
export function getCubeCanonicalAnchors(): Record<string, AnchorRef> {
  return {
    A: { label: "A", unitPos: [0, 0, 0] },
    B: { label: "B", unitPos: [1, 0, 0] },
    C: { label: "C", unitPos: [1, 1, 0] },
    D: { label: "D", unitPos: [0, 1, 0] },
    E: { label: "E", unitPos: [0, 0, 1] },
    F: { label: "F", unitPos: [1, 0, 1] },
    G: { label: "G", unitPos: [1, 1, 1] },
    H: { label: "H", unitPos: [0, 1, 1] },
    O_alas: { label: "O", unitPos: [0.5, 0.5, 0] },
    P_AB: { label: "P", unitPos: [0.5, 0, 0] },
    Q_CG: { label: "Q", unitPos: [1, 1, 0.5] },
  };
}

/**
 * Extended cube anchors including all 8 corners, all 12 edge midpoints,
 * all 6 face centers, and space center O_ruang.
 */
export function getCubeExtendedAnchors(): Record<string, AnchorRef> {
  const base = getCubeCanonicalAnchors();
  const edges: Array<[string, string]> = [
    ["A", "B"], ["B", "C"], ["C", "D"], ["A", "D"],
    ["E", "F"], ["F", "G"], ["G", "H"], ["E", "H"],
    ["A", "E"], ["B", "F"], ["C", "G"], ["D", "H"],
  ];
  const out: Record<string, AnchorRef> = { ...base };
  for (const [u, v] of edges) {
    out[`M_${u}${v}`] = createMidpointAnchor(base[u], base[v], `M_{${u}${v}}`);
  }
  out.O_ABCD = createFaceCenterAnchor([base.A, base.B, base.C, base.D], "O_{ABCD}");
  out.O_EFGH = createFaceCenterAnchor([base.E, base.F, base.G, base.H], "O_{EFGH}");
  out.O_ABFE = createFaceCenterAnchor([base.A, base.B, base.F, base.E], "O_{ABFE}");
  out.O_DCGH = createFaceCenterAnchor([base.D, base.C, base.G, base.H], "O_{DCGH}");
  out.O_BCGF = createFaceCenterAnchor([base.B, base.C, base.G, base.F], "O_{BCGF}");
  out.O_ADHE = createFaceCenterAnchor([base.A, base.D, base.H, base.E], "O_{ADHE}");
  out.O_ruang = { label: "O_{\\text{ruang}}", unitPos: [0.5, 0.5, 0.5] };
  out.P_BC = createMidpointAnchor(base.B, base.C, "P");
  out.P_EF = createMidpointAnchor(base.E, base.F, "P");
  out.Q_FG = createMidpointAnchor(base.F, base.G, "Q");
  return out;
}

// ─── Exact Radical Formatting Helpers ────────────────────────────────────────

function unitDistSqToRadical(dSq: number, symbol = "a"): ExactRadical | null {
  const rat = approximateRational(dSq, 144, 1e-5);
  if (!rat) return null;
  return sqrtRational(rat.p, rat.q, symbol);
}

function formatUnitDistSymbolic(dSq: number, symbol = "a"): { latex: string; radical?: ExactRadical } {
  if (dSq < EPS) return { latex: "0", radical: { num: 0, den: 1, radicand: 1, symbol } };
  const rad = unitDistSqToRadical(dSq, symbol);
  if (rad) {
    return { latex: formatExactRadicalLatex(rad), radical: rad };
  }
  return { latex: `${fmtDec(Math.sqrt(dSq))}${symbol}` };
}

function formatNumericDist(dSq: number, edgeLength: number): string {
  const numericVal = Math.sqrt(Math.max(0, dSq)) * edgeLength;
  if (numericVal < 1e-6) return "0\\text{ cm}";
  const rad = unitDistSqToRadical(dSq, undefined);
  if (rad && Number.isInteger(edgeLength)) {
    const scaled = scaleExactRadical(rad, edgeLength, 1);
    const exactLatex = formatExactRadicalLatex(scaled);
    if (scaled.radicand > 1 || scaled.den > 1) {
      return `${exactLatex} \\approx ${fmtDec(numericVal)}\\text{ cm}`;
    }
    return `${exactLatex}\\text{ cm}`;
  }
  return `${fmtDec(numericVal)}\\text{ cm}`;
}

function findCanonicalVertexLabel(pos: Vec3): string | null {
  const anchors = getCubeCanonicalAnchors();
  for (const key of ["A", "B", "C", "D", "E", "F", "G", "H"]) {
    const u = anchors[key].unitPos;
    if (Math.hypot(u[0] - pos[0], u[1] - pos[1], u[2] - pos[2]) < 1e-4) {
      return key;
    }
  }
  return null;
}

/**
 * Solves any 2D/3D geometry distance or 3D angle query with 100% deterministic exact radicals
 * and single-source helperGeometry (Hukum 4 & 5).
 */
export function solveGeometryDistance(
  query: DistanceQuery,
  edgeLength = 6,
  symbol = "a",
): DistanceDerivationResult {
  const id = `dist-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

  // ───────────────────────────────────────────────────────────────────────────
  // MODE 1: POINT TO POINT (Jarak Titik ke Titik)
  // ───────────────────────────────────────────────────────────────────────────
  if (query.mode === "point_to_point") {
    const { p1, p2 } = query;
    const dVec = sub(p2.unitPos, p1.unitPos);
    const dSq = normSq(dVec);
    const unitDist = Math.sqrt(dSq);
    const { latex: symRes, radical } = formatUnitDistSymbolic(dSq, symbol);
    const numRes = formatNumericDist(dSq, edgeLength);
    const segName = `${p1.label}${p2.label}`;

    if (dSq < EPS) {
      return {
        id,
        mode: "point_to_point",
        title: `Jarak titik ${p1.label} ke titik ${p2.label}`,
        methodBadge: "Titik Berimpit",
        symbolicResultLatex: "0",
        numericResultLatex: "0\\text{ cm}",
        numericValue: 0,
        exactRadical: radical,
        stepsLatex: [`${p1.label} \\equiv ${p2.label} \\implies ${segName} = 0`],
        helperGeometry: {
          distanceSegment: [p1.unitPos, p2.unitPos],
          rightAngleMarkers: [],
          edgeLabels: [],
        },
      };
    }

    const nzX = Math.abs(dVec[0]) > 1e-6;
    const nzY = Math.abs(dVec[1]) > 1e-6;
    const nzZ = Math.abs(dVec[2]) > 1e-6;
    const dimCount = (nzX ? 1 : 0) + (nzY ? 1 : 0) + (nzZ ? 1 : 0);

    // Case 1A: Axis-aligned edge or partial edge
    if (dimCount <= 1) {
      return {
        id,
        mode: "point_to_point",
        title: `Jarak titik ${p1.label} ke titik ${p2.label} (Rusuk)`,
        methodBadge: "Teorema Pythagoras",
        symbolicResultLatex: `${segName} = ${symRes}`,
        numericResultLatex: `${segName} = ${numRes}`,
        numericValue: unitDist * edgeLength,
        exactRadical: radical,
        stepsLatex: [
          `${segName} \\text{ sejajar sumbu rusuk kubus}`,
          `${segName} = ${symRes} = ${numRes}`,
        ],
        helperGeometry: {
          distanceSegment: [p1.unitPos, p2.unitPos],
          rightAngleMarkers: [],
          edgeLabels: [{ p1: p1.unitPos, p2: p2.unitPos, latex: symRes }],
        },
      };
    }

    // Case 1B: 2D Coplanar (Face Diagonal OR Corner-to-Midpoint on same face)
    if (dimCount === 2) {
      const cand1: Vec3 = nzZ
        ? [p2.unitPos[0], p2.unitPos[1], p1.unitPos[2]]
        : [p2.unitPos[0], p1.unitPos[1], p1.unitPos[2]];
      const cand2: Vec3 = nzZ
        ? [p1.unitPos[0], p1.unitPos[1], p2.unitPos[2]]
        : [p1.unitPos[0], p2.unitPos[1], p1.unitPos[2]];
      const lbl1 = findCanonicalVertexLabel(cand1);
      const lbl2 = findCanonicalVertexLabel(cand2);
      const corner: Vec3 = lbl1 ? cand1 : lbl2 ? cand2 : cand1;
      const cornerLbl = lbl1 ?? lbl2 ?? "K";

      const s1Sq = normSq(sub(corner, p1.unitPos));
      const s2Sq = normSq(sub(p2.unitPos, corner));
      const s1Sym = formatUnitDistSymbolic(s1Sq, symbol).latex;
      const s2Sym = formatUnitDistSymbolic(s2Sq, symbol).latex;
      const dSqLatex = formatRationalLatex(dSq);
      const isFaceDiag = Math.abs(dSq - 2) < 1e-5;

      return {
        id,
        mode: "point_to_point",
        title: isFaceDiag
          ? `Jarak titik ${p1.label} ke titik ${p2.label} → Diagonal Sisi`
          : `Jarak titik ${p1.label} ke titik ${p2.label}`,
        methodBadge: "Teorema Pythagoras",
        symbolicResultLatex: symRes,
        numericResultLatex: numRes,
        numericValue: unitDist * edgeLength,
        exactRadical: radical,
        stepsLatex: [
          `\\text{Perhatikan } \\triangle ${p1.label}${cornerLbl}${p2.label} \\text{ siku-siku di } ${cornerLbl}`,
          `${segName}^2 = ${p1.label}${cornerLbl}^2 + ${cornerLbl}${p2.label}^2`,
          `${segName}^2 = \\left(${s1Sym}\\right)^2 + \\left(${s2Sym}\\right)^2 = ${dSqLatex}${symbol}^2`,
          `${segName} = \\sqrt{${dSqLatex}${symbol}^2} = ${symRes}`,
        ],
        helperGeometry: {
          distanceSegment: [p1.unitPos, p2.unitPos],
          helperTriangle: [p1.unitPos, corner, p2.unitPos],
          rightAngleMarkers: [{ vertex: corner, u: p1.unitPos, v: p2.unitPos }],
          edgeLabels: [
            { p1: p1.unitPos, p2: corner, latex: s1Sym },
            { p1: corner, p2: p2.unitPos, latex: s2Sym },
            { p1: p1.unitPos, p2: p2.unitPos, latex: symRes },
          ],
        },
      };
    }

    // Case 1C: 3D Space Diagonal OR 3D Abstract Point-to-Point (e.g. A->Q(mid CG) = 3a/2, A->O_EFGH = a\sqrt{6}/2)
    // Try both horizontal-first projection [p2.x, p2.y, p1.z] and vertical-first [p1.x, p1.y, p2.z] to pick canonical vertex!
    const proj1: Vec3 = [p2.unitPos[0], p2.unitPos[1], p1.unitPos[2]];
    const proj2: Vec3 = [p1.unitPos[0], p1.unitPos[1], p2.unitPos[2]];
    const pLbl1 = findCanonicalVertexLabel(proj1);
    const pLbl2 = findCanonicalVertexLabel(proj2);
    const projFoot: Vec3 = pLbl1 ? proj1 : pLbl2 ? proj2 : proj1;
    const footLbl = pLbl1 ?? pLbl2 ?? "K";

    const leg1Sq = normSq(sub(projFoot, p1.unitPos));
    const leg2Sq = normSq(sub(p2.unitPos, projFoot));
    const leg1Sym = formatUnitDistSymbolic(leg1Sq, symbol).latex;
    const leg2Sym = formatUnitDistSymbolic(leg2Sq, symbol).latex;
    const dSqLatex = formatRationalLatex(dSq);
    const isSpaceDiag = Math.abs(dSq - 3) < 1e-5;

    return {
      id,
      mode: "point_to_point",
      title: isSpaceDiag
        ? `Jarak titik ${p1.label} ke titik ${p2.label} → Diagonal Ruang`
        : `Jarak titik ${p1.label} ke titik ${p2.label}`,
      methodBadge: "Teorema Pythagoras",
      symbolicResultLatex: symRes,
      numericResultLatex: numRes,
      numericValue: unitDist * edgeLength,
      exactRadical: radical,
      stepsLatex: [
        `\\text{Perhatikan } \\triangle ${p1.label}${footLbl}${p2.label} \\text{ siku-siku di } ${footLbl}`,
        `${segName}^2 = ${p1.label}${footLbl}^2 + ${footLbl}${p2.label}^2`,
        `${segName}^2 = \\left(${leg1Sym}\\right)^2 + \\left(${leg2Sym}\\right)^2 = ${dSqLatex}${symbol}^2`,
        `${segName} = \\sqrt{${dSqLatex}${symbol}^2} = ${symRes}`,
      ],
      helperGeometry: {
        distanceSegment: [p1.unitPos, p2.unitPos],
        helperTriangle: [p1.unitPos, projFoot, p2.unitPos],
        rightAngleMarkers: [{ vertex: projFoot, u: p1.unitPos, v: p2.unitPos }],
        edgeLabels: [
          { p1: p1.unitPos, p2: projFoot, latex: leg1Sym },
          { p1: projFoot, p2: p2.unitPos, latex: leg2Sym },
          { p1: p1.unitPos, p2: p2.unitPos, latex: symRes },
        ],
      },
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // MODE 2: POINT TO LINE — COMPLETE 6-CASE CLASSIFICATION (HUKUM 5!)
  // ───────────────────────────────────────────────────────────────────────────
  if (query.mode === "point_to_line") {
    const { point: P, lineStart: U, lineEnd: V } = query;
    const uv = sub(V.unitPos, U.unitPos);
    const uvSq = Math.max(EPS, normSq(uv));
    const t = dot(sub(P.unitPos, U.unitPos), uv) / uvSq;
    const footPos = add(U.unitPos, scale(uv, t));
    const distVec = sub(P.unitPos, footPos);
    const dSq = normSq(distVec);
    const unitDist = Math.sqrt(dSq);
    const { latex: symRes, radical } = formatUnitDistSymbolic(dSq, symbol);
    const numRes = formatNumericDist(dSq, edgeLength);

    const pu = sub(U.unitPos, P.unitPos);
    const pv = sub(V.unitPos, P.unitPos);
    const s1Sq = normSq(pu);
    const s2Sq = normSq(pv);
    const s1Sym = formatUnitDistSymbolic(s1Sq, symbol).latex;
    const s2Sym = formatUnitDistSymbolic(s2Sq, symbol).latex;
    const uvSym = formatUnitDistSymbolic(uvSq, symbol).latex;

    const lineName = `${U.label}${V.label}`;
    const distSegName = `${P.label}O`;

    // CASE 1: d = 0 (Point lies on line UV)
    if (unitDist < 1e-6) {
      return {
        id,
        mode: "point_to_line",
        title: `Jarak titik ${P.label} ke garis ${lineName}`,
        methodBadge: "Titik pada Garis",
        symbolicResultLatex: "0",
        numericResultLatex: "0\\text{ cm}",
        numericValue: 0,
        exactRadical: radical,
        projectionT: t,
        stepsLatex: [
          `\\text{Titik } ${P.label} \\text{ terletak tepat pada garis } ${lineName}`,
          `d(${P.label}, ${lineName}) = 0`,
        ],
        helperGeometry: {
          distanceSegment: [P.unitPos, footPos],
          footPoint: { label: P.label, pos: footPos },
          referenceSegments: [[U.unitPos, V.unitPos]],
          rightAngleMarkers: [],
          edgeLabels: [],
        },
      };
    }

    // CASE 2: |t| < 1e-6 -> Angle PUV = 90°, foot O ≡ U (e.g., C -> BE: CB ⊥ BE => O ≡ B, d = a!)
    if (Math.abs(t) < 1e-6) {
      const checkSumLatex = formatRationalLatex(s1Sq + uvSq);
      return {
        id,
        mode: "point_to_line",
        title: `Jarak titik ${P.label} ke garis ${lineName}`,
        methodBadge: `Siku-siku di ${U.label}`,
        symbolicResultLatex: symRes,
        numericResultLatex: numRes,
        numericValue: unitDist * edgeLength,
        exactRadical: radical,
        projectionT: 0,
        stepsLatex: [
          `\\text{Perhatikan } \\triangle ${P.label}${U.label}${V.label}:\\; ${P.label}${U.label}=${s1Sym},\\; ${lineName}=${uvSym},\\; ${P.label}${V.label}=${s2Sym}`,
          `${P.label}${U.label}^2 + ${lineName}^2 = \\left(${s1Sym}\\right)^2 + \\left(${uvSym}\\right)^2 = ${checkSumLatex}${symbol}^2 = ${P.label}${V.label}^2`,
          `\\implies \\triangle ${P.label}${U.label}${V.label} \\text{ siku-siku di } ${U.label} \\;(${P.label}${U.label} \\perp ${lineName})`,
          `\\text{Kaki proyeksi } O \\equiv ${U.label}, \\text{ sehingga jarak } = ${P.label}${U.label} = ${symRes}`,
        ],
        helperGeometry: {
          distanceSegment: [P.unitPos, U.unitPos],
          footPoint: { label: U.label, pos: U.unitPos },
          helperTriangle: [P.unitPos, U.unitPos, V.unitPos],
          referenceSegments: [[U.unitPos, V.unitPos]],
          rightAngleMarkers: [{ vertex: U.unitPos, u: P.unitPos, v: V.unitPos }],
          edgeLabels: [
            { p1: P.unitPos, p2: U.unitPos, latex: symRes },
            { p1: U.unitPos, p2: V.unitPos, latex: uvSym },
          ],
        },
      };
    }

    // CASE 3: |t - 1| < 1e-6 -> Angle PVU = 90°, foot O ≡ V (e.g., C -> EB: CB ⊥ EB => O ≡ B, d = a!)
    if (Math.abs(t - 1) < 1e-6) {
      const checkSumLatex = formatRationalLatex(s2Sq + uvSq);
      return {
        id,
        mode: "point_to_line",
        title: `Jarak titik ${P.label} ke garis ${lineName}`,
        methodBadge: `Siku-siku di ${V.label}`,
        symbolicResultLatex: symRes,
        numericResultLatex: numRes,
        numericValue: unitDist * edgeLength,
        exactRadical: radical,
        projectionT: 1,
        stepsLatex: [
          `\\text{Perhatikan } \\triangle ${P.label}${V.label}${U.label}:\\; ${P.label}${V.label}=${s2Sym},\\; ${lineName}=${uvSym},\\; ${P.label}${U.label}=${s1Sym}`,
          `${P.label}${V.label}^2 + ${lineName}^2 = \\left(${s2Sym}\\right)^2 + \\left(${uvSym}\\right)^2 = ${checkSumLatex}${symbol}^2 = ${P.label}${U.label}^2`,
          `\\implies \\triangle ${P.label}${V.label}${U.label} \\text{ siku-siku di } ${V.label} \\;(${P.label}${V.label} \\perp ${lineName})`,
          `\\text{Kaki proyeksi } O \\equiv ${V.label}, \\text{ sehingga jarak } = ${P.label}${V.label} = ${symRes}`,
        ],
        helperGeometry: {
          distanceSegment: [P.unitPos, V.unitPos],
          footPoint: { label: V.label, pos: V.unitPos },
          helperTriangle: [P.unitPos, V.unitPos, U.unitPos],
          referenceSegments: [[U.unitPos, V.unitPos]],
          rightAngleMarkers: [{ vertex: V.unitPos, u: P.unitPos, v: U.unitPos }],
          edgeLabels: [
            { p1: P.unitPos, p2: V.unitPos, latex: symRes },
            { p1: U.unitPos, p2: V.unitPos, latex: uvSym },
          ],
        },
      };
    }

    // CASE 4: Angle UPV = 90° (e.g., A -> BE, B -> AG) -> TEKNIK LUAS SEGITIGA (\cancel{\frac{1}{2}})
    const isRightAtP = Math.abs(dot(pu, pv)) < 1e-5 && s1Sq > EPS && s2Sq > EPS;
    if (isRightAtP) {
      return {
        id,
        mode: "point_to_line",
        title: `Jarak titik ${P.label} ke garis ${lineName}`,
        methodBadge: "Teknik Luas Segitiga",
        symbolicResultLatex: symRes,
        numericResultLatex: numRes,
        numericValue: unitDist * edgeLength,
        exactRadical: radical,
        projectionT: t,
        stepsLatex: [
          `\\text{Perhatikan } \\triangle ${P.label}${U.label}${V.label} \\text{ siku-siku di } ${P.label}`,
          `\\cancel{\\frac{1}{2}} \\cdot ${P.label}${U.label} \\cdot ${P.label}${V.label} = \\cancel{\\frac{1}{2}} \\cdot ${lineName} \\cdot ${distSegName}`,
          `${distSegName} = \\frac{${P.label}${U.label} \\cdot ${P.label}${V.label}}{${lineName}} = \\frac{${s1Sym} \\cdot ${s2Sym}}{${uvSym}}`,
          `${distSegName} = ${symRes}`,
        ],
        helperGeometry: {
          distanceSegment: [P.unitPos, footPos],
          footPoint: { label: "O", pos: footPos },
          helperTriangle: [P.unitPos, U.unitPos, V.unitPos],
          referenceSegments: [[U.unitPos, V.unitPos]],
          rightAngleMarkers: [
            { vertex: footPos, u: P.unitPos, v: U.unitPos },
            { vertex: P.unitPos, u: U.unitPos, v: V.unitPos },
          ],
          edgeLabels: [
            { p1: P.unitPos, p2: U.unitPos, latex: s1Sym },
            { p1: P.unitPos, p2: V.unitPos, latex: s2Sym },
            { p1: U.unitPos, p2: V.unitPos, latex: uvSym },
            { p1: P.unitPos, p2: footPos, latex: symRes },
          ],
        },
      };
    }

    // CASE 5: Isosceles or Equilateral triangle (|PU| == |PV|, e.g. G -> BE, P(mid EF) -> AG)
    const isIsosceles = Math.abs(s1Sq - s2Sq) < 1e-5 && s1Sq > EPS;
    if (isIsosceles) {
      const halfUvSym = formatUnitDistSymbolic(uvSq / 4, symbol).latex;
      const isEquilateral = Math.abs(s1Sq - uvSq) < 1e-5;
      const triType = isEquilateral ? "sama sisi" : "sama kaki";
      return {
        id,
        mode: "point_to_line",
        title: `Jarak titik ${P.label} ke garis ${lineName}`,
        methodBadge: "Teorema Pythagoras",
        symbolicResultLatex: symRes,
        numericResultLatex: numRes,
        numericValue: unitDist * edgeLength,
        exactRadical: radical,
        projectionT: t,
        stepsLatex: [
          `\\triangle ${P.label}${U.label}${V.label} \\text{ ${triType} } (${P.label}${U.label} = ${P.label}${V.label} = ${s1Sym}),\\; O \\text{ tengah } ${lineName}`,
          `${distSegName} = \\sqrt{${P.label}${U.label}^2 - \\left(\\frac{1}{2}${lineName}\\right)^2} = \\sqrt{\\left(${s1Sym}\\right)^2 - \\left(${halfUvSym}\\right)^2}`,
          `${distSegName} = ${symRes}`,
        ],
        helperGeometry: {
          distanceSegment: [P.unitPos, footPos],
          footPoint: { label: "O", pos: footPos },
          helperTriangle: [P.unitPos, U.unitPos, V.unitPos],
          referenceSegments: [[U.unitPos, V.unitPos]],
          rightAngleMarkers: [{ vertex: footPos, u: P.unitPos, v: U.unitPos }],
          edgeLabels: [
            { p1: P.unitPos, p2: U.unitPos, latex: s1Sym },
            { p1: U.unitPos, p2: footPos, latex: halfUvSym },
            { p1: P.unitPos, p2: footPos, latex: symRes },
          ],
        },
      };
    }

    // CASE 6: General scalene triangle (inside segment 0 < t < 1, OR outside on dashed extension t < 0 / t > 1!)
    const uoSq = t * t * uvSq;
    const uoSym = formatUnitDistSymbolic(uoSq, symbol).latex;
    const extensionSegment: [Vec3, Vec3] | undefined =
      t < -1e-6 ? [U.unitPos, footPos] : t > 1 + 1e-6 ? [V.unitPos, footPos] : undefined;
    const extNote = extensionSegment
      ? `\\text{Kaki proyeksi } O \\text{ jatuh pada perpanjangan garis } ${lineName}`
      : `\\text{Proyeksi } O \\text{ terletak pada ruas } ${lineName}`;

    return {
      id,
      mode: "point_to_line",
      title: `Jarak titik ${P.label} ke garis ${lineName}`,
      methodBadge: "Proyeksi & Aturan Kosinus",
      symbolicResultLatex: symRes,
      numericResultLatex: numRes,
      numericValue: unitDist * edgeLength,
      exactRadical: radical,
      projectionT: t,
      stepsLatex: [
        `\\text{Pada } \\triangle ${P.label}${U.label}${V.label}:\\; ${P.label}${U.label}=${s1Sym},\\; ${P.label}${V.label}=${s2Sym},\\; ${lineName}=${uvSym}`,
        extNote,
        `${U.label}O = \\frac{|${P.label}${U.label}^2 + ${lineName}^2 - ${P.label}${V.label}^2|}{2\\cdot ${lineName}} = ${uoSym}`,
        `${distSegName} = \\sqrt{${P.label}${U.label}^2 - ${U.label}O^2} = \\sqrt{\\left(${s1Sym}\\right)^2 - \\left(${uoSym}\\right)^2} = ${symRes}`,
      ],
      helperGeometry: {
        distanceSegment: [P.unitPos, footPos],
        footPoint: { label: "O", pos: footPos },
        helperTriangle: [P.unitPos, U.unitPos, V.unitPos],
        extensionSegment,
        referenceSegments: [[U.unitPos, V.unitPos]],
        rightAngleMarkers: [{ vertex: footPos, u: P.unitPos, v: U.unitPos }],
        edgeLabels: [
          { p1: P.unitPos, p2: footPos, latex: symRes },
          { p1: U.unitPos, p2: V.unitPos, latex: uvSym },
        ],
      },
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // MODE 3: POINT TO PLANE (Jarak Titik ke Bidang)
  // ───────────────────────────────────────────────────────────────────────────
  if (query.mode === "point_to_plane") {
    const { point: P, planeVertices, planeName } = query;
    const v0 = planeVertices[0].unitPos;
    const v1 = planeVertices[1].unitPos;
    const v2 = planeVertices[2].unitPos;
    const n = cross(sub(v1, v0), sub(v2, v0));
    const nSq = Math.max(EPS, normSq(n));
    const signedT = dot(sub(P.unitPos, v0), n) / nSq;
    const footPos = sub(P.unitPos, scale(n, signedT));
    const dSq = normSq(sub(P.unitPos, footPos));
    const unitDist = Math.sqrt(dSq);
    const { latex: symRes, radical } = formatUnitDistSymbolic(dSq, symbol);
    const numRes = formatNumericDist(dSq, edgeLength);

    const matchingVertex = planeVertices.find((v) => norm(sub(v.unitPos, footPos)) < 1e-4);
    const isDiagonalPlane = Math.abs(dSq - 0.5) < 1e-4;
    const isSlantedThird = Math.abs(dSq - 1 / 3) < 1e-4;
    const isSlantedTwoThirds = Math.abs(dSq - 4 / 3) < 1e-4;

    let stepsLatex: string[];
    const footLabel = matchingVertex ? matchingVertex.label : "O";

    if (unitDist < 1e-6) {
      stepsLatex = [
        `\\text{Titik } ${P.label} \\text{ terletak pada bidang } ${planeName}`,
        `d(${P.label}, ${planeName}) = 0`,
      ];
    } else if (matchingVertex) {
      stepsLatex = [
        `\\text{Proyeksi tegak lurus titik } ${P.label} \\text{ pada bidang } ${planeName} \\text{ adalah titik } ${matchingVertex.label}`,
        `\\text{Jarak } ${P.label} \\text{ ke bidang } ${planeName} = ${P.label}${matchingVertex.label} = ${symRes}`,
      ];
    } else if (isDiagonalPlane) {
      stepsLatex = [
        `\\text{Proyeksi tegak lurus } ${P.label} \\text{ pada bidang diagonal } ${planeName} \\text{ jatuh di titik tengah diagonal alas } O`,
        `${P.label}O = \\frac{1}{2} \\cdot d_{\\text{sisi}} = \\frac{1}{2} \\cdot ${symbol}\\sqrt{2} = ${symRes}`,
      ];
    } else if (isSlantedThird || isSlantedTwoThirds) {
      const fracStr = isSlantedThird ? "\\frac{1}{3}" : "\\frac{2}{3}";
      stepsLatex = [
        `\\text{Diagonal ruang menembus tegak lurus bidang } ${planeName} \\text{ di } O \\text{ (rasio } ${isSlantedThird ? "1:2" : "2:1"}\\text{)}`,
        `${P.label}O = ${fracStr} \\cdot d_{\\text{ruang}} = ${fracStr} \\cdot ${symbol}\\sqrt{3} = ${symRes}`,
      ];
    } else {
      stepsLatex = [
        `\\text{Proyeksi ortogonal } ${P.label} \\text{ pada bidang } ${planeName} \\text{ adalah } O`,
        `d = \\frac{|(${P.label} - ${planeVertices[0].label}) \\cdot \\vec{n}|}{\\|\\vec{n}\\|} = ${symRes}`,
      ];
    }

    return {
      id,
      mode: "point_to_plane",
      title: `Jarak titik ${P.label} ke bidang ${planeName}`,
      methodBadge: "Proyeksi Ortogonal",
      symbolicResultLatex: symRes,
      numericResultLatex: numRes,
      numericValue: unitDist * edgeLength,
      exactRadical: radical,
      stepsLatex,
      helperGeometry: {
        distanceSegment: [P.unitPos, footPos],
        footPoint: { label: footLabel, pos: footPos },
        rightAngleMarkers: unitDist >= 1e-6 ? [{ vertex: footPos, u: P.unitPos, v: v0 }] : [],
        highlightedPlane: planeVertices.map((v) => v.unitPos),
        edgeLabels: [{ p1: P.unitPos, p2: footPos, latex: symRes }],
      },
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // MODE 4: LINE TO LINE (Jarak 2 Garis Bersilangan / Sejajar)
  // ───────────────────────────────────────────────────────────────────────────
  if (query.mode === "line_to_line") {
    const { line1Start: A1, line1End: B1, line2Start: A2, line2End: B2 } = query;
    const u1 = sub(B1.unitPos, A1.unitPos);
    const u2 = sub(B2.unitPos, A2.unitPos);
    const w0 = sub(A1.unitPos, A2.unitPos);
    const n = cross(u1, u2);
    const nSq = normSq(n);

    const l1Name = `${A1.label}${B1.label}`;
    const l2Name = `${A2.label}${B2.label}`;

    let o1: Vec3;
    let o2: Vec3;
    let isParallel = false;

    if (nSq < EPS) {
      // Parallel lines: project A1 onto L2
      isParallel = true;
      const t2 = dot(sub(A1.unitPos, A2.unitPos), u2) / Math.max(EPS, normSq(u2));
      o1 = A1.unitPos;
      o2 = add(A2.unitPos, scale(u2, t2));
    } else {
      // Exact closest points on two skew lines
      const a = dot(u1, u1);
      const b = dot(u1, u2);
      const c = dot(u2, u2);
      const d = dot(u1, w0);
      const e = dot(u2, w0);
      const denom = a * c - b * b;
      const s = (b * e - c * d) / denom;
      const t = (a * e - b * d) / denom;
      o1 = add(A1.unitPos, scale(u1, s));
      o2 = add(A2.unitPos, scale(u2, t));
    }

    const dSq = normSq(sub(o2, o1));
    const unitDist = Math.sqrt(dSq);
    const { latex: symRes, radical } = formatUnitDistSymbolic(dSq, symbol);
    const numRes = formatNumericDist(dSq, edgeLength);

    const stepsLatex = isParallel
      ? [
          `\\text{Garis } ${l1Name} \\parallel ${l2Name} \\text{ (sejajar)}`,
          `d(${l1Name}, ${l2Name}) = O_1 O_2 = ${symRes}`,
        ]
      : unitDist < 1e-6
      ? [
          `\\text{Garis } ${l1Name} \\text{ dan } ${l2Name} \\text{ saling berpotongan}`,
          `d(${l1Name}, ${l2Name}) = 0`,
        ]
      : [
          `\\text{Garis } ${l1Name} \\text{ dan } ${l2Name} \\text{ bersilangan (tidak sejajar \\& tidak berpotongan)}`,
          `\\vec{n} = \\vec{u}_{${l1Name}} \\times \\vec{u}_{${l2Name}},\\quad d = \\frac{|(${A2.label} - ${A1.label}) \\cdot \\vec{n}|}{\\|\\vec{n}\\|}`,
          `d(${l1Name}, ${l2Name}) = O_1 O_2 = ${symRes}`,
        ];

    return {
      id,
      mode: "line_to_line",
      title: `Jarak garis ${l1Name} dan garis ${l2Name}`,
      methodBadge: isParallel ? "Garis Sejajar" : "Garis Bersilangan",
      symbolicResultLatex: symRes,
      numericResultLatex: numRes,
      numericValue: unitDist * edgeLength,
      exactRadical: radical,
      stepsLatex,
      helperGeometry: {
        distanceSegment: [o1, o2],
        footPoint: { label: "O₁", pos: o1 },
        secondaryFootPoint: { label: "O₂", pos: o2 },
        referenceSegments: [
          [A1.unitPos, B1.unitPos],
          [A2.unitPos, B2.unitPos],
        ],
        rightAngleMarkers:
          unitDist >= 1e-6
            ? [
                { vertex: o1, u: o2, v: B1.unitPos },
                { vertex: o2, u: o1, v: B2.unitPos },
              ]
            : [],
        edgeLabels: [{ p1: o1, p2: o2, latex: symRes }],
      },
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // MODE 5: 3D ANGLES (Sudut 2 Garis, Sudut Garis-Bidang, Sudut Dihedral)
  // ───────────────────────────────────────────────────────────────────────────
  const { angleKind } = query;

  if (angleKind === "line_line" && query.line1Start && query.line1End && query.line2Start && query.line2End) {
    const u1 = sub(query.line1End.unitPos, query.line1Start.unitPos);
    const u2 = sub(query.line2End.unitPos, query.line2Start.unitPos);
    const cosSq = (dot(u1, u2) ** 2) / Math.max(EPS, normSq(u1) * normSq(u2));
    const cosVal = Math.min(1, Math.sqrt(Math.max(0, cosSq)));
    const deg = (Math.acos(cosVal) * 180) / Math.PI;
    const cosLatex = formatUnitDistSymbolic(cosSq, "").latex;
    const l1 = `${query.line1Start.label}${query.line1End.label}`;
    const l2 = `${query.line2Start.label}${query.line2End.label}`;
    return {
      id,
      mode: "angle_3d",
      title: `Sudut antara garis ${l1} dan garis ${l2}`,
      methodBadge: "Sudut Dua Garis",
      symbolicResultLatex: `\\cos\\theta = ${cosLatex}`,
      numericResultLatex: `${fmtDec(deg)}^\\circ`,
      numericValue: deg,
      angleDegrees: deg,
      stepsLatex: [
        `\\cos\\theta = \\frac{|\\vec{u}_{${l1}} \\cdot \\vec{u}_{${l2}}|}{\\|\\vec{u}_{${l1}}\\|\\|\\vec{u}_{${l2}}\\|} = ${cosLatex}`,
        `\\theta = \\arccos\\left(${cosLatex}\\right) \\approx ${fmtDec(deg)}^\\circ`,
      ],
      helperGeometry: {
        distanceSegment: [query.line1Start.unitPos, query.line1End.unitPos],
        referenceSegments: [
          [query.line1Start.unitPos, query.line1End.unitPos],
          [query.line2Start.unitPos, query.line2End.unitPos],
        ],
        rightAngleMarkers: [],
        edgeLabels: [],
      },
    };
  }

  if (angleKind === "line_plane" && query.line1Start && query.line1End && query.plane1Vertices && query.plane1Vertices.length >= 3) {
    const u = sub(query.line1End.unitPos, query.line1Start.unitPos);
    const pV = query.plane1Vertices;
    const n = cross(sub(pV[1].unitPos, pV[0].unitPos), sub(pV[2].unitPos, pV[0].unitPos));
    const sinSq = (dot(u, n) ** 2) / Math.max(EPS, normSq(u) * normSq(n));
    const sinVal = Math.min(1, Math.sqrt(Math.max(0, sinSq)));
    const deg = (Math.asin(sinVal) * 180) / Math.PI;
    const sinLatex = formatUnitDistSymbolic(sinSq, "").latex;
    const l1 = `${query.line1Start.label}${query.line1End.label}`;
    const pl = query.plane1Name ?? "Π";
    return {
      id,
      mode: "angle_3d",
      title: `Sudut garis ${l1} dengan bidang ${pl}`,
      methodBadge: "Sudut Garis & Bidang",
      symbolicResultLatex: `\\sin\\alpha = ${sinLatex}`,
      numericResultLatex: `${fmtDec(deg)}^\\circ`,
      numericValue: deg,
      angleDegrees: deg,
      stepsLatex: [
        `\\sin\\alpha = \\frac{|\\vec{u}_{${l1}} \\cdot \\vec{n}_{${pl}}|}{\\|\\vec{u}_{${l1}}\\|\\|\\vec{n}_{${pl}}\\|} = ${sinLatex}`,
        `\\alpha = \\arcsin\\left(${sinLatex}\\right) \\approx ${fmtDec(deg)}^\\circ`,
      ],
      helperGeometry: {
        distanceSegment: [query.line1Start.unitPos, query.line1End.unitPos],
        referenceSegments: [[query.line1Start.unitPos, query.line1End.unitPos]],
        highlightedPlane: pV.map((v) => v.unitPos),
        rightAngleMarkers: [],
        edgeLabels: [],
      },
    };
  }

  // Dihedral angle between 2 planes
  const p1V = query.plane1Vertices ?? [];
  const p2V = query.plane2Vertices ?? [];
  const n1 = p1V.length >= 3 ? cross(sub(p1V[1].unitPos, p1V[0].unitPos), sub(p1V[2].unitPos, p1V[0].unitPos)) : ([0, 0, 1] as Vec3);
  const n2 = p2V.length >= 3 ? cross(sub(p2V[1].unitPos, p2V[0].unitPos), sub(p2V[2].unitPos, p2V[0].unitPos)) : ([1, 0, 0] as Vec3);
  const cosSq = (dot(n1, n2) ** 2) / Math.max(EPS, normSq(n1) * normSq(n2));
  const cosVal = Math.min(1, Math.sqrt(Math.max(0, cosSq)));
  const deg = (Math.acos(cosVal) * 180) / Math.PI;
  const cosLatex = formatUnitDistSymbolic(cosSq, "").latex;
  const pn1 = query.plane1Name ?? "Π_1";
  const pn2 = query.plane2Name ?? "Π_2";
  return {
    id,
    mode: "angle_3d",
    title: `Sudut dihedral bidang ${pn1} dan ${pn2}`,
    methodBadge: "Sudut Dihedral",
    symbolicResultLatex: `\\cos\\theta = ${cosLatex}`,
    numericResultLatex: `${fmtDec(deg)}^\\circ`,
    numericValue: deg,
    angleDegrees: deg,
    stepsLatex: [
      `\\cos\\theta = \\frac{|\\vec{n}_{${pn1}} \\cdot \\vec{n}_{${pn2}}|}{\\|\\vec{n}_{${pn1}}\\|\\|\\vec{n}_{${pn2}}\\|} = ${cosLatex}`,
      `\\theta = \\arccos\\left(${cosLatex}\\right) \\approx ${fmtDec(deg)}^\\circ`,
    ],
    helperGeometry: {
      distanceSegment: [
        p1V[0]?.unitPos ?? [0, 0, 0],
        p2V[0]?.unitPos ?? [1, 0, 0],
      ],
      highlightedPlane: p1V.map((v) => v.unitPos),
      highlightedPlane2: p2V.map((v) => v.unitPos),
      rightAngleMarkers: [],
      edgeLabels: [],
    },
  };
}
