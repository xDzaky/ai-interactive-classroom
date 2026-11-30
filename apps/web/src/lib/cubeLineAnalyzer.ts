/**
 * cubeLineAnalyzer.ts — Detects drawn 3D/2D distance lines (Diagonal Ruang, Diagonal Sisi,
 * Titik-ke-Garis, Rusuk) directly from a user's drawn wireframe cube / polygon on canvas
 * and builds the exact `DistanceCardQueryItem[]` to spawn beside the object!
 */
import type {
  SceneState,
  DistanceCardQueryItem,
  Shape2DFormulaSpec,
} from '@ai-classroom/whiteboard-core';
import { computeObjectBbox } from './selectionHitTest';

interface Pt {
  x: number;
  y: number;
}

const NATIVE_2D_SHAPE_TYPES = new Set([
  'rect',
  'triangle',
  'circle',
  'ellipse',
  'rhombus',
  'parallelogram',
  'trapezoid',
  'kite',
  'polygon',
]);

/**
 * Canonical 2D Bangun Datar formulas matching
 * `Rumus Luas dan Keliling Bangun Datar` textbook reference.
 */
export function get2DShapeFormulaSpec(shapeKey: string): Shape2DFormulaSpec {
  switch (shapeKey) {
    case 'segitiga_sama_sisi':
      return {
        shapeKey,
        title: 'Segitiga Sama Sisi',
        methodBadge: 'Rumus Luas & Keliling Bangun Datar',
        stepsLatex: [
          'L = \\frac{a \\times t}{2} = \\frac{s^2\\sqrt{3}}{4}',
          't = \\frac{s\\sqrt{3}}{2}',
          'K = s + s + s = 3 \\times s',
        ],
        notes: [
          's = panjang sisi sama (ketiga sisi sama panjang, semua sudut 60°)',
          'a = panjang alasnya, t = panjang tingginya',
        ],
      };
    case 'segitiga_sama_kaki':
      return {
        shapeKey,
        title: 'Segitiga Sama Kaki',
        methodBadge: 'Rumus Luas & Keliling Bangun Datar',
        stepsLatex: [
          'L = \\frac{a \\times t}{2}',
          'K = a + b + b = a + 2b',
        ],
        notes: [
          'a = panjang alas, b = panjang kedua sisi kaki sama, t = tinggi',
        ],
      };
    case 'segitiga_siku_siku':
      return {
        shapeKey,
        title: 'Segitiga Siku-Siku',
        methodBadge: 'Rumus Luas, Keliling & Pythagoras',
        stepsLatex: [
          'L = \\frac{a \\times t}{2}',
          'K = a + t + c',
          'c^2 = a^2 + t^2 \\;\\Rightarrow\\; c = \\sqrt{a^2 + t^2}',
        ],
        notes: [
          'a = alas, t = tinggi (sisi siku-siku), c = sisi miring (hipotenusa)',
        ],
      };
    case 'segitiga':
      return {
        shapeKey,
        title: 'Segitiga',
        methodBadge: 'Rumus Luas & Keliling Bangun Datar',
        stepsLatex: [
          'L = \\frac{a \\times t}{2}',
          'K = a + b + c',
        ],
        notes: [
          'a = panjang alasnya, t = panjang tingginya',
        ],
      };
    case 'persegi':
      return {
        shapeKey,
        title: 'Persegi',
        methodBadge: 'Rumus Luas & Keliling Bangun Datar',
        stepsLatex: [
          'L = s \\times s = s^2',
          'K = s + s + s + s = 4 \\times s',
        ],
        notes: [
          's = panjang sisinya (keempat sisi sama panjang & sudut 90°)',
        ],
      };
    case 'persegi_panjang':
      return {
        shapeKey,
        title: 'Persegi Panjang',
        methodBadge: 'Rumus Luas & Keliling Bangun Datar',
        stepsLatex: [
          'L = p \\times l',
          'K = p + l + p + l = 2 \\times (p + l)',
        ],
        notes: [
          'p = panjang sisinya, l = lebar sisinya',
        ],
      };
    case 'jajar_genjang':
      return {
        shapeKey,
        title: 'Jajar Genjang',
        methodBadge: 'Rumus Luas & Keliling Bangun Datar',
        stepsLatex: [
          'L = a \\times t',
          'K = a + b + a + b = 2 \\times (a + b)',
        ],
        notes: [
          'a = panjang alasnya, t = panjang tingginya, b = sisi miring',
        ],
      };
    case 'belah_ketupat':
      return {
        shapeKey,
        title: 'Belah Ketupat',
        methodBadge: 'Rumus Luas & Keliling Bangun Datar',
        stepsLatex: [
          'L = \\frac{d_1 \\times d_2}{2}',
          'K = s + s + s + s = 4 \\times s',
        ],
        notes: [
          'd₁ = panjang diagonal 1, d₂ = panjang diagonal 2, s = panjang sisi',
        ],
      };
    case 'layang_layang':
      return {
        shapeKey,
        title: 'Layang-layang',
        methodBadge: 'Rumus Luas & Keliling Bangun Datar',
        stepsLatex: [
          'L = \\frac{d_1 \\times d_2}{2}',
          'K = a + b + a + b = 2 \\times (a + b)',
        ],
        notes: [
          'd₁ = panjang diagonal 1, d₂ = panjang diagonal 2',
        ],
      };
    case 'trapesium':
      return {
        shapeKey,
        title: 'Trapesium',
        methodBadge: 'Rumus Luas & Keliling Bangun Datar',
        stepsLatex: [
          'L = \\frac{\\text{JSS} \\times t}{2} = \\frac{(a + b) \\times t}{2}',
          'K = a + b + c + d',
        ],
        notes: [
          'JSS = jumlah sisi sejajar (a + b), t = panjang tinggi trapesium',
        ],
      };
    case 'lingkaran':
      return {
        shapeKey,
        title: 'Lingkaran',
        methodBadge: 'Rumus Luas & Keliling Bangun Datar',
        stepsLatex: [
          'L = \\pi \\cdot r \\cdot r = \\pi r^2 \\quad \\text{atau} \\quad L = \\frac{1}{4} \\cdot \\pi \\cdot d^2',
          'K = \\pi \\cdot d \\quad \\text{atau} \\quad K = 2 \\cdot \\pi \\cdot r',
        ],
        notes: [
          'π = 22/7 atau 3,14, r = panjang jari-jari, d = panjang diameter',
        ],
      };
    case 'elips':
      return {
        shapeKey,
        title: 'Elips',
        methodBadge: 'Rumus Luas & Keliling Bangun Datar',
        stepsLatex: [
          'L = \\pi \\cdot a \\cdot b',
          'K \\approx \\pi \\left[ 3(a+b) - \\sqrt{(3a+b)(a+3b)} \\right]',
        ],
        notes: [
          'a = jari-jari sumbu mayor, b = jari-jari sumbu minor',
        ],
      };
    default: {
      const m = /^segi_(\d+)$/.exec(shapeKey);
      if (m) {
        const n = Number(m[1]);
        return {
          shapeKey,
          title: `Segi-${n} Beraturan`,
          methodBadge: 'Rumus Luas & Keliling Bangun Datar',
          stepsLatex: [
            `L = \\frac{${n} \\cdot s^2}{4 \\tan\\left(\\frac{180^\\circ}{${n}}\\right)} = \\frac{1}{2} \\cdot K \\cdot a_p`,
            `K = ${n} \\times s`,
          ],
          notes: [
            `n = ${n} sisi sama panjang, s = panjang sisi, aₚ = apotema`,
          ],
        };
      }
      return {
        shapeKey: 'segi_empat',
        title: 'Segi Empat',
        methodBadge: 'Rumus Keliling Bangun Datar',
        stepsLatex: [
          'K = a + b + c + d',
        ],
        notes: [
          'Keliling = jumlah panjang semua sisinya',
        ],
      };
    }
  }
}

const CUBE_EDGE_PAIRS = new Set([
  'A-B', 'B-C', 'C-D', 'A-D',
  'E-F', 'F-G', 'G-H', 'E-H',
  'A-E', 'B-F', 'C-G', 'D-H',
]);

const FACE_DIAGONALS: Array<[string, string]> = [
  ['A', 'C'], ['B', 'D'], ['E', 'G'], ['F', 'H'],
  ['A', 'F'], ['B', 'E'], ['B', 'G'], ['C', 'F'],
  ['C', 'H'], ['D', 'G'], ['A', 'H'], ['D', 'E'],
];

function pairKey(a: string, b: string): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

function dist(a: Pt, b: Pt): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Checks whether the current selection can be analyzed for geometry formulas:
 * - True for 2D bangun datar (native shapes OR hand-drawn polygons with/without tick marks)
 * - True for 3D `viz_solid` or 3D cube wireframes WITH an actual drawn/marked distance line
 * - False for plain unmarked 3D cubes (12 edges only) so the Analisis button stays hidden!
 */
export function canAnalyzeGeometryLine(selectedIds: string[], scene: SceneState): boolean {
  if (selectedIds.length === 0) return false;
  let hasCandidateObject = false;
  for (const id of selectedIds) {
    const obj = scene.objects[id];
    if (!obj) continue;
    if (obj.object_type === 'viz_solid') return true;
    const p = obj.props as Record<string, unknown>;
    if (Array.isArray(p.multiSegments) && p.multiSegments.length >= 1) {
      hasCandidateObject = true;
    } else if (Array.isArray(p.customPoints) && p.customPoints.length >= 6) {
      hasCandidateObject = true;
    } else if (NATIVE_2D_SHAPE_TYPES.has(obj.object_type)) {
      hasCandidateObject = true;
    } else if (
      selectedIds.length >= 2 &&
      (obj.object_type === 'line' || obj.object_type === 'arrow')
    ) {
      hasCandidateObject = true;
    }
  }
  if (!hasCandidateObject) return false;
  return analyzeGeometryLineFromSelection(selectedIds, scene) !== null;
}

interface SegItem {
  p1: Pt;
  p2: Pt;
  len: number;
  raw: number[];
}

function pointToSegmentProj(
  pt: Pt,
  a: Pt,
  b: Pt,
): { dist: number; t: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return { dist: dist(pt, a), t: 0 };
  const t = ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq;
  const clamped = Math.max(0, Math.min(1, t));
  const px = a.x + clamped * dx;
  const py = a.y + clamped * dy;
  return { dist: Math.hypot(pt.x - px, pt.y - py), t };
}

function clusterEndpoints(
  segs: SegItem[],
  clusterTol: number,
): Array<{ x: number; y: number; count: number }> {
  const clusters: Array<{ x: number; y: number; count: number }> = [];
  for (const s of segs) {
    for (const pt of [s.p1, s.p2]) {
      const hit = clusters.find((c) => Math.hypot(c.x - pt.x, c.y - pt.y) <= clusterTol);
      if (hit) {
        hit.x = (hit.x * hit.count + pt.x) / (hit.count + 1);
        hit.y = (hit.y * hit.count + pt.y) / (hit.count + 1);
        hit.count++;
      } else {
        clusters.push({ x: pt.x, y: pt.y, count: 1 });
      }
    }
  }
  return clusters;
}

/**
 * Separates main structural polygon/cube edges from short equal-side tick marks (`|`, `||`)
 * drawn across edge midpoints, and counts how many tick marks sit on each structural edge.
 */
function separateStructuralAndTickSegments(
  segs: number[][],
  objDiag: number,
): {
  structural: SegItem[];
  tickCounts: number[];
  tickSegments: SegItem[];
} {
  const items: SegItem[] = [];
  for (const s of segs) {
    if (!Array.isArray(s) || s.length < 4) continue;
    const p1: Pt = { x: s[0], y: s[1] };
    const p2: Pt = { x: s[s.length - 2], y: s[s.length - 1] };
    const len = dist(p1, p2);
    if (len < 1) continue;
    items.push({ p1, p2, len, raw: s });
  }
  if (items.length === 0) {
    return { structural: [], tickCounts: [], tickSegments: [] };
  }

  const longestEdge = Math.max(...items.map((it) => it.len));
  const clusterTol = Math.max(12, objDiag * 0.045);
  const allClusters = clusterEndpoints(items, clusterTol);
  const degOf = (pt: Pt): number => {
    const c = allClusters.find((cl) => Math.hypot(cl.x - pt.x, cl.y - pt.y) <= clusterTol);
    return c ? c.count : 1;
  };

  const isTick = new Array<boolean>(items.length).fill(false);
  const tickHost = new Array<number>(items.length).fill(-1);
  const midSnapTol = Math.max(18, objDiag * 0.085);

  for (let i = 0; i < items.length; i++) {
    const t = items[i];
    // True equal-side tick marks (`|`) are short dashes (< 18% diag & < 28% longest edge)
    // that CROSS across the middle of a longer edge (endpoints on opposite sides of the host edge!).
    // This prevents short slanted sides of wide flat trapezoids/parallelograms (e.g. 360x80) from EVER being dropped!
    if (t.len >= Math.max(44, objDiag * 0.19) || t.len >= longestEdge * 0.3) continue;
    // Tick marks have free dangling endpoints (degree 1)
    if (degOf(t.p1) > 1 || degOf(t.p2) > 1) continue;

    const mid: Pt = { x: (t.p1.x + t.p2.x) / 2, y: (t.p1.y + t.p2.y) / 2 };
    const tvx = (t.p2.x - t.p1.x) / t.len;
    const tvy = (t.p2.y - t.p1.y) / t.len;

    let bestHost = -1;
    let bestDist = midSnapTol;
    for (let j = 0; j < items.length; j++) {
      if (i === j) continue;
      const e = items[j];
      if (e.len < longestEdge * 0.35) continue;
      const proj = pointToSegmentProj(mid, e.p1, e.p2);
      if (proj.t < 0.15 || proj.t > 0.85) continue;
      if (proj.dist > bestDist) continue;
      const evx = (e.p2.x - e.p1.x) / e.len;
      const evy = (e.p2.y - e.p1.y) / e.len;
      const cosAngle = Math.abs(tvx * evx + tvy * evy);
      if (cosAngle >= 0.72) continue;
      // Endpoints of tick mark must straddle (lie on opposite sides of) the host edge!
      const side1 = (t.p1.x - e.p1.x) * evy - (t.p1.y - e.p1.y) * evx;
      const side2 = (t.p2.x - e.p1.x) * evy - (t.p2.y - e.p1.y) * evx;
      if (side1 * side2 < 0) {
        bestDist = proj.dist;
        bestHost = j;
      }
    }

    if (bestHost >= 0) {
      isTick[i] = true;
      tickHost[i] = bestHost;
    }
  }

  const structural: SegItem[] = [];
  const origToStructIdx = new Map<number, number>();
  const tickSegments: SegItem[] = [];

  for (let i = 0; i < items.length; i++) {
    if (isTick[i]) {
      tickSegments.push(items[i]);
    } else {
      origToStructIdx.set(i, structural.length);
      structural.push(items[i]);
    }
  }

  const tickCounts = new Array<number>(structural.length).fill(0);
  for (let i = 0; i < items.length; i++) {
    if (isTick[i] && tickHost[i] >= 0) {
      const sIdx = origToStructIdx.get(tickHost[i]);
      if (sIdx !== undefined) tickCounts[sIdx]++;
    }
  }

  return { structural, tickCounts, tickSegments };
}

/**
 * Strictly checks if the structural segments represent a 3D oblique cube wireframe:
 * requires >= 10 structural edges AND >= 8 vertex clusters with at least 6 corners
 * having vertex degree >= 3 (every corner of a 3D cube has 3 incident edges!).
 * Prevents 2D triangles/polygons with tick marks from EVER being misclassified as a 3D cube!
 */
function isLikely3DCubeWireframe(
  structural: SegItem[],
  objDiag: number,
): boolean {
  if (structural.length < 10) return false;
  const clusterTol = Math.max(14, objDiag * 0.045);
  const clusters = clusterEndpoints(structural, clusterTol);
  if (clusters.length < 8) return false;
  const deg3Plus = clusters.filter((c) => c.count >= 3).length;
  return deg3Plus >= 6;
}

function angleDegAt(prev: Pt, curr: Pt, next: Pt): number {
  const v1x = prev.x - curr.x;
  const v1y = prev.y - curr.y;
  const v2x = next.x - curr.x;
  const v2y = next.y - curr.y;
  const l1 = Math.hypot(v1x, v1y);
  const l2 = Math.hypot(v2x, v2y);
  if (l1 < 1e-6 || l2 < 1e-6) return 0;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

function areParallel(a1: Pt, a2: Pt, b1: Pt, b2: Pt, sinTol = 0.14): boolean {
  const ax = a2.x - a1.x;
  const ay = a2.y - a1.y;
  const bx = b2.x - b1.x;
  const by = b2.y - b1.y;
  const la = Math.hypot(ax, ay);
  const lb = Math.hypot(bx, by);
  if (la < 1e-6 || lb < 1e-6) return false;
  const sinAngle = Math.abs(ax * by - ay * bx) / (la * lb);
  return sinAngle <= sinTol;
}

/**
 * Classifies a 2D Bangun Datar from either:
 * 1) A native 2D shape object (`triangle`, `rect`, `circle`, `rhombus`, `parallelogram`, `trapezoid`, `kite`, `ellipse`, regular `polygon`), OR
 * 2) Hand-drawn / merged `multiSegments` or selected `line`s forming a 2D polygon (with or without equal-side tick marks `|`).
 */
export function classify2DShapeFromSelection(
  selectedIds: string[],
  scene: SceneState,
  allSegs: number[][],
  objDiag: number,
): Shape2DFormulaSpec | null {
  // 1. Single native 2D shape (without multiSegments)
  if (selectedIds.length === 1) {
    const obj = scene.objects[selectedIds[0]];
    if (obj) {
      const p = obj.props as Record<string, unknown>;
      const hasMulti = Array.isArray(p.multiSegments) && p.multiSegments.length > 0;
      if (!hasMulti) {
        switch (obj.object_type) {
          case 'rect': {
            const w = Math.abs(Number(p.w ?? p.width ?? 100));
            const h = Math.abs(Number(p.h ?? p.height ?? 100));
            const ratioDiff = Math.abs(w - h) / Math.max(w, h, 1);
            return get2DShapeFormulaSpec(ratioDiff <= 0.08 ? 'persegi' : 'persegi_panjang');
          }
          case 'triangle': {
            const w = Math.abs(Number(p.w ?? p.width ?? 100));
            const h = Math.abs(Number(p.h ?? p.height ?? 100));
            const idealEqH = (w * Math.sqrt(3)) / 2;
            if (Math.abs(h - idealEqH) / Math.max(w, h, 1) <= 0.14) {
              return get2DShapeFormulaSpec('segitiga_sama_sisi');
            }
            return get2DShapeFormulaSpec('segitiga');
          }
          case 'parallelogram':
            return get2DShapeFormulaSpec('jajar_genjang');
          case 'rhombus':
            return get2DShapeFormulaSpec('belah_ketupat');
          case 'kite':
            return get2DShapeFormulaSpec('layang_layang');
          case 'trapezoid':
            return get2DShapeFormulaSpec('trapesium');
          case 'circle':
            return get2DShapeFormulaSpec('lingkaran');
          case 'ellipse': {
            const rx = Math.abs(Number(p.rx ?? Number(p.w ?? 100) / 2));
            const ry = Math.abs(Number(p.ry ?? Number(p.h ?? 100) / 2));
            const diff = Math.abs(rx - ry) / Math.max(rx, ry, 1);
            return get2DShapeFormulaSpec(diff <= 0.15 ? 'lingkaran' : 'elips');
          }
          case 'polygon': {
            const sides = Number(p.sides ?? 0);
            if (sides === 3) return get2DShapeFormulaSpec('segitiga_sama_sisi');
            if (sides === 4) return get2DShapeFormulaSpec('persegi');
            if (sides >= 5) return get2DShapeFormulaSpec(`segi_${sides}`);
            break;
          }
        }
      }
    }
  }

  // 2. Drawn / merged 2D polygon from segments (with tick-mark & overshoot/hook awareness!)
  if (allSegs.length < 3) return null;
  const { structural, tickCounts } = separateStructuralAndTickSegments(allSegs, objDiag);
  if (structural.length < 3) return null;
  if (isLikely3DCubeWireframe(structural, objDiag)) return null;

  // Filter out tiny accidental corner hooks/stubs (e.g. a 10px tail at a trapezoid corner)
  const longestStruct = Math.max(...structural.map((s) => s.len));
  const stubThreshold = Math.min(longestStruct * 0.16, Math.max(18, objDiag * 0.09));
  const mainStructural =
    structural.length > 3
      ? structural.filter((s) => s.len >= stubThreshold)
      : structural;
  const effectiveSegs = mainStructural.length >= 3 ? mainStructural : structural;

  const clusterTol = Math.max(18, objDiag * 0.065);
  const clusters = clusterEndpoints(effectiveSegs, clusterTol);
  let corners = clusters.filter((c) => c.count >= 2);

  // Robust fallback for hand-drawn 3-gons & 4-gons with slight overshoots or gaps at corners:
  // compute pairwise line intersections near segment endpoints!
  if (
    (effectiveSegs.length === 3 && corners.length !== 3) ||
    (effectiveSegs.length === 4 && corners.length !== 4)
  ) {
    const rawIntersections: Array<{ x: number; y: number; count: number }> = [];
    for (let i = 0; i < effectiveSegs.length; i++) {
      for (let j = i + 1; j < effectiveSegs.length; j++) {
        const s1 = effectiveSegs[i];
        const s2 = effectiveSegs[j];
        const d1x = s1.p2.x - s1.p1.x;
        const d1y = s1.p2.y - s1.p1.y;
        const d2x = s2.p2.x - s2.p1.x;
        const d2y = s2.p2.y - s2.p1.y;
        const denom = d1x * d2y - d1y * d2x;
        if (Math.abs(denom) < 1e-4) continue;
        // Skip near-parallel pairs
        const sinAng = Math.abs(denom) / (s1.len * s2.len);
        if (sinAng < 0.18) continue;
        const t = ((s2.p1.x - s1.p1.x) * d2y - (s2.p1.y - s1.p1.y) * d2x) / denom;
        const u = ((s2.p1.x - s1.p1.x) * d1y - (s2.p1.y - s1.p1.y) * d1x) / denom;
        const nearEndT = (t >= -0.25 && t <= 0.28) || (t >= 0.72 && t <= 1.25);
        const nearEndU = (u >= -0.25 && u <= 0.28) || (u >= 0.72 && u <= 1.25);
        if (nearEndT && nearEndU) {
          const ix = s1.p1.x + t * d1x;
          const iy = s1.p1.y + t * d1y;
          const hit = rawIntersections.find((c) => Math.hypot(c.x - ix, c.y - iy) <= clusterTol);
          if (hit) {
            hit.x = (hit.x * hit.count + ix) / (hit.count + 1);
            hit.y = (hit.y * hit.count + iy) / (hit.count + 1);
            hit.count++;
          } else {
            rawIntersections.push({ x: ix, y: iy, count: 2 });
          }
        }
      }
    }
    if (rawIntersections.length === effectiveSegs.length) {
      corners = rawIntersections;
    }
  }

  // --- TRIANGLE (3 outer vertices) ---
  if (corners.length === 3) {
    const cx = (corners[0].x + corners[1].x + corners[2].x) / 3;
    const cy = (corners[0].y + corners[1].y + corners[2].y) / 3;
    const verts = [...corners].sort(
      (a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx),
    );
    const sideLens = [
      dist(verts[0], verts[1]),
      dist(verts[1], verts[2]),
      dist(verts[2], verts[0]),
    ];
    const angles = [
      angleDegAt(verts[2], verts[0], verts[1]),
      angleDegAt(verts[0], verts[1], verts[2]),
      angleDegAt(verts[1], verts[2], verts[0]),
    ];

    // Map tick counts onto the 3 outer edges
    const edgeTicks = [0, 0, 0];
    for (let i = 0; i < structural.length; i++) {
      const s = structural[i];
      for (let e = 0; e < 3; e++) {
        const va = verts[e];
        const vb = verts[(e + 1) % 3];
        const matchFwd = dist(s.p1, va) <= clusterTol && dist(s.p2, vb) <= clusterTol;
        const matchRev = dist(s.p1, vb) <= clusterTol && dist(s.p2, va) <= clusterTol;
        if (matchFwd || matchRev) {
          edgeTicks[e] += tickCounts[i];
        }
      }
    }

    // Priority 1: explicit equal-side tick marks (e.g. 3 sides marked `|`)
    const nonZeroTicks = edgeTicks.filter((t) => t > 0);
    if (nonZeroTicks.length === 3 && edgeTicks[0] === edgeTicks[1] && edgeTicks[1] === edgeTicks[2]) {
      return get2DShapeFormulaSpec('segitiga_sama_sisi');
    }
    if (nonZeroTicks.length === 2 && nonZeroTicks[0] === nonZeroTicks[1]) {
      return get2DShapeFormulaSpec('segitiga_sama_kaki');
    }

    // Priority 2: geometric side lengths & angles
    const minL = Math.min(...sideLens);
    const maxL = Math.max(...sideLens);
    if (minL > 0 && maxL / minL <= 1.15) {
      return get2DShapeFormulaSpec('segitiga_sama_sisi');
    }
    if (angles.some((ang) => Math.abs(ang - 90) <= 9)) {
      return get2DShapeFormulaSpec('segitiga_siku_siku');
    }
    const sortedL = [...sideLens].sort((a, b) => a - b);
    if (
      (sortedL[1] - sortedL[0]) / Math.max(sortedL[1], 1) <= 0.12 ||
      (sortedL[2] - sortedL[1]) / Math.max(sortedL[2], 1) <= 0.12
    ) {
      return get2DShapeFormulaSpec('segitiga_sama_kaki');
    }
    return get2DShapeFormulaSpec('segitiga');
  }

  // --- QUADRILATERAL (4 outer vertices) ---
  if (corners.length === 4) {
    const cx = corners.reduce((s, c) => s + c.x, 0) / 4;
    const cy = corners.reduce((s, c) => s + c.y, 0) / 4;
    const verts = [...corners].sort(
      (a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx),
    );
    const sideLens = [0, 1, 2, 3].map((i) => dist(verts[i], verts[(i + 1) % 4]));
    const angles = [0, 1, 2, 3].map((i) =>
      angleDegAt(verts[(i + 3) % 4], verts[i], verts[(i + 1) % 4]),
    );

    const edgeTicks = [0, 0, 0, 0];
    for (let i = 0; i < structural.length; i++) {
      const s = structural[i];
      for (let e = 0; e < 4; e++) {
        const va = verts[e];
        const vb = verts[(e + 1) % 4];
        const matchFwd = dist(s.p1, va) <= clusterTol && dist(s.p2, vb) <= clusterTol;
        const matchRev = dist(s.p1, vb) <= clusterTol && dist(s.p2, va) <= clusterTol;
        if (matchFwd || matchRev) {
          edgeTicks[e] += tickCounts[i];
        }
      }
    }

    const allRight = angles.every((ang) => Math.abs(ang - 90) <= 8);
    const minL = Math.min(...sideLens);
    const maxL = Math.max(...sideLens);
    const allTicksEqual =
      edgeTicks.every((t) => t > 0) &&
      edgeTicks.every((t) => t === edgeTicks[0]);
    const allSidesEqual = allTicksEqual || (minL > 0 && maxL / minL <= 1.15);

    const par02 = areParallel(verts[0], verts[1], verts[2], verts[3]);
    const par13 = areParallel(verts[1], verts[2], verts[3], verts[0]);

    // Check if the 4 edges are tilted ~45° (diamond / Belah Ketupat orientation)
    const isDiamondTilted = [0, 1, 2, 3].every((i) => {
      const dx = Math.abs(verts[(i + 1) % 4].x - verts[i].x);
      const dy = Math.abs(verts[(i + 1) % 4].y - verts[i].y);
      const len = Math.hypot(dx, dy);
      if (len < 1e-6) return false;
      const sinH = dy / len;
      return sinH > 0.35 && sinH < 0.94;
    });

    if (allSidesEqual && (!allRight || isDiamondTilted)) return get2DShapeFormulaSpec('belah_ketupat');
    if (allRight && allSidesEqual) return get2DShapeFormulaSpec('persegi');
    if (allRight) return get2DShapeFormulaSpec('persegi_panjang');
    if (par02 && par13) return get2DShapeFormulaSpec('jajar_genjang');

    // Check Kite (Layang-layang) BEFORE loose trapezoid: 2 distinct pairs of adjacent equal sides
    // where opposite sides are NOT strictly parallel!
    const adjPairA =
      Math.abs(sideLens[0] - sideLens[1]) / Math.max(sideLens[0], sideLens[1], 1) <= 0.22 &&
      Math.abs(sideLens[2] - sideLens[3]) / Math.max(sideLens[2], sideLens[3], 1) <= 0.22 &&
      Math.abs(sideLens[0] - sideLens[2]) / Math.max(sideLens[0], sideLens[2], 1) > 0.15;
    const adjPairB =
      Math.abs(sideLens[1] - sideLens[2]) / Math.max(sideLens[1], sideLens[2], 1) <= 0.22 &&
      Math.abs(sideLens[3] - sideLens[0]) / Math.max(sideLens[3], sideLens[0], 1) <= 0.22 &&
      Math.abs(sideLens[1] - sideLens[3]) / Math.max(sideLens[1], sideLens[3], 1) > 0.15;
    if ((adjPairA || adjPairB) && !par02 && !par13) return get2DShapeFormulaSpec('layang_layang');

    if (par02 !== par13) return get2DShapeFormulaSpec('trapesium');
    if (adjPairA || adjPairB) return get2DShapeFormulaSpec('layang_layang');

    return get2DShapeFormulaSpec('segi_empat');
  }

  return null;
}

/**
 * Infers the 8 canonical cube corners A..H in 2D screen coordinates from the
 * clustered vertices of a drawn oblique 3D cube wireframe.
 * - Strictly requires a genuine 3D cube wireframe (>= 10 structural edges, >= 6 corners of degree >= 3)
 *   so 2D polygons with tick marks NEVER get misclassified as 3D cubes!
 * - Uses scale-adaptive clustering tolerance (works at 14% zoom huge cubes AND 100% normal cubes!)
 * - Honors any user-placed text labels (even partial labels like A, B, C, D) on top of geometric inference!
 */
function inferCubeCorners2D(
  segs: number[][],
  objDiag: number,
  groupedLabels?: Array<{ x: number; y: number; text: string }>,
): Record<string, Pt> | null {
  const { structural } = separateStructuralAndTickSegments(segs, objDiag);
  if (!isLikely3DCubeWireframe(structural, objDiag)) return null;

  const clusterTol = Math.max(14, objDiag * 0.045);
  const clusters = clusterEndpoints(structural, clusterTol);
  if (clusters.length < 8) return null;

  // Pick the 8 true cube corners (highest incident edge count!)
  const top8 = [...clusters]
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map((c) => ({ x: c.x, y: c.y }));

  // Split into top 4 (smaller y) and bottom 4 (larger y)
  const sortedByY = [...top8].sort((a, b) => a.y - b.y);
  const top4 = sortedByY.slice(0, 4);
  const bot4 = sortedByY.slice(4, 8);

  // Within top4: upper 2 = back-top (H left, G right); lower 2 = front-top (E left, F right)
  const topSortedY = [...top4].sort((a, b) => a.y - b.y);
  const backTop = topSortedY.slice(0, 2).sort((a, b) => a.x - b.x);
  const frontTop = topSortedY.slice(2, 4).sort((a, b) => a.x - b.x);

  // Within bot4: upper 2 = back-bottom (D left, C right); lower 2 = front-bottom (A left, B right)
  const botSortedY = [...bot4].sort((a, b) => a.y - b.y);
  const backBot = botSortedY.slice(0, 2).sort((a, b) => a.x - b.x);
  const frontBot = botSortedY.slice(2, 4).sort((a, b) => a.x - b.x);

  const corners: Record<string, Pt> = {
    H: backTop[0],
    G: backTop[1],
    E: frontTop[0],
    F: frontTop[1],
    D: backBot[0],
    C: backBot[1],
    A: frontBot[0],
    B: frontBot[1],
  };

  // Refine/confirm with ANY user-placed text labels A..H (even partial A,B,C,D!)
  if (groupedLabels && groupedLabels.length > 0) {
    const validLetters = new Set(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
    const labelSnapMax = Math.max(60, objDiag * 0.22);
    for (const lbl of groupedLabels) {
      const letter = lbl.text.trim().toUpperCase();
      if (!validLetters.has(letter)) continue;
      let best: Pt | null = null;
      let bestD = labelSnapMax;
      for (const c of clusters) {
        const d = dist(c, lbl);
        if (d < bestD) {
          bestD = d;
          best = { x: c.x, y: c.y };
        }
      }
      if (best) corners[letter] = best;
    }
  }

  return corners;
}

function findNearestCorner(pt: Pt, corners: Record<string, Pt>, maxDist = 26): string | null {
  let bestKey: string | null = null;
  let bestD = maxDist;
  for (const [k, v] of Object.entries(corners)) {
    const d = dist(pt, v);
    if (d < bestD) {
      bestD = d;
      bestKey = k;
    }
  }
  return bestKey;
}

export interface AngleMarkerSpec {
  vertex: { x: number; y: number };
  u1: { x: number; y: number };
  u2: { x: number; y: number };
  startAngleDeg: number;
  sweepDeg: number;
  angleDeg: number;
  isRightAngle: boolean;
  radius: number;
  label: string;
}

export interface GeometryLineAnalysisResult {
  queries: DistanceCardQueryItem[];
  shapeFormula2D?: Shape2DFormulaSpec;
  angleMarker?: AngleMarkerSpec;
  spawnX: number;
  spawnY: number;
  cardW: number;
  cardH: number;
  contentScale: number;
  edgeLength: number;
  linkedObjectId?: string;
}

/**
 * Detects an angle formed by 2 intersecting/meeting line segments (either 2 selected lines
 * or a 2-segment merged object) and builds both:
 * 1) Exact `AngleMarkerSpec` (for crisp 90° `∟` square OR smooth arc `⌒ θ°` on canvas)
 * 2) Clean textbook `Shape2DFormulaSpec` matching `LKPD Pengukuran dan Jenis-Jenis Sudut`.
 */
export function classify2LineAngle(
  allSegs: number[][],
  objDiag: number,
): { angleMarker: AngleMarkerSpec; shapeFormula2D: Shape2DFormulaSpec } | null {
  const valid: Array<{ a: Pt; b: Pt; len: number }> = [];
  for (const s of allSegs) {
    if (!Array.isArray(s) || s.length < 4) continue;
    const a: Pt = { x: s[0], y: s[1] };
    const b: Pt = { x: s[s.length - 2], y: s[s.length - 1] };
    const len = dist(a, b);
    if (len >= 12) valid.push({ a, b, len });
  }
  if (valid.length !== 2) return null;

  const [s1, s2] = valid;
  const endpointTol = Math.max(28, objDiag * 0.14);

  // 1. Check closest endpoint pair (standard V / L corner)
  const pairs: Array<{ p1: Pt; o1: Pt; p2: Pt; o2: Pt; d: number }> = [
    { p1: s1.a, o1: s1.b, p2: s2.a, o2: s2.b, d: dist(s1.a, s2.a) },
    { p1: s1.a, o1: s1.b, p2: s2.b, o2: s2.a, d: dist(s1.a, s2.b) },
    { p1: s1.b, o1: s1.a, p2: s2.a, o2: s2.b, d: dist(s1.b, s2.a) },
    { p1: s1.b, o1: s1.a, p2: s2.b, o2: s2.a, d: dist(s1.b, s2.b) },
  ];
  pairs.sort((x, y) => x.d - y.d);

  let vertex: Pt | null = null;
  let ray1End: Pt | null = null;
  let ray2End: Pt | null = null;

  if (pairs[0].d <= endpointTol) {
    vertex = {
      x: (pairs[0].p1.x + pairs[0].p2.x) / 2,
      y: (pairs[0].p1.y + pairs[0].p2.y) / 2,
    };
    ray1End = pairs[0].o1;
    ray2End = pairs[0].o2;
  } else {
    // 2. Check segment intersection (X or T junction)
    const d1x = s1.b.x - s1.a.x;
    const d1y = s1.b.y - s1.a.y;
    const d2x = s2.b.x - s2.a.x;
    const d2y = s2.b.y - s2.a.y;
    const denom = d1x * d2y - d1y * d2x;
    if (Math.abs(denom) > 1e-6) {
      const t = ((s2.a.x - s1.a.x) * d2y - (s2.a.y - s1.a.y) * d2x) / denom;
      const u = ((s2.a.x - s1.a.x) * d1y - (s2.a.y - s1.a.y) * d1x) / denom;
      if (t >= -0.15 && t <= 1.15 && u >= -0.15 && u <= 1.15) {
        vertex = { x: s1.a.x + t * d1x, y: s1.a.y + t * d1y };
        ray1End = dist(vertex, s1.b) >= dist(vertex, s1.a) ? s1.b : s1.a;
        ray2End = dist(vertex, s2.b) >= dist(vertex, s2.a) ? s2.b : s2.a;
      }
    }
  }

  if (!vertex || !ray1End || !ray2End) return null;

  const l1 = dist(vertex, ray1End);
  const l2 = dist(vertex, ray2End);
  if (l1 < 8 || l2 < 8) return null;

  const u1 = { x: (ray1End.x - vertex.x) / l1, y: (ray1End.y - vertex.y) / l1 };
  const u2 = { x: (ray2End.x - vertex.x) / l2, y: (ray2End.y - vertex.y) / l2 };

  const rawA1 = (Math.atan2(u1.y, u1.x) * 180) / Math.PI;
  const rawA2 = (Math.atan2(u2.y, u2.x) * 180) / Math.PI;
  let sweep = (((rawA2 - rawA1) % 360) + 360) % 360;
  let startAngleDeg = rawA1;
  if (sweep > 180) {
    sweep = 360 - sweep;
    startAngleDeg = rawA2;
  }

  // Snap near canonical textbook angles (within 1.5° for 30/45/60/90..., 0.4° for any integer)
  const canonicalAngles = [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180];
  let displayDeg = Math.round(sweep * 10) / 10;
  for (const ca of canonicalAngles) {
    if (Math.abs(sweep - ca) <= 1.2) {
      displayDeg = ca;
      break;
    }
  }
  if (Math.abs(displayDeg - Math.round(displayDeg)) <= 0.35) {
    displayDeg = Math.round(displayDeg);
  }

  const isRightAngle = displayDeg === 90;
  const radius = Math.round(Math.max(20, Math.min(44, Math.min(l1, l2) * 0.24)));
  const label = `${displayDeg}°`;
  const reflexDeg = Math.round((360 - displayDeg) * 10) / 10;

  let shapeKey = 'sudut_lancip';
  let title = `Sudut Lancip (${label})`;
  const stepsLatex: string[] = [`\\theta = ${displayDeg}^\\circ`];
  const notes: string[] = [];

  if (displayDeg === 0) {
    shapeKey = 'sudut_nol';
    title = 'Sudut Nol Derajat (0°)';
    stepsLatex.push('\\theta = 0^\\circ');
    notes.push('Kedua kaki sudut berimpit searah (besar sudut 0°).');
  } else if (isRightAngle) {
    shapeKey = 'sudut_siku_siku';
    title = 'Sudut Siku-Siku (90°)';
    stepsLatex.push(
      '\\text{Tegak lurus } (\\perp) \\;\\Rightarrow\\; \\theta = 90^\\circ',
      `\\text{Sudut Refleks} = 360^\\circ - 90^\\circ = 270^\\circ`,
    );
    notes.push('Sudut yang terbentuk dari dua kaki sudut yang saling tegak lurus (besar sudut pasti 90°).');
  } else if (displayDeg === 180) {
    shapeKey = 'sudut_lurus';
    title = 'Sudut Lurus (180°)';
    stepsLatex.push('\\theta = 180^\\circ');
    notes.push('Kedua kaki sudut membentuk satu garis lurus berlawanan arah (180°).');
  } else if (displayDeg < 90) {
    shapeKey = 'sudut_lancip';
    title = `Sudut Lancip (${label})`;
    const comp = Math.round((90 - displayDeg) * 10) / 10;
    const supp = Math.round((180 - displayDeg) * 10) / 10;
    stepsLatex.push(
      `0^\\circ < ${displayDeg}^\\circ < 90^\\circ`,
      `\\text{Penyiku} = 90^\\circ - ${displayDeg}^\\circ = ${comp}^\\circ`,
      `\\text{Pelurus} = 180^\\circ - ${displayDeg}^\\circ = ${supp}^\\circ`,
    );
    notes.push('Sudut Lancip: sudut yang besarnya antara 0° dan 90°.');
  } else {
    shapeKey = 'sudut_tumpul';
    title = `Sudut Tumpul (${label})`;
    const supp = Math.round((180 - displayDeg) * 10) / 10;
    stepsLatex.push(
      `90^\\circ < ${displayDeg}^\\circ < 180^\\circ`,
      `\\text{Pelurus} = 180^\\circ - ${displayDeg}^\\circ = ${supp}^\\circ`,
      `\\text{Refleks} = 360^\\circ - ${displayDeg}^\\circ = ${reflexDeg}^\\circ`,
    );
    notes.push('Sudut Tumpul: sudut yang besarnya lebih dari 90° dan kurang dari 180°.');
  }

  return {
    angleMarker: {
      vertex,
      u1,
      u2,
      startAngleDeg,
      sweepDeg: sweep,
      angleDeg: displayDeg,
      isRightAngle,
      radius,
      label,
    },
    shapeFormula2D: {
      shapeKey,
      title,
      methodBadge: 'Pengukuran & Jenis Sudut',
      stepsLatex,
      notes,
    },
  };
}

interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

function boxesOverlap(a: RectBox, b: RectBox, margin = 12): boolean {
  return !(
    a.x + a.w + margin <= b.x ||
    b.x + b.w + margin <= a.x ||
    a.y + a.h + margin <= b.y ||
    b.y + b.h + margin <= a.y
  );
}

/**
 * Finds a collision-free placement for the formula block:
 * 1) Exact right of object (vertically centered)
 * 2) Below the blocking object on the right (if still aligned with source)
 * 3) Directly below the object
 * 4) Left of the object
 * 5) Above the object
 * 6) Further right past any blocking object
 */
function findCollisionFreePlacement(
  objBox: RectBox,
  cardW: number,
  cardH: number,
  gap: number,
  obstacles: RectBox[],
): { x: number; y: number } {
  const centerY = objBox.y + (objBox.h - cardH) * 0.35;
  const rightX = objBox.x + objBox.w + gap;

  const candidates: Array<{ x: number; y: number }> = [
    // 1. Exact right (preferred)
    { x: rightX, y: centerY },
    // 2. Right top-aligned
    { x: rightX, y: objBox.y },
    // 3. Below the object
    { x: objBox.x, y: objBox.y + objBox.h + gap },
    // 4. Left of the object
    { x: objBox.x - cardW - gap, y: centerY },
    // 5. Above the object
    { x: objBox.x, y: objBox.y - cardH - gap },
  ];

  // If something blocks rightX, also add a candidate right past that blocker!
  const rightBox: RectBox = { x: rightX, y: centerY, w: cardW, h: cardH };
  const rightBlockers = obstacles.filter((ob) => boxesOverlap(rightBox, ob, gap * 0.3));
  if (rightBlockers.length > 0) {
    const maxBlockerRight = Math.max(...rightBlockers.map((b) => b.x + b.w));
    const maxBlockerBottom = Math.max(...rightBlockers.map((b) => b.y + b.h));
    candidates.splice(2, 0, { x: rightX, y: maxBlockerBottom + gap });
    candidates.push({ x: maxBlockerRight + gap, y: centerY });
  }

  for (const cand of candidates) {
    const box: RectBox = { x: cand.x, y: cand.y, w: cardW, h: cardH };
    if (!obstacles.some((ob) => boxesOverlap(box, ob, Math.min(16, gap * 0.4)))) {
      return { x: Math.round(cand.x), y: Math.round(cand.y) };
    }
  }

  // Ultimate fallback: place right past the rightmost obstacle near the object
  const fallbackX = rightBlockers.length > 0
    ? Math.max(...rightBlockers.map((b) => b.x + b.w)) + gap
    : rightX;
  return { x: Math.round(fallbackX), y: Math.round(centerY) };
}

/**
 * Analyzes the user's selected cube / shape + drawn distance line(s) and returns
 * exact DistanceCardQueryItem(s) + proportional size & collision-free spawn coordinates!
 */
export function analyzeGeometryLineFromSelection(
  selectedIds: string[],
  scene: SceneState,
): GeometryLineAnalysisResult | null {
  const allSegs: number[][] = [];
  const candidateLines: Array<[Pt, Pt]> = [];
  let activeSegment: [Pt, Pt] | null = null;
  let groupedLabels: Array<{ x: number; y: number; text: string }> | undefined;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let primaryId: string | undefined;

  for (const id of selectedIds) {
    const obj = scene.objects[id];
    if (!obj) continue;
    if (!primaryId) primaryId = obj.id;
    const bbox = computeObjectBbox(obj);
    minX = Math.min(minX, bbox.x);
    maxX = Math.max(maxX, bbox.x + bbox.w);
    minY = Math.min(minY, bbox.y);
    maxY = Math.max(maxY, bbox.y + bbox.h);

    const p = obj.props as Record<string, unknown>;
    if (Array.isArray(p.groupedLabels)) {
      groupedLabels = p.groupedLabels as Array<{ x: number; y: number; text: string }>;
    }
    if (Array.isArray(p.multiSegments) && p.multiSegments.length > 0) {
      const segs = p.multiSegments as number[][];
      // Explode any multi-point polyline (length >= 6) into consecutive 2-point segments!
      for (const s of segs) {
        if (!Array.isArray(s) || s.length < 4) continue;
        if (s.length === 4) {
          allSegs.push(s);
        } else {
          for (let k = 0; k + 3 < s.length; k += 2) {
            const segLen = Math.hypot(s[k + 2] - s[k], s[k + 3] - s[k + 1]);
            if (segLen >= 2) {
              allSegs.push([s[k], s[k + 1], s[k + 2], s[k + 3]]);
            }
          }
        }
      }
      const activeIdx = typeof p.activeSegmentIndex === 'number' ? p.activeSegmentIndex : -1;
      if (activeIdx >= 0 && activeIdx < segs.length && segs[activeIdx].length >= 4) {
        const s = segs[activeIdx];
        activeSegment = [
          { x: s[0], y: s[1] },
          { x: s[s.length - 2], y: s[s.length - 1] },
        ];
      }
    } else if (Array.isArray(p.customPoints) && p.customPoints.length >= 6) {
      const pts = p.customPoints as number[];
      const n = Math.floor(pts.length / 2);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        allSegs.push([pts[i * 2], pts[i * 2 + 1], pts[j * 2], pts[j * 2 + 1]]);
      }
    } else if (obj.object_type === 'line' || obj.object_type === 'arrow') {
      const l: [Pt, Pt] = [
        { x: Number(p.x1 ?? 0), y: Number(p.y1 ?? 0) },
        { x: Number(p.x2 ?? 100), y: Number(p.y2 ?? 100) },
      ];
      candidateLines.push(l);
      allSegs.push([l[0].x, l[0].y, l[1].x, l[1].y]);
    } else if (obj.object_type === 'rect') {
      const x = Number(p.x ?? 0), y = Number(p.y ?? 0), w = Number(p.w ?? 100), h = Number(p.h ?? 100);
      allSegs.push([x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]);
    }
  }

  const objW = isFinite(maxX - minX) ? Math.max(80, maxX - minX) : 260;
  const objH = isFinite(maxY - minY) ? Math.max(80, maxY - minY) : 260;
  const objBox: RectBox = {
    x: isFinite(minX) ? minX : 160,
    y: isFinite(minY) ? minY : 100,
    w: objW,
    h: objH,
  };

  // Scale formula block proportionally to the object's size (works cleanly even at 14% zoom on huge cubes!)
  const contentScale = Number(Math.max(0.75, Math.min(8, objH / 250)).toFixed(2));
  const cardW = Math.round(380 * contentScale);
  const cardH = Math.round(210 * contentScale);
  const gap = Math.round(Math.max(24, objW * 0.1));

  // Collect all other objects on canvas as collision obstacles
  const selSet = new Set(selectedIds);
  const obstacles: RectBox[] = [];
  for (const [oid, o] of Object.entries(scene.objects)) {
    if (selSet.has(oid)) continue;
    obstacles.push(computeObjectBbox(o));
  }
  const { x: spawnX, y: spawnY } = findCollisionFreePlacement(objBox, cardW, cardH, gap, obstacles);

  const objDiag = Math.hypot(objW, objH);
  const cornerSnapDist = Math.max(26, objDiag * 0.09);
  const corners = inferCubeCorners2D(allSegs, objDiag, groupedLabels);

  // If NOT a 3D cube wireframe (and not a 3D viz_solid), check 2-line angle OR 2D Bangun Datar!
  const hasVizSolid = selectedIds.some((id) => scene.objects[id]?.object_type === 'viz_solid');
  if (!corners && !hasVizSolid) {
    const angleRes = classify2LineAngle(allSegs, objDiag);
    if (angleRes) {
      return {
        queries: [],
        shapeFormula2D: angleRes.shapeFormula2D,
        angleMarker: angleRes.angleMarker,
        spawnX,
        spawnY,
        cardW,
        cardH,
        contentScale,
        edgeLength: 6,
        linkedObjectId: primaryId,
      };
    }

    const shapeFormula2D = classify2DShapeFromSelection(selectedIds, scene, allSegs, objDiag);
    if (!shapeFormula2D) return null;
    return {
      queries: [],
      shapeFormula2D,
      spawnX,
      spawnY,
      cardW,
      cardH,
      contentScale,
      edgeLength: 6,
      linkedObjectId: primaryId,
    };
  }

  const queries: DistanceCardQueryItem[] = [];
  const seenKeys = new Set<string>();

  const tryClassifySegment = (pA: Pt, pB: Pt, allowCubeEdge: boolean) => {
    if (!corners) return;
    const k1 = findNearestCorner(pA, corners, cornerSnapDist);
    const k2 = findNearestCorner(pB, corners, cornerSnapDist);

    if (k1 && k2 && k1 !== k2) {
      const pk = pairKey(k1, k2);
      if (!allowCubeEdge && CUBE_EDGE_PAIRS.has(pk)) return;
      if (seenKeys.has(pk)) return;
      seenKeys.add(pk);
      // Normalize canonical alphabetical order (e.g. A -> C, A -> G, B -> D) for textbook clarity
      const [first, second] = k1 < k2 ? [k1, k2] : [k2, k1];
      queries.push({
        id: `q-${Date.now()}-${queries.length}`,
        mode: 'point_to_point',
        p1Label: first,
        p2Label: second,
      });
      return;
    }

    // Check point-to-line (one endpoint at a corner, the other near midpoint of a face diagonal!)
    const cornerKey = k1 ?? k2;
    const otherPt = k1 ? pB : k2 ? pA : null;
    if (cornerKey && otherPt) {
      for (const [u, v] of FACE_DIAGONALS) {
        if (!corners[u] || !corners[v] || u === cornerKey || v === cornerKey) continue;
        const mid: Pt = {
          x: (corners[u].x + corners[v].x) / 2,
          y: (corners[u].y + corners[v].y) / 2,
        };
        if (dist(otherPt, mid) <= cornerSnapDist) {
          const lk = `${cornerKey}->${u}${v}`;
          if (!seenKeys.has(lk)) {
            seenKeys.add(lk);
            queries.push({
              id: `q-${Date.now()}-${queries.length}`,
              mode: 'point_to_line',
              p1Label: cornerKey,
              lineStartLabel: u,
              lineEndLabel: v,
            });
          }
          return;
        }
      }
    }
  };

  // Priority 1: explicitly selected segment inside the grouped cube
  if (activeSegment) {
    tryClassifySegment(activeSegment[0], activeSegment[1], true);
  }

  // Priority 2: any separately selected line(s)
  if (queries.length === 0) {
    for (const [a, b] of candidateLines) {
      tryClassifySegment(a, b, true);
    }
  }

  // Priority 3: scan all segments inside the grouped cube for drawn interior diagonals & point-to-line altitudes!
  // Jointly inspects ALL segments so that:
  // - If BOTH a face diagonal (e.g. B-E, whether 1 segment OR split at midpoint O into E-O & O-B)
  //   AND an altitude from another corner to its midpoint (e.g. A-O) are drawn,
  //   it ALWAYS detects `point_to_line(A -> BE)` and NEVER hallucinates an undrawn diagonal like `E -> AF`!
  if (queries.length === 0 && corners) {
    const segEntries: Array<{ pA: Pt; pB: Pt; isColored: boolean }> = [];
    for (const id of selectedIds) {
      const obj = scene.objects[id];
      const p = obj?.props as Record<string, unknown> | undefined;
      if (Array.isArray(p?.multiSegments)) {
        const segs = p.multiSegments as number[][];
        const styles = Array.isArray(p.multiSegmentStyles)
          ? (p.multiSegmentStyles as Array<{ stroke?: string }>)
          : [];
        segs.forEach((s, idx) => {
          if (s.length < 4) return;
          const st = (styles[idx]?.stroke ?? '').toLowerCase();
          const isColored = Boolean(st && st !== '#0f172a' && st !== '#1e1e1e' && st !== '#000000' && st !== 'black');
          segEntries.push({
            pA: { x: s[0], y: s[1] },
            pB: { x: s[s.length - 2], y: s[s.length - 1] },
            isColored,
          });
        });
      }
    }

    // 3a. Collect all drawn full diagonals (u-v) and corner-to-midpoint segments (p -> O)
    const drawnDiags: Array<{ u: string; v: string; isColored: boolean }> = [];
    const drawnDiagKeys = new Set<string>();
    const cornerToMid: Array<{ corner: string; midPt: Pt; isColored: boolean }> = [];

    for (const entry of segEntries) {
      const k1 = findNearestCorner(entry.pA, corners, cornerSnapDist);
      const k2 = findNearestCorner(entry.pB, corners, cornerSnapDist);
      if (k1 && k2 && k1 !== k2) {
        const pk = pairKey(k1, k2);
        if (!CUBE_EDGE_PAIRS.has(pk) && !drawnDiagKeys.has(pk)) {
          drawnDiagKeys.add(pk);
          const [u, v] = k1 < k2 ? [k1, k2] : [k2, k1];
          drawnDiags.push({ u, v, isColored: entry.isColored });
        }
      } else if ((k1 && !k2) || (!k1 && k2)) {
        const ck = (k1 ?? k2)!;
        const other = k1 ? entry.pB : entry.pA;
        cornerToMid.push({ corner: ck, midPt: other, isColored: entry.isColored });
      }
    }

    // 3b. Detect face diagonals that were split at their midpoint O (e.g., E->O and O->B together form B-E!)
    for (const [u, v] of FACE_DIAGONALS) {
      const pk = pairKey(u, v);
      if (drawnDiagKeys.has(pk) || !corners[u] || !corners[v]) continue;
      const mid: Pt = {
        x: (corners[u].x + corners[v].x) / 2,
        y: (corners[u].y + corners[v].y) / 2,
      };
      const halfU = cornerToMid.find((c) => c.corner === u && dist(c.midPt, mid) <= cornerSnapDist);
      const halfV = cornerToMid.find((c) => c.corner === v && dist(c.midPt, mid) <= cornerSnapDist);
      if (halfU && halfV) {
        drawnDiagKeys.add(pk);
        const [first, second] = u < v ? [u, v] : [v, u];
        drawnDiags.push({ u: first, v: second, isColored: halfU.isColored || halfV.isColored });
      }
    }

    // 3c. First priority: point-to-line where BOTH the target diagonal (u-v) AND the altitude (p -> O) were actually drawn!
    // Sort colored entries first so red teacher annotations win over black wireframe lines.
    const sortedMids = [...cornerToMid].sort((a, b) => Number(b.isColored) - Number(a.isColored));
    const sortedDiags = [...drawnDiags].sort((a, b) => Number(b.isColored) - Number(a.isColored));

    for (const diag of sortedDiags) {
      if (!corners[diag.u] || !corners[diag.v]) continue;
      const mid: Pt = {
        x: (corners[diag.u].x + corners[diag.v].x) / 2,
        y: (corners[diag.u].y + corners[diag.v].y) / 2,
      };
      const alt = sortedMids.find(
        (m) => m.corner !== diag.u && m.corner !== diag.v && dist(m.midPt, mid) <= cornerSnapDist,
      );
      if (alt) {
        queries.push({
          id: `q-${Date.now()}-ptl`,
          mode: 'point_to_line',
          p1Label: alt.corner,
          lineStartLabel: diag.u,
          lineEndLabel: diag.v,
        });
        break;
      }
    }

    // 3d. Second priority: drawn face/space diagonal (point-to-point)
    if (queries.length === 0 && sortedDiags.length > 0) {
      const top = sortedDiags[0];
      queries.push({
        id: `q-${Date.now()}-diag`,
        mode: 'point_to_point',
        p1Label: top.u,
        p2Label: top.v,
      });
    }

    // 3e. Third priority: standalone corner-to-midpoint segment (only if no drawn diagonal existed)
    if (queries.length === 0 && sortedMids.length > 0) {
      for (const m of sortedMids) {
        tryClassifySegment(corners[m.corner], m.midPt, false);
        if (queries.length >= 1) break;
      }
    }
  }

  // Only fallback to A->G for interactive 3D viz_solid objects.
  // For plain unmarked 2D cubes without any marked/diagonal line, return null!
  if (queries.length === 0) {
    const hasVizSolid = selectedIds.some((id) => scene.objects[id]?.object_type === 'viz_solid');
    if (!hasVizSolid) return null;
    queries.push({
      id: `q-${Date.now()}-default`,
      mode: 'point_to_point',
      p1Label: 'A',
      p2Label: 'G',
    });
  }

  return {
    queries: queries.slice(0, 1),
    spawnX,
    spawnY,
    cardW,
    cardH,
    contentScale,
    edgeLength: 6,
    linkedObjectId: primaryId,
  };
}
