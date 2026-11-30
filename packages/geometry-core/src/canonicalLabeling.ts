/**
 * canonicalLabeling.ts — V12 Canonical Auto-Labeling & Abstract Point Taxonomy (2D & 3D)
 *
 * Implements V12 Hukum 1, 2, & 3:
 * - Hukum 1: Single canonical CCW bottom-left-front convention (`ABCD.EFGH`, `T.ABCD`, `ABC.DEF`, etc.)
 *   with exact Right-Handed Y-Up Three.js mapping:
 *     A=(0,0,l), B=(p,0,l), C=(p,0,0), D=(0,0,0), E=(0,t,l), F=(p,t,l), G=(p,t,0), H=(0,t,0)
 * - Hukum 2: Automatic 2-layer labeling with radial outward offset from centroid so labels NEVER overlap edges:
 *     p_label = v_i + delta * (v_i - c) / ||v_i - c||
 *   - Layer 1 (Primary): A, B, C, ... / T / O / O₁, O₂ / N, S (auto-visible by default)
 *   - Layer 2 (Abstract): edge midpoints M_{AB}, ratio points K(m:n), face centers O, space center O_ruang
 * - Hukum 3: Front-Most 3D Raycast Picking (`pickFrontMostVertex3D`) — sorts all candidates within 18px
 *   screen radius by Euclidean distance to camera so front corners (A) ALWAYS win over back corners (C/D)!
 */
import type { Polyhedron, Vec3 } from "./polyhedron.js";
import type { SolidParams } from "./index.js";

export interface Pt2D {
  x: number;
  y: number;
}

export interface CanonicalLabel2D {
  label: string;
  vertex: Pt2D;
  /** Radially offset position away from centroid so text never covers edges */
  labelPos: Pt2D;
  layer: 1 | 2;
  kind: "vertex" | "center" | "midpoint";
}

export interface CanonicalLabel3D {
  id: string;
  label: string;
  /** Math Z-up coordinates (matches polyhedron.ts & geometryDistanceEngine.ts) */
  pos: Vec3;
  /** Right-Handed Y-Up Three.js coordinates (Hukum 1) */
  threePos: Vec3;
  layer: 1 | 2;
  kind: "vertex" | "apex" | "center" | "midpoint" | "ratio" | "pole" | "rim";
}

/**
 * Hukum 1: Converts canonical cube/cuboid math Z-up coordinates (x right, y depth back, z up)
 * to Right-Handed Y-Up Three.js coordinates where front face ABFE sits at z = +depth:
 *   A=(0,0,l), B=(p,0,l), C=(p,0,0), D=(0,0,0), E=(0,t,l), F=(p,t,l), G=(p,t,0), H=(0,t,0)
 */
export function toRightHandedYUp(v: Vec3, depthOffset = 0): Vec3 {
  return [v[0], v[2], depthOffset - v[1]];
}

/**
 * Generates canonical CCW 3D cube/cuboid vertices in Right-Handed Y-Up coordinates (Hukum 1).
 */
export function getCanonicalCuboidVerticesYUp(
  p: number,
  l: number,
  t: number,
): Record<"A" | "B" | "C" | "D" | "E" | "F" | "G" | "H", Vec3> {
  return {
    A: [0, 0, l],
    B: [p, 0, l],
    C: [p, 0, 0],
    D: [0, 0, 0],
    E: [0, t, l],
    F: [p, t, l],
    G: [p, t, 0],
    H: [0, t, 0],
  };
}

/**
 * Radial outward offset in 2D: p_label = v + offset * (v - c) / ||v - c||
 */
export function radialOffset2D(v: Pt2D, centroid: Pt2D, offset = 15): Pt2D {
  const dx = v.x - centroid.x;
  const dy = v.y - centroid.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) {
    return { x: v.x + offset * 0.7, y: v.y - offset * 0.7 };
  }
  return {
    x: v.x + (dx / len) * offset,
    y: v.y + (dy / len) * offset,
  };
}

function centroid2D(pts: Pt2D[]): Pt2D {
  if (pts.length === 0) return { x: 0, y: 0 };
  let sx = 0;
  let sy = 0;
  for (const p of pts) {
    sx += p.x;
    sy += p.y;
  }
  return { x: sx / pts.length, y: sy / pts.length };
}

/**
 * Orders polygon vertices in canonical textbook CCW order starting from bottom-left (largest y, smallest x in screen coords).
 */
function orderPolygonCanonical2D(pts: Pt2D[]): Pt2D[] {
  if (pts.length < 3) return pts;
  const c = centroid2D(pts);
  // Sort CCW in math coordinates (which is decreasing atan2(y - cy, x - cx) in screen y-down coords)
  const sorted = [...pts].sort((a, b) => {
    const angA = Math.atan2(-(a.y - c.y), a.x - c.x);
    const angB = Math.atan2(-(b.y - c.y), b.x - c.x);
    return angA - angB;
  });
  // Rotate so bottom-left vertex (lowest in math = largest y, leftmost = smallest x) is index 0 ('A')
  let startIdx = 0;
  let bestScore = -Infinity;
  for (let i = 0; i < sorted.length; i++) {
    // Prefer larger screen y and smaller screen x
    const score = sorted[i].y - sorted[i].x * 0.65;
    if (score > bestScore) {
      bestScore = score;
      startIdx = i;
    }
  }
  return [...sorted.slice(startIdx), ...sorted.slice(0, startIdx)];
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function polygonLetter(idx: number, total: number): string {
  if (total <= 26) return LETTERS[idx];
  return `A${idx + 1}`;
}

/**
 * Generates automatic canonical 2D vertex & center labels (Layer 1 + optional Layer 2)
 * for any 2D whiteboard shape with outward radial offset so labels NEVER overlap edges.
 */
export function generateCanonical2DLabels(
  shapeType: string,
  props: Record<string, unknown>,
  offsetPx = 15,
): CanonicalLabel2D[] {
  const out: CanonicalLabel2D[] = [];

  // Special case: Circle -> center O + rim A
  if (shapeType === "circle") {
    const cx = Number(props.x ?? props.cx ?? 0);
    const cy = Number(props.y ?? props.cy ?? 0);
    const r = Number(props.r ?? props.radius ?? 40);
    out.push({
      label: "O",
      vertex: { x: cx, y: cy },
      labelPos: { x: cx - 10, y: cy - 10 },
      layer: 1,
      kind: "center",
    });
    const rimA = { x: cx + r, y: cy };
    out.push({
      label: "A",
      vertex: rimA,
      labelPos: radialOffset2D(rimA, { x: cx, y: cy }, offsetPx),
      layer: 1,
      kind: "vertex",
    });
    return out;
  }

  // Special case: Ellipse -> center O + vertices A₁, A₂, B₁, B₂
  if (shapeType === "ellipse") {
    const cx = Number(props.cx ?? props.x ?? 0);
    const cy = Number(props.cy ?? props.y ?? 0);
    const rx = Number(props.rx ?? (props.w ? Number(props.w) / 2 : 50));
    const ry = Number(props.ry ?? (props.h ? Number(props.h) / 2 : 30));
    const c = { x: cx, y: cy };
    out.push({
      label: "O",
      vertex: c,
      labelPos: { x: cx - 10, y: cy - 10 },
      layer: 1,
      kind: "center",
    });
    const pts: Array<[string, Pt2D]> = [
      ["A₁", { x: cx - rx, y: cy }],
      ["A₂", { x: cx + rx, y: cy }],
      ["B₁", { x: cx, y: cy - ry }],
      ["B₂", { x: cx, y: cy + ry }],
    ];
    for (const [lbl, v] of pts) {
      out.push({ label: lbl, vertex: v, labelPos: radialOffset2D(v, c, offsetPx), layer: 1, kind: "vertex" });
    }
    return out;
  }

  // Extract polygon vertices based on shapeType
  let rawVerts: Pt2D[] = [];

  if (Array.isArray(props.customPoints) && props.customPoints.length >= 6) {
    const flat = props.customPoints as number[];
    for (let i = 0; i < flat.length - 1; i += 2) {
      rawVerts.push({ x: flat[i], y: flat[i + 1] });
    }
  } else if (shapeType === "rect") {
    const x = Number(props.x ?? 0);
    const y = Number(props.y ?? 0);
    const w = Number(props.w ?? props.width ?? 100);
    const h = Number(props.h ?? props.height ?? 60);
    // Exact canonical CCW starting from bottom-left: A(BL), B(BR), C(TR), D(TL)
    rawVerts = [
      { x, y: y + h },
      { x: x + w, y: y + h },
      { x: x + w, y },
      { x, y },
    ];
  } else if (shapeType === "triangle") {
    rawVerts = orderPolygonCanonical2D([
      { x: Number(props.x1 ?? 0), y: Number(props.y1 ?? 0) },
      { x: Number(props.x2 ?? 50), y: Number(props.y2 ?? 80) },
      { x: Number(props.x3 ?? 100), y: Number(props.y3 ?? 0) },
    ]);
  } else if (shapeType === "rhombus") {
    const cx = Number(props.cx ?? props.x ?? 0);
    const cy = Number(props.cy ?? props.y ?? 0);
    const rx = Number(props.rx ?? (props.w ? Number(props.w) / 2 : 40));
    const ry = Number(props.ry ?? (props.h ? Number(props.h) / 2 : 50));
    rawVerts = [
      { x: cx - rx, y: cy }, // A (left)
      { x: cx, y: cy + ry }, // B (bottom)
      { x: cx + rx, y: cy }, // C (right)
      { x: cx, y: cy - ry }, // D (top)
    ];
  } else if (shapeType === "trapezoid") {
    const cx = Number(props.cx ?? props.x ?? 0);
    const cy = Number(props.cy ?? props.y ?? 0);
    const bottomW = Number(props.bottomW ?? props.w ?? 120);
    const topW = Number(props.topW ?? bottomW * 0.6);
    const h = Number(props.h ?? 80);
    // A (BL), B (BR), C (TR), D (TL) so AB ∥ DC
    rawVerts = [
      { x: cx - bottomW / 2, y: cy + h / 2 },
      { x: cx + bottomW / 2, y: cy + h / 2 },
      { x: cx + topW / 2, y: cy - h / 2 },
      { x: cx - topW / 2, y: cy - h / 2 },
    ];
  } else if (shapeType === "parallelogram") {
    const cx = Number(props.cx ?? props.x ?? 0);
    const cy = Number(props.cy ?? props.y ?? 0);
    const w = Number(props.w ?? 120);
    const h = Number(props.h ?? 70);
    const skew = Number(props.skew ?? 24);
    rawVerts = [
      { x: cx - w / 2, y: cy + h / 2 },
      { x: cx + w / 2 - skew, y: cy + h / 2 },
      { x: cx + w / 2, y: cy - h / 2 },
      { x: cx - w / 2 + skew, y: cy - h / 2 },
    ];
  } else if (shapeType === "kite") {
    const cx = Number(props.cx ?? props.x ?? 0);
    const cy = Number(props.cy ?? props.y ?? 0);
    const w = Number(props.w ?? 90);
    const h = Number(props.h ?? 120);
    rawVerts = [
      { x: cx - w / 2, y: cy - h * 0.12 },
      { x: cx, y: cy + h / 2 },
      { x: cx + w / 2, y: cy - h * 0.12 },
      { x: cx, y: cy - h / 2 },
    ];
  } else if (shapeType === "pentagon" || shapeType === "hexagon" || shapeType === "polygon") {
    const cx = Number(props.cx ?? props.x ?? 0);
    const cy = Number(props.cy ?? props.y ?? 0);
    const r = Number(props.r ?? 40);
    const sides = shapeType === "pentagon" ? 5 : shapeType === "hexagon" ? 6 : Number(props.sides ?? 5);
    const pts: Pt2D[] = [];
    for (let i = 0; i < sides; i++) {
      const angle = (i * 2 * Math.PI) / sides - Math.PI / 2;
      pts.push({ x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) });
    }
    rawVerts = orderPolygonCanonical2D(pts);
  }

  if (rawVerts.length === 0) return out;

  const c = centroid2D(rawVerts);
  rawVerts.forEach((v, idx) => {
    out.push({
      label: polygonLetter(idx, rawVerts.length),
      vertex: v,
      labelPos: radialOffset2D(v, c, offsetPx),
      layer: 1,
      kind: "vertex",
    });
  });

  // Layer 2 center point O for symmetric shapes
  if (["rect", "rhombus", "parallelogram", "pentagon", "hexagon", "polygon"].includes(shapeType)) {
    out.push({
      label: "O",
      vertex: c,
      labelPos: { x: c.x + 8, y: c.y - 8 },
      layer: 2,
      kind: "center",
    });
  }

  return out;
}

/**
 * Generates canonical Layer 1 (primary) & Layer 2 (abstract midpoints & centers)
 * 3D labels for ANY 3D solid (polyhedron OR curved solid: cylinder, cone, sphere, torus).
 */
export function generateCanonical3DLabels(
  params: SolidParams,
  polyhedron?: Polyhedron | null,
): CanonicalLabel3D[] {
  const out: CanonicalLabel3D[] = [];

  if (polyhedron) {
    // Compute depth offset for Y-up representation (so front face sits at +depth)
    const maxY = Math.max(...polyhedron.vertices.map((v) => v[1]), 0);

    // Layer 1: Primary vertices (A..H, T.ABCD, ABC.DEF, etc.)
    polyhedron.vertices.forEach((v, idx) => {
      const lbl = polyhedron.labels[idx] ?? `V${idx + 1}`;
      out.push({
        id: lbl,
        label: lbl,
        pos: v,
        threePos: toRightHandedYUp(v, maxY),
        layer: 1,
        kind: lbl === "T" ? "apex" : "vertex",
      });
    });

    // Layer 2: Edge midpoints M_{UV}
    for (const [u, v] of polyhedron.edges) {
      const p1 = polyhedron.vertices[u];
      const p2 = polyhedron.vertices[v];
      const l1 = polyhedron.labels[u] ?? `V${u}`;
      const l2 = polyhedron.labels[v] ?? `V${v}`;
      const mid: Vec3 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, (p1[2] + p2[2]) / 2];
      out.push({
        id: `M_${l1}${l2}`,
        label: `M_${l1}${l2}`,
        pos: mid,
        threePos: toRightHandedYUp(mid, maxY),
        layer: 2,
        kind: "midpoint",
      });
    }

    // Layer 2: Base center O (for pyramid/cube/cuboid) & space center O_ruang
    if (polyhedron.kind === "pyramid") {
      const baseVerts = polyhedron.vertices.slice(1);
      const n = Math.max(1, baseVerts.length);
      const oPos: Vec3 = [
        baseVerts.reduce((s, v) => s + v[0], 0) / n,
        baseVerts.reduce((s, v) => s + v[1], 0) / n,
        baseVerts.reduce((s, v) => s + v[2], 0) / n,
      ];
      out.push({
        id: "O",
        label: "O",
        pos: oPos,
        threePos: toRightHandedYUp(oPos, maxY),
        layer: 1,
        kind: "center",
      });
    } else if (polyhedron.kind === "cube" || polyhedron.kind === "cuboid") {
      const n = Math.max(1, polyhedron.vertices.length);
      const centerPos: Vec3 = [
        polyhedron.vertices.reduce((s, v) => s + v[0], 0) / n,
        polyhedron.vertices.reduce((s, v) => s + v[1], 0) / n,
        polyhedron.vertices.reduce((s, v) => s + v[2], 0) / n,
      ];
      out.push({
        id: "O_ruang",
        label: "O",
        pos: centerPos,
        threePos: toRightHandedYUp(centerPos, maxY),
        layer: 2,
        kind: "center",
      });
    }

    return out;
  }

  // Curved solids: Cylinder, Cone, Sphere, Torus
  if (params.type === "cylinder") {
    const r = params.r;
    const h = params.h;
    const items: Array<[string, Vec3, CanonicalLabel3D["kind"]]> = [
      ["O₁", [0, 0, -h / 2], "center"],
      ["O₂", [0, 0, h / 2], "center"],
      ["A", [r, 0, -h / 2], "rim"],
      ["B", [r, 0, h / 2], "rim"],
    ];
    for (const [lbl, pos, kind] of items) {
      out.push({ id: lbl, label: lbl, pos, threePos: [pos[0], pos[2], -pos[1]], layer: 1, kind });
    }
    return out;
  }

  if (params.type === "cone") {
    const r = params.r;
    const h = params.h;
    const items: Array<[string, Vec3, CanonicalLabel3D["kind"]]> = [
      ["T", [0, 0, h / 2], "apex"],
      ["O", [0, 0, -h / 2], "center"],
      ["A", [r, 0, -h / 2], "rim"],
    ];
    for (const [lbl, pos, kind] of items) {
      out.push({ id: lbl, label: lbl, pos, threePos: [pos[0], pos[2], -pos[1]], layer: 1, kind });
    }
    return out;
  }

  if (params.type === "sphere") {
    const r = params.r;
    const items: Array<[string, Vec3, CanonicalLabel3D["kind"]]> = [
      ["O", [0, 0, 0], "center"],
      ["N", [0, 0, r], "pole"],
      ["S", [0, 0, -r], "pole"],
      ["A", [r, 0, 0], "rim"],
    ];
    for (const [lbl, pos, kind] of items) {
      out.push({ id: lbl, label: lbl, pos, threePos: [pos[0], pos[2], -pos[1]], layer: 1, kind });
    }
    return out;
  }

  if (params.type === "torus") {
    const R = params.R;
    const items: Array<[string, Vec3, CanonicalLabel3D["kind"]]> = [
      ["O", [0, 0, 0], "center"],
      ["A", [R, 0, 0], "rim"],
    ];
    for (const [lbl, pos, kind] of items) {
      out.push({ id: lbl, label: lbl, pos, threePos: [pos[0], pos[2], -pos[1]], layer: 1, kind });
    }
  }

  return out;
}

/**
 * Generates an arbitrary ratio point K on segment UV with ratio m : n:
 *   K = (n * U + m * V) / (m + n)
 */
export function createRatioPoint3D(u: Vec3, v: Vec3, m: number, n: number): Vec3 {
  const denom = Math.max(1e-9, m + n);
  const lambda = m / denom;
  return [
    u[0] + lambda * (v[0] - u[0]),
    u[1] + lambda * (v[1] - u[1]),
    u[2] + lambda * (v[2] - u[2]),
  ];
}

// ─── Hukum 3: Front-Most 3D Raycast Picking ──────────────────────────────────

export interface ProjectedVertexCandidate {
  id: string;
  label: string;
  screenX: number;
  screenY: number;
  /** Euclidean distance from camera.position to worldVertex (smaller = closer to viewer!) */
  cameraDistance: number;
}

/**
 * Hukum 3 — Front-Most 3D Vertex Picking:
 * Filters all candidates within `maxRadiusPx` (default 18px) of the click screen position,
 * then sorts by Euclidean distance to camera (`cameraDistance` ascending) with screen distance
 * as secondary tie-breaker. Guarantees clicking front-left-bottom corner ALWAYS selects `A`,
 * NEVER `C` or `D` behind it!
 */
export function pickFrontMostVertex3D(
  clickX: number,
  clickY: number,
  candidates: ProjectedVertexCandidate[],
  maxRadiusPx = 18,
): ProjectedVertexCandidate | null {
  const within = candidates
    .map((c) => ({
      cand: c,
      screenDist: Math.hypot(c.screenX - clickX, c.screenY - clickY),
    }))
    .filter((entry) => entry.screenDist <= maxRadiusPx);

  if (within.length === 0) return null;

  within.sort((a, b) => {
    const camDiff = a.cand.cameraDistance - b.cand.cameraDistance;
    if (Math.abs(camDiff) > 1e-4) return camDiff;
    return a.screenDist - b.screenDist;
  });

  return within[0].cand;
}
