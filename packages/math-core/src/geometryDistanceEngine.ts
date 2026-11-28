/**
 * geometryDistanceEngine.ts — V11 Exact 2D & 3D Geometry Distance & Proof Engine
 *
 * Supports 3 Dimensi Tiga / Bangun Datar modes:
 * 1. point_to_point  (Jarak Titik ke Titik -> Teorema Pythagoras + Δ pembantu + 90°)
 * 2. point_to_line   (Jarak Titik ke Garis -> Teknik Luas Segitiga \cancel{\frac{1}{2}} / Pythagoras / Heron)
 * 3. point_to_plane  (Jarak Titik ke Bidang -> Proyeksi Ortogonal + deteksi kasus khusus BCGF, DCGH, BDHF, BDE, CFH)
 */
import { formatSymbolicRadical, simplifySqrt } from "./radicalSimplify.js";

export type Vec3 = [number, number, number];

export interface AnchorRef {
  label: string;
  /** Normalized unit-cube or 2D coordinates (scaled by `edgeLength` for numeric cm) */
  unitPos: Vec3;
}

export type DistanceQuery =
  | { mode: "point_to_point"; p1: AnchorRef; p2: AnchorRef }
  | { mode: "point_to_line"; point: AnchorRef; lineStart: AnchorRef; lineEnd: AnchorRef }
  | { mode: "point_to_plane"; point: AnchorRef; planeVertices: AnchorRef[]; planeName: string };

export interface DistanceDerivationResult {
  id: string;
  mode: DistanceQuery["mode"];
  title: string;
  methodBadge: "Teorema Pythagoras" | "Teknik Luas Segitiga" | "Proyeksi Ortogonal" | "Rumus Heron";
  symbolicResultLatex: string;
  numericResultLatex: string;
  numericValue: number;
  stepsLatex: string[];
  helperGeometry: {
    distanceSegment: [Vec3, Vec3];
    footPoint?: { label: string; pos: Vec3 };
    helperTriangle?: [Vec3, Vec3, Vec3];
    rightAngleMarkers: Array<{ vertex: Vec3; u: Vec3; v: Vec3 }>;
    highlightedPlane?: Vec3[];
    edgeLabels: Array<{ p1: Vec3; p2: Vec3; latex: string }>;
  };
}

const EPS = 1e-6;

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

/** Canonical unit-cube anchors ABCD.EFGH (A at origin, B along +X, C at (1,1,0), D at (0,1,0), E above A at +Z) */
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

/** Expresses a normalized squared distance (in multiples of a^2, possibly with denominator 1, 2, 3, 4, 6, 9) as exact symbolic LaTeX */
function formatUnitDistSymbolic(dSq: number, symbol = "a"): string {
  // Check common exact rational denominators for cube distances (d^2 = num / den)
  for (const den of [1, 2, 3, 4, 6, 9, 12]) {
    const num = Math.round(dSq * den);
    if (Math.abs(dSq * den - num) < 1e-4) {
      // d = sqrt(num / den) = sqrt(num * den) / den
      return formatSymbolicRadical(1, den, num * den, symbol);
    }
  }
  return `${fmtDec(Math.sqrt(dSq))}${symbol}`;
}

function formatNumericDist(unitDist: number, edgeLength: number): string {
  const numericVal = unitDist * edgeLength;
  const dSq = unitDist * unitDist;
  for (const den of [1, 2, 3, 4]) {
    const num = Math.round(dSq * den);
    if (Math.abs(dSq * den - num) < 1e-4 && Number.isInteger(edgeLength)) {
      const simp = simplifySqrt(num * den);
      if (simp.radicand > 1) {
        const coeffNum = edgeLength * simp.coeff;
        if (coeffNum % den === 0) {
          return `${coeffNum / den}\\sqrt{${simp.radicand}} \\approx ${fmtDec(numericVal)}\\text{ cm}`;
        }
        return `\\frac{${coeffNum}}{${den}}\\sqrt{${simp.radicand}} \\approx ${fmtDec(numericVal)}\\text{ cm}`;
      }
    }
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
    const symRes = formatUnitDistSymbolic(dSq, symbol);
    const numRes = formatNumericDist(unitDist, edgeLength);
    const segName = `${p1.label}${p2.label}`;

    const nzX = Math.abs(dVec[0]) > EPS;
    const nzY = Math.abs(dVec[1]) > EPS;
    const nzZ = Math.abs(dVec[2]) > EPS;
    const dimCount = (nzX ? 1 : 0) + (nzY ? 1 : 0) + (nzZ ? 1 : 0);

    // Case 1A: Axis-aligned edge
    if (dimCount <= 1) {
      return {
        id,
        mode: "point_to_point",
        title: `Jarak titik ${p1.label} ke titik ${p2.label} (Rusuk)`,
        methodBadge: "Teorema Pythagoras",
        symbolicResultLatex: `${segName} = ${symRes}`,
        numericResultLatex: `${segName} = ${numRes}`,
        numericValue: unitDist * edgeLength,
        stepsLatex: [
          `${segName} \\text{ merupakan rusuk sejajar sumbu}`,
          `${segName} = ${symRes} = ${numRes}`,
        ],
        helperGeometry: {
          distanceSegment: [p1.unitPos, p2.unitPos],
          rightAngleMarkers: [],
          edgeLabels: [{ p1: p1.unitPos, p2: p2.unitPos, latex: symRes }],
        },
      };
    }

    // Case 1B: 2D Face Diagonal (e.g. A -> C => a\sqrt{2} via right triangle ΔABC)
    if (dimCount === 2) {
      // Pick the exact right-angle corner lying on the same face (prefer lower/front canonical cube vertex)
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
      const s1Sym = formatUnitDistSymbolic(s1Sq, symbol);
      const s2Sym = formatUnitDistSymbolic(s2Sq, symbol);

      return {
        id,
        mode: "point_to_point",
        title: `Jarak titik ${p1.label} ke titik ${p2.label} → Diagonal Sisi`,
        methodBadge: "Teorema Pythagoras",
        symbolicResultLatex: symRes,
        numericResultLatex: numRes,
        numericValue: unitDist * edgeLength,
        stepsLatex: [
          `\\text{Perhatikan } \\triangle ${p1.label}${cornerLbl}${p2.label} \\text{ siku-siku di } ${cornerLbl}`,
          `${segName}^2 = ${p1.label}${cornerLbl}^2 + ${cornerLbl}${p2.label}^2`,
          `${segName}^2 = (${s1Sym})^2 + (${s2Sym})^2 = ${fmtDec(dSq)}${symbol}^2`,
          `${segName} = \\sqrt{${fmtDec(dSq)}${symbol}^2} = ${symRes}`,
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

    // Case 1C: 3D Space Diagonal (e.g. A -> G => a\sqrt{3} via right triangle ΔACG)
    const projFoot: Vec3 = [p2.unitPos[0], p2.unitPos[1], p1.unitPos[2]];
    const baseDiagSq = normSq(sub(projFoot, p1.unitPos));
    const vertSq = normSq(sub(p2.unitPos, projFoot));
    const baseDiagSym = formatUnitDistSymbolic(baseDiagSq, symbol);
    const vertSym = formatUnitDistSymbolic(vertSq, symbol);
    const footLbl = findCanonicalVertexLabel(projFoot) ?? "C";

    return {
      id,
      mode: "point_to_point",
      title: `Jarak titik ${p1.label} ke titik ${p2.label} → Diagonal Ruang`,
      methodBadge: "Teorema Pythagoras",
      symbolicResultLatex: symRes,
      numericResultLatex: numRes,
      numericValue: unitDist * edgeLength,
      stepsLatex: [
        `\\text{Perhatikan } \\triangle ${p1.label}${footLbl}${p2.label} \\text{ siku-siku di } ${footLbl}`,
        `${segName}^2 = ${p1.label}${footLbl}^2 + ${footLbl}${p2.label}^2`,
        `${segName}^2 = (${baseDiagSym})^2 + (${vertSym})^2 = ${fmtDec(dSq)}${symbol}^2`,
        `${segName} = \\sqrt{${fmtDec(dSq)}${symbol}^2} = ${symRes}`,
      ],
      helperGeometry: {
        distanceSegment: [p1.unitPos, p2.unitPos],
        helperTriangle: [p1.unitPos, projFoot, p2.unitPos],
        rightAngleMarkers: [{ vertex: projFoot, u: p1.unitPos, v: p2.unitPos }],
        edgeLabels: [
          { p1: p1.unitPos, p2: projFoot, latex: baseDiagSym },
          { p1: projFoot, p2: p2.unitPos, latex: vertSym },
          { p1: p1.unitPos, p2: p2.unitPos, latex: symRes },
        ],
      },
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // MODE 2: POINT TO LINE (Jarak Titik ke Garis)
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
    const symRes = formatUnitDistSymbolic(dSq, symbol);
    const numRes = formatNumericDist(unitDist, edgeLength);

    const pu = sub(U.unitPos, P.unitPos);
    const pv = sub(V.unitPos, P.unitPos);
    const s1Sq = normSq(pu);
    const s2Sq = normSq(pv);
    const s1Sym = formatUnitDistSymbolic(s1Sq, symbol);
    const s2Sym = formatUnitDistSymbolic(s2Sq, symbol);
    const uvSym = formatUnitDistSymbolic(uvSq, symbol);

    const isRightAtP = Math.abs(dot(pu, pv)) < 1e-4 && s1Sq > EPS && s2Sq > EPS;
    const isIsosceles = Math.abs(s1Sq - s2Sq) < 1e-4 && s1Sq > EPS;

    const lineName = `${U.label}${V.label}`;
    const distSegName = `${P.label}O`;

    if (isRightAtP) {
      // Textbook Case A: Right triangle at P (e.g. A to line BE) -> TEKNIK LUAS SEGITIGA with \cancel{\frac{1}{2}}!
      return {
        id,
        mode: "point_to_line",
        title: `Jarak titik ${P.label} ke garis ${lineName}`,
        methodBadge: "Teknik Luas Segitiga",
        symbolicResultLatex: symRes,
        numericResultLatex: numRes,
        numericValue: unitDist * edgeLength,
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

    if (isIsosceles) {
      const halfUvSym = formatUnitDistSymbolic(uvSq / 4, symbol);
      return {
        id,
        mode: "point_to_line",
        title: `Jarak titik ${P.label} ke garis ${lineName}`,
        methodBadge: "Teorema Pythagoras",
        symbolicResultLatex: symRes,
        numericResultLatex: numRes,
        numericValue: unitDist * edgeLength,
        stepsLatex: [
          `\\triangle ${P.label}${U.label}${V.label} \\text{ sama kaki } (${P.label}${U.label} = ${P.label}${V.label} = ${s1Sym})`,
          `${distSegName} = \\sqrt{${P.label}${U.label}^2 - \\left(\\frac{1}{2}${lineName}\\right)^2} = \\sqrt{(${s1Sym})^2 - (${halfUvSym})^2}`,
          `${distSegName} = ${symRes}`,
        ],
        helperGeometry: {
          distanceSegment: [P.unitPos, footPos],
          footPoint: { label: "O", pos: footPos },
          helperTriangle: [P.unitPos, U.unitPos, V.unitPos],
          rightAngleMarkers: [{ vertex: footPos, u: P.unitPos, v: U.unitPos }],
          edgeLabels: [
            { p1: P.unitPos, p2: U.unitPos, latex: s1Sym },
            { p1: P.unitPos, p2: footPos, latex: symRes },
          ],
        },
      };
    }

    return {
      id,
      mode: "point_to_line",
      title: `Jarak titik ${P.label} ke garis ${lineName}`,
      methodBadge: "Rumus Heron",
      symbolicResultLatex: symRes,
      numericResultLatex: numRes,
      numericValue: unitDist * edgeLength,
      stepsLatex: [
        `\\text{Hitung luas } \\triangle ${P.label}${U.label}${V.label} \\text{ dengan } ${P.label}${U.label}=${s1Sym},\\; ${P.label}${V.label}=${s2Sym},\\; ${lineName}=${uvSym}`,
        `${distSegName} = \\frac{2 \\cdot L_{\\triangle ${P.label}${U.label}${V.label}}}{${lineName}} = ${symRes}`,
      ],
      helperGeometry: {
        distanceSegment: [P.unitPos, footPos],
        footPoint: { label: "O", pos: footPos },
        helperTriangle: [P.unitPos, U.unitPos, V.unitPos],
        rightAngleMarkers: [{ vertex: footPos, u: P.unitPos, v: U.unitPos }],
        edgeLabels: [{ p1: P.unitPos, p2: footPos, latex: symRes }],
      },
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // MODE 3: POINT TO PLANE (Jarak Titik ke Bidang)
  // ───────────────────────────────────────────────────────────────────────────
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
  const symRes = formatUnitDistSymbolic(dSq, symbol);
  const numRes = formatNumericDist(unitDist, edgeLength);

  // Check if foot coincides with one of the plane's named vertices (e.g. A -> BCGF => foot = B => AB = a)
  const matchingVertex = planeVertices.find((v) => norm(sub(v.unitPos, footPos)) < 1e-4);
  const isDiagonalPlane = Math.abs(dSq - 0.5) < 1e-4;
  const isSlantedThird = Math.abs(dSq - 1 / 3) < 1e-4;
  const isSlantedTwoThirds = Math.abs(dSq - 4 / 3) < 1e-4;

  let stepsLatex: string[];
  let footLabel = matchingVertex ? matchingVertex.label : "O";

  if (matchingVertex) {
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
      `\\text{Garis diagonal ruang menembus tegak lurus bidang } ${planeName} \\text{ di } O`,
      `${P.label}O = ${fracStr} \\cdot d_{\\text{ruang}} = ${fracStr} \\cdot ${symbol}\\sqrt{3} = ${symRes}`,
    ];
  } else {
    stepsLatex = [
      `\\text{Proyeksi ortogonal } ${P.label} \\text{ pada bidang } ${planeName} \\text{ adalah } O`,
      `${P.label}O = ${symRes}`,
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
    stepsLatex,
    helperGeometry: {
      distanceSegment: [P.unitPos, footPos],
      footPoint: { label: footLabel, pos: footPos },
      rightAngleMarkers: [{ vertex: footPos, u: P.unitPos, v: v0 }],
      highlightedPlane: planeVertices.map((v) => v.unitPos),
      edgeLabels: [{ p1: P.unitPos, p2: footPos, latex: symRes }],
    },
  };
}
