/**
 * transform2dEngine.ts — V13 Exact 2D Geometric Transformation Engine
 *
 * Implements exact textbook 2D transformations & compositions on Cartesian Plane:
 * 1. Translasi T(a, b): (x + a, y + b)
 * 2. Refleksi (7 Sumbu Lengkap): x, y, origin O(0,0), y=x, y=-x, x=k, y=h
 * 3. Rotasi Tunggal R[O, α] / R[P(p,q), α] & Komposisi Rotasi R[P, β] ∘ R[P, α] = R[P, α + β]
 *    (with exact radical trig values for 0°, ±30°, ±45°, ±60°, ±90°, ±120°, ±135°, ±150°, ±180°, ±270°)
 * 4. Dilatasi D[P(p,q), k]: (p + k(x-p), q + k(y-q))
 */

export type Pt2 = [number, number];

export type TransformOp2D =
  | { kind: "translate"; dx: number; dy: number }
  | { kind: "reflect"; axis: "x" | "y" | "origin" | "y=x" | "y=-x" | "x=k" | "y=h"; k?: number }
  | { kind: "rotate"; center: Pt2; angleDeg: number }
  | { kind: "dilate"; center: Pt2; scale: number };

export interface TransformEntityInput {
  id: string;
  type: "point" | "segment" | "polygon" | "vector";
  label: string;
  coords: Pt2[];
  color: string;
}

export interface TransformPointStage {
  label: string;
  point: Pt2;
  displayPoint: Pt2; // interpolated at animationT
}

export interface TransformEntityTrace {
  entityId: string;
  baseLabel: string;
  type: TransformEntityInput["type"];
  color: string;
  /** stages[0] = original, stages[1] = A', stages[2] = A'', ... */
  stages: Array<{
    stageLabel: string;
    coords: Pt2[];
    displayCoords: Pt2[];
  }>;
}

export interface TransformDerivationSummary {
  title: string;
  ruleLatex: string;
  matrixLatex?: string;
  stepsLatex: string[];
  /** Optional combined rotation angle if transforms are consecutive concentric rotations */
  composedRotationDeg?: number;
}

export interface TransformChainResult {
  traces: TransformEntityTrace[];
  tableRows: Array<{
    pointLabel: string;
    original: Pt2;
    images: Array<{ label: string; coord: Pt2 }>;
  }>;
  derivation: TransformDerivationSummary;
}

function cleanZero(n: number): number {
  const r = Math.round(n * 1e6) / 1e6;
  return Object.is(r, -0) || Math.abs(r) < 1e-9 ? 0 : r;
}

export function fmtCoordNum(n: number): string {
  const c = cleanZero(n);
  const rounded = Math.round(c);
  if (Math.abs(c - rounded) < 1e-5) return String(rounded);
  return Number(c.toFixed(2)).toString();
}

export function fmtPt(pt: Pt2): string {
  return `(${fmtCoordNum(pt[0])}, ${fmtCoordNum(pt[1])})`;
}

/** Exact trig strings for special angles in Indonesian textbook notation */
const SPECIAL_TRIG_LATEX: Record<number, { cos: string; sin: string }> = {
  0: { cos: "1", sin: "0" },
  30: { cos: "\\frac{\\sqrt{3}}{2}", sin: "\\frac{1}{2}" },
  45: { cos: "\\frac{\\sqrt{2}}{2}", sin: "\\frac{\\sqrt{2}}{2}" },
  60: { cos: "\\frac{1}{2}", sin: "\\frac{\\sqrt{3}}{2}" },
  90: { cos: "0", sin: "1" },
  120: { cos: "-\\frac{1}{2}", sin: "\\frac{\\sqrt{3}}{2}" },
  135: { cos: "-\\frac{\\sqrt{2}}{2}", sin: "\\frac{\\sqrt{2}}{2}" },
  150: { cos: "-\\frac{\\sqrt{3}}{2}", sin: "\\frac{1}{2}" },
  180: { cos: "-1", sin: "0" },
  210: { cos: "-\\frac{\\sqrt{3}}{2}", sin: "-\\frac{1}{2}" },
  225: { cos: "-\\frac{\\sqrt{2}}{2}", sin: "-\\frac{\\sqrt{2}}{2}" },
  240: { cos: "-\\frac{1}{2}", sin: "-\\frac{\\sqrt{3}}{2}" },
  270: { cos: "0", sin: "-1" },
  300: { cos: "\\frac{1}{2}", sin: "-\\frac{\\sqrt{3}}{2}" },
  315: { cos: "\\frac{\\sqrt{2}}{2}", sin: "-\\frac{\\sqrt{2}}{2}" },
  330: { cos: "\\frac{\\sqrt{3}}{2}", sin: "-\\frac{1}{2}" },
};

export function getExactTrigLatex(angleDeg: number): { cos: string; sin: string; negSin: string } {
  const norm = ((Math.round(angleDeg) % 360) + 360) % 360;
  const isInt = Math.abs(angleDeg - Math.round(angleDeg)) < 1e-6;
  if (isInt && SPECIAL_TRIG_LATEX[norm]) {
    const { cos, sin } = SPECIAL_TRIG_LATEX[norm];
    const negSin = sin === "0" ? "0" : sin.startsWith("-") ? sin.slice(1) : `-${sin}`;
    return { cos, sin, negSin };
  }
  const rad = (angleDeg * Math.PI) / 180;
  const c = fmtCoordNum(Math.cos(rad));
  const s = fmtCoordNum(Math.sin(rad));
  const ns = fmtCoordNum(-Math.sin(rad));
  return { cos: c, sin: s, negSin: ns };
}

/** Applies a single exact 2D transformation to point [x, y] */
export function applyTransformPoint(pt: Pt2, op: TransformOp2D, t = 1): Pt2 {
  const [x, y] = pt;
  const clampT = Math.max(0, Math.min(1, t));

  switch (op.kind) {
    case "translate": {
      return [cleanZero(x + op.dx * clampT), cleanZero(y + op.dy * clampT)];
    }
    case "reflect": {
      let tx = x;
      let ty = y;
      const k = op.k ?? 0;
      switch (op.axis) {
        case "x":
          tx = x;
          ty = -y;
          break;
        case "y":
          tx = -x;
          ty = y;
          break;
        case "origin":
          tx = -x;
          ty = -y;
          break;
        case "y=x":
          tx = y;
          ty = x;
          break;
        case "y=-x":
          tx = -y;
          ty = -x;
          break;
        case "x=k":
          tx = 2 * k - x;
          ty = y;
          break;
        case "y=h":
          tx = x;
          ty = 2 * k - y;
          break;
      }
      return [
        cleanZero(x + (tx - x) * clampT),
        cleanZero(y + (ty - y) * clampT),
      ];
    }
    case "rotate": {
      const [px, py] = op.center;
      const rad = ((op.angleDeg * clampT) * Math.PI) / 180;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);
      const dx = x - px;
      const dy = y - py;
      return [
        cleanZero(px + dx * cosA - dy * sinA),
        cleanZero(py + dx * sinA + dy * cosA),
      ];
    }
    case "dilate": {
      const [px, py] = op.center;
      const effScale = 1 + (op.scale - 1) * clampT;
      return [
        cleanZero(px + effScale * (x - px)),
        cleanZero(py + effScale * (y - py)),
      ];
    }
  }
}

function primeSuffix(stageIdx: number): string {
  if (stageIdx === 0) return "";
  return "'".repeat(stageIdx);
}

/** Builds clean Indonesian textbook KaTeX derivation for single or composed transforms */
export function buildTransformDerivation(
  transforms: TransformOp2D[],
  sampleLabel = "A",
  samplePt: Pt2 = [-3, 4],
): TransformDerivationSummary {
  if (transforms.length === 0) {
    return {
      title: "Koordinat Kartesius",
      ruleLatex: `${sampleLabel}(x, y) = ${sampleLabel}${fmtPt(samplePt)}`,
      stepsLatex: [`\\text{Pilih transformasi (Translasi, Refleksi, Rotasi, atau Dilatasi) untuk melihat bayangan.}`],
    };
  }

  // Detect concentric composition of rotations: R[P, β] ∘ R[P, α] = R[P, α + β]
  if (
    transforms.length >= 2 &&
    transforms.every((tr) => tr.kind === "rotate") &&
    transforms.every(
      (tr) =>
        tr.kind === "rotate" &&
        transforms[0].kind === "rotate" &&
        Math.abs(tr.center[0] - transforms[0].center[0]) < 1e-6 &&
        Math.abs(tr.center[1] - transforms[0].center[1]) < 1e-6,
    )
  ) {
    const first = transforms[0] as Extract<TransformOp2D, { kind: "rotate" }>;
    const [p, q] = first.center;
    const angles = transforms.map((tr) => (tr as Extract<TransformOp2D, { kind: "rotate" }>).angleDeg);
    const totalDeg = angles.reduce((a, b) => a + b, 0);
    const trig = getExactTrigLatex(totalDeg);
    const finalPt = applyTransformPoint(samplePt, { kind: "rotate", center: [p, q], angleDeg: totalDeg }, 1);
    const isOrigin = Math.abs(p) < 1e-6 && Math.abs(q) < 1e-6;
    const angleSumStr = angles.map((a) => `${a}^\\circ`).join(" + ");

    const matrixLatex = isOrigin
      ? `\\begin{pmatrix} x'' \\\\ y'' \\end{pmatrix} = \\begin{pmatrix} \\cos(${angleSumStr}) & -\\sin(${angleSumStr}) \\\\ \\sin(${angleSumStr}) & \\cos(${angleSumStr}) \\end{pmatrix} \\begin{pmatrix} x \\\\ y \\end{pmatrix}`
      : `\\begin{pmatrix} x'' - ${fmtCoordNum(p)} \\\\ y'' - ${fmtCoordNum(q)} \\end{pmatrix} = \\begin{pmatrix} \\cos(${angleSumStr}) & -\\sin(${angleSumStr}) \\\\ \\sin(${angleSumStr}) & \\cos(${angleSumStr}) \\end{pmatrix} \\begin{pmatrix} x - ${fmtCoordNum(p)} \\\\ y - ${fmtCoordNum(q)} \\end{pmatrix}`;

    return {
      title: `Komposisi Rotasi (${angles.map((a) => `${a}°`).join(" → ")} = ${totalDeg}°)`,
      ruleLatex: `R[P(${fmtCoordNum(p)},${fmtCoordNum(q)}), ${totalDeg}^\\circ]`,
      matrixLatex,
      composedRotationDeg: totalDeg,
      stepsLatex: [
        `\\alpha + \\beta = ${angleSumStr} = ${totalDeg}^\\circ`,
        `\\begin{pmatrix} x'' ${isOrigin ? "" : `- ${fmtCoordNum(p)}`} \\\\ y'' ${isOrigin ? "" : `- ${fmtCoordNum(q)}`} \\end{pmatrix} = \\begin{pmatrix} ${trig.cos} & ${trig.negSin} \\\\ ${trig.sin} & ${trig.cos} \\end{pmatrix} \\begin{pmatrix} ${fmtCoordNum(samplePt[0] - p)} \\\\ ${fmtCoordNum(samplePt[1] - q)} \\end{pmatrix}`,
        `${sampleLabel}'' = ${fmtPt(finalPt)}`,
      ],
    };
  }

  // Single transformation derivation (or primary op of chain)
  const op = transforms[0];
  const img = applyTransformPoint(samplePt, op, 1);
  const [x, y] = samplePt;

  if (op.kind === "translate") {
    return {
      title: `Translasi T(${fmtCoordNum(op.dx)}, ${fmtCoordNum(op.dy)})`,
      ruleLatex: `${sampleLabel}(x, y) \\xrightarrow{T(${fmtCoordNum(op.dx)}, ${fmtCoordNum(op.dy)})} ${sampleLabel}'(x + ${fmtCoordNum(op.dx)},\\; y + ${fmtCoordNum(op.dy)})`,
      matrixLatex: `\\begin{pmatrix} x' \\\\ y' \\end{pmatrix} = \\begin{pmatrix} x \\\\ y \\end{pmatrix} + \\begin{pmatrix} ${fmtCoordNum(op.dx)} \\\\ ${fmtCoordNum(op.dy)} \\end{pmatrix}`,
      stepsLatex: [
        `x' = ${fmtCoordNum(x)} + (${fmtCoordNum(op.dx)}) = ${fmtCoordNum(img[0])}`,
        `y' = ${fmtCoordNum(y)} + (${fmtCoordNum(op.dy)}) = ${fmtCoordNum(img[1])}`,
        `${sampleLabel}' = ${fmtPt(img)}`,
      ],
    };
  }

  if (op.kind === "reflect") {
    const k = op.k ?? 0;
    const axisMap: Record<typeof op.axis, { name: string; sym: string; rule: string; mat?: string }> = {
      x: {
        name: "Refleksi terhadap Sumbu X",
        sym: "M_x",
        rule: "(x, -y)",
        mat: "\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}",
      },
      y: {
        name: "Refleksi terhadap Sumbu Y",
        sym: "M_y",
        rule: "(-x, y)",
        mat: "\\begin{pmatrix} -1 & 0 \\\\ 0 & 1 \\end{pmatrix}",
      },
      origin: {
        name: "Refleksi terhadap Titik Asal O(0,0)",
        sym: "M_O",
        rule: "(-x, -y)",
        mat: "\\begin{pmatrix} -1 & 0 \\\\ 0 & -1 \\end{pmatrix}",
      },
      "y=x": {
        name: "Refleksi terhadap Garis y = x",
        sym: "M_{y=x}",
        rule: "(y, x)",
        mat: "\\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}",
      },
      "y=-x": {
        name: "Refleksi terhadap Garis y = -x",
        sym: "M_{y=-x}",
        rule: "(-y, -x)",
        mat: "\\begin{pmatrix} 0 & -1 \\\\ -1 & 0 \\end{pmatrix}",
      },
      "x=k": {
        name: `Refleksi terhadap Garis x = ${fmtCoordNum(k)}`,
        sym: `M_{x=${fmtCoordNum(k)}}`,
        rule: `(2(${fmtCoordNum(k)}) - x,\\; y)`,
      },
      "y=h": {
        name: `Refleksi terhadap Garis y = ${fmtCoordNum(k)}`,
        sym: `M_{y=${fmtCoordNum(k)}}`,
        rule: `(x,\\; 2(${fmtCoordNum(k)}) - y)`,
      },
    };
    const info = axisMap[op.axis];
    return {
      title: info.name,
      ruleLatex: `${sampleLabel}(x, y) \\xrightarrow{${info.sym}} ${sampleLabel}'${info.rule}`,
      matrixLatex: info.mat
        ? `\\begin{pmatrix} x' \\\\ y' \\end{pmatrix} = ${info.mat}\\begin{pmatrix} x \\\\ y \\end{pmatrix}`
        : undefined,
      stepsLatex: [
        `${sampleLabel}${fmtPt(samplePt)} \\xrightarrow{${info.sym}} ${sampleLabel}'${fmtPt(img)}`,
      ],
    };
  }

  if (op.kind === "rotate") {
    const [p, q] = op.center;
    const isOrigin = Math.abs(p) < 1e-6 && Math.abs(q) < 1e-6;
    const trig = getExactTrigLatex(op.angleDeg);
    const centerStr = isOrigin ? "O(0,0)" : `P(${fmtCoordNum(p)},${fmtCoordNum(q)})`;
    return {
      title: `Rotasi ${op.angleDeg}° Pusat ${centerStr}`,
      ruleLatex: `${sampleLabel}(x, y) \\xrightarrow{R[${centerStr},\\, ${op.angleDeg}^\\circ]} ${sampleLabel}'(x', y')`,
      matrixLatex: isOrigin
        ? `\\begin{pmatrix} x' \\\\ y' \\end{pmatrix} = \\begin{pmatrix} \\cos ${op.angleDeg}^\\circ & -\\sin ${op.angleDeg}^\\circ \\\\ \\sin ${op.angleDeg}^\\circ & \\cos ${op.angleDeg}^\\circ \\end{pmatrix} \\begin{pmatrix} x \\\\ y \\end{pmatrix}`
        : `\\begin{pmatrix} x' - ${fmtCoordNum(p)} \\\\ y' - ${fmtCoordNum(q)} \\end{pmatrix} = \\begin{pmatrix} \\cos ${op.angleDeg}^\\circ & -\\sin ${op.angleDeg}^\\circ \\\\ \\sin ${op.angleDeg}^\\circ & \\cos ${op.angleDeg}^\\circ \\end{pmatrix} \\begin{pmatrix} x - ${fmtCoordNum(p)} \\\\ y - ${fmtCoordNum(q)} \\end{pmatrix}`,
      stepsLatex: [
        `\\begin{pmatrix} x' ${isOrigin ? "" : `- ${fmtCoordNum(p)}`} \\\\ y' ${isOrigin ? "" : `- ${fmtCoordNum(q)}`} \\end{pmatrix} = \\begin{pmatrix} ${trig.cos} & ${trig.negSin} \\\\ ${trig.sin} & ${trig.cos} \\end{pmatrix} \\begin{pmatrix} ${fmtCoordNum(x - p)} \\\\ ${fmtCoordNum(y - q)} \\end{pmatrix}`,
        `${sampleLabel}' = ${fmtPt(img)}`,
      ],
    };
  }

  // Dilate
  const [p, q] = op.center;
  const isOrigin = Math.abs(p) < 1e-6 && Math.abs(q) < 1e-6;
  const centerStr = isOrigin ? "O(0,0)" : `P(${fmtCoordNum(p)},${fmtCoordNum(q)})`;
  return {
    title: `Dilatasi k = ${fmtCoordNum(op.scale)} Pusat ${centerStr}`,
    ruleLatex: isOrigin
      ? `${sampleLabel}(x, y) \\xrightarrow{D[O,\\, ${fmtCoordNum(op.scale)}]} ${sampleLabel}'(${fmtCoordNum(op.scale)}x,\\; ${fmtCoordNum(op.scale)}y)`
      : `${sampleLabel}(x, y) \\xrightarrow{D[${centerStr},\\, ${fmtCoordNum(op.scale)}]} ${sampleLabel}'(${fmtCoordNum(p)} + ${fmtCoordNum(op.scale)}(x - ${fmtCoordNum(p)}),\\; ${fmtCoordNum(q)} + ${fmtCoordNum(op.scale)}(y - ${fmtCoordNum(q)}))`,
    matrixLatex: isOrigin
      ? `\\begin{pmatrix} x' \\\\ y' \\end{pmatrix} = \\begin{pmatrix} ${fmtCoordNum(op.scale)} & 0 \\\\ 0 & ${fmtCoordNum(op.scale)} \\end{pmatrix}\\begin{pmatrix} x \\\\ y \\end{pmatrix}`
      : undefined,
    stepsLatex: [
      `x' = ${fmtCoordNum(p)} + ${fmtCoordNum(op.scale)}(${fmtCoordNum(x)} - ${fmtCoordNum(p)}) = ${fmtCoordNum(img[0])}`,
      `y' = ${fmtCoordNum(q)} + ${fmtCoordNum(op.scale)}(${fmtCoordNum(y)} - ${fmtCoordNum(q)}) = ${fmtCoordNum(img[1])}`,
      `${sampleLabel}' = ${fmtPt(img)}`,
    ],
  };
}

/** Evaluates an entire entity list through a chain of 1..N transformations */
export function evaluateTransformChain(
  entities: TransformEntityInput[],
  transforms: TransformOp2D[],
  animationT = 1,
): TransformChainResult {
  const traces: TransformEntityTrace[] = [];
  const tableRows: TransformChainResult["tableRows"] = [];

  for (const ent of entities) {
    const stages: TransformEntityTrace["stages"] = [
      {
        stageLabel: ent.label,
        coords: ent.coords,
        displayCoords: ent.coords,
      },
    ];

    let currentFull = ent.coords;
    for (let ti = 0; ti < transforms.length; ti++) {
      const op = transforms[ti];
      const nextFull = currentFull.map((pt) => applyTransformPoint(pt, op, 1));
      const nextDisplay = currentFull.map((pt) => applyTransformPoint(pt, op, animationT));
      stages.push({
        stageLabel: `${ent.label}${primeSuffix(ti + 1)}`,
        coords: nextFull,
        displayCoords: nextDisplay,
      });
      currentFull = nextFull;
    }

    traces.push({
      entityId: ent.id,
      baseLabel: ent.label,
      type: ent.type,
      color: ent.color,
      stages,
    });

    // Populate table rows per vertex
    ent.coords.forEach((origPt, pIdx) => {
      const basePtLabel =
        ent.coords.length === 1
          ? ent.label
          : ent.label.replace(/^Δ/, "")[pIdx] ?? `${ent.label}${pIdx + 1}`;
      tableRows.push({
        pointLabel: basePtLabel,
        original: origPt,
        images: stages.slice(1).map((st, sIdx) => ({
          label: `${basePtLabel}${primeSuffix(sIdx + 1)}`,
          coord: st.coords[pIdx],
        })),
      });
    });
  }

  const firstRow = tableRows[0];
  const derivation = buildTransformDerivation(
    transforms,
    firstRow?.pointLabel ?? "A",
    firstRow?.original ?? [-3, 4],
  );

  return { traces, tableRows, derivation };
}
