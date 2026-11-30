/**
 * v13CoreMath.test.ts — Verification suite for V13 Core Math Engines:
 * 1. transform2dEngine: Translasi, 7 Refleksi, Rotasi O(0,0) & P(p,q), Komposisi Rotasi, Dilatasi
 * 2. angleClockEngine: 7 Klasifikasi Sudut, Jam (02:00=60°, 03:25=47.5°), Transversal & Persamaan Sudut, Simetri
 * 3. pemdasAlgebraEngine: PEMDAS step-by-step, Pecahan/Desimal/Persen/Pembulatan, Suku Sejenis/Substitusi, PLSV, Pola Bilangan
 */
import { describe, it, expect } from "vitest";
import {
  applyTransformPoint,
  evaluateTransformChain,
  classifyAngleDeg,
  solveClockAngle,
  computeTransversalAngles,
  solveLinearAngleEquation,
  SYMMETRY_SHAPES_CATALOG,
  solvePemdasSteps,
  analyzeFraction,
  analyzeRounding,
  analyzeAlgebraExpression,
  solveLinearBalance,
  generateNumberPattern,
} from "./index.js";

describe("V13 Sprint 1 — Exact 2D Geometric Transformation Engine", () => {
  it("reflects A(-3, 4) across Y-axis -> A'(3, 4) and verifies all 7 reflection axes", () => {
    expect(applyTransformPoint([-3, 4], { kind: "reflect", axis: "y" })).toEqual([3, 4]);
    expect(applyTransformPoint([-3, 4], { kind: "reflect", axis: "x" })).toEqual([-3, -4]);
    expect(applyTransformPoint([-3, 4], { kind: "reflect", axis: "origin" })).toEqual([3, -4]);
    expect(applyTransformPoint([-3, 4], { kind: "reflect", axis: "y=x" })).toEqual([4, -3]);
    expect(applyTransformPoint([-3, 4], { kind: "reflect", axis: "y=-x" })).toEqual([-4, 3]);
    expect(applyTransformPoint([-3, 4], { kind: "reflect", axis: "x=k", k: 2 })).toEqual([7, 4]);
    expect(applyTransformPoint([-3, 4], { kind: "reflect", axis: "y=h", k: 1 })).toEqual([-3, -2]);
  });

  it("rotates A(3, 4) by 90° about O(0, 0) -> A'(-4, 3) and composes R[P(1,2), 90°] ∘ R[P(1,2), 90°]", () => {
    expect(applyTransformPoint([3, 4], { kind: "rotate", center: [0, 0], angleDeg: 90 })).toEqual([-4, 3]);

    const chain = evaluateTransformChain(
      [{ id: "p1", type: "point", label: "A", coords: [[4, 2]], color: "#2563EB" }],
      [
        { kind: "rotate", center: [1, 2], angleDeg: 90 },
        { kind: "rotate", center: [1, 2], angleDeg: 90 },
      ],
    );
    expect(chain.tableRows[0].images[0].coord).toEqual([1, 5]);   // A' after +90° about (1,2)
    expect(chain.tableRows[0].images[1].coord).toEqual([-2, 2]);  // A'' after +180° about (1,2)
    expect(chain.derivation.composedRotationDeg).toBe(180);
    expect(chain.derivation.matrixLatex).toContain("\\cos(90^\\circ + 90^\\circ)");
  });

  it("translates T(4, -2) and dilates D[P(1,1), 2] accurately", () => {
    expect(applyTransformPoint([-3, 4], { kind: "translate", dx: 4, dy: -2 })).toEqual([1, 2]);
    expect(applyTransformPoint([3, 4], { kind: "dilate", center: [1, 1], scale: 2 })).toEqual([5, 7]);
  });
});

describe("V13 Sprint 2 — Angle, Clock, Transversal & Symmetry Engines", () => {
  it("classifies all 7 angle types and solves analog clock angles (02:00 = 60°, 03:25 = 47.5°)", () => {
    expect(classifyAngleDeg(0).id).toBe("nol");
    expect(classifyAngleDeg(45).id).toBe("lancip");
    expect(classifyAngleDeg(90).id).toBe("siku");
    expect(classifyAngleDeg(120).id).toBe("tumpul");
    expect(classifyAngleDeg(180).id).toBe("lurus");
    expect(classifyAngleDeg(240).id).toBe("refleks");
    expect(classifyAngleDeg(360).id).toBe("penuh");

    const c1 = solveClockAngle(2, 0);
    expect(c1.smallerAngleDeg).toBeCloseTo(60, 5);
    const c2 = solveClockAngle(3, 25);
    expect(c2.smallerAngleDeg).toBeCloseTo(47.5, 5);
  });

  it("computes transversal 8 angles and solves (5x + 20) + (8x + 30) = 180 -> x = 10°", () => {
    const angs = computeTransversalAngles(60);
    expect(angs.A2).toBe(60);
    expect(angs.A1).toBe(120);
    expect(angs.B2).toBe(60); // sehadap
    expect(angs.A4 + angs.B1).toBe(180); // dalam sepihak

    const eq = solveLinearAngleEquation(5, 20, 8, 30, "supplementary");
    expect(eq).not.toBeNull();
    expect(eq!.x).toBeCloseTo(10, 5);
    expect(eq!.angle1Deg).toBeCloseTo(70, 5);
    expect(eq!.angle2Deg).toBeCloseTo(110, 5);
  });

  it("verifies fold & rotational symmetry catalog (Persegi 4/4, Jajar Genjang 0/2, Segitiga Sama Sisi 3/3)", () => {
    const persegi = SYMMETRY_SHAPES_CATALOG.find((s) => s.id === "persegi")!;
    const jajar = SYMMETRY_SHAPES_CATALOG.find((s) => s.id === "jajar_genjang")!;
    const samaSisi = SYMMETRY_SHAPES_CATALOG.find((s) => s.id === "segitiga_sama_sisi")!;
    expect(persegi.foldSymmetry).toBe(4);
    expect(persegi.rotationalSymmetry).toBe(4);
    expect(jajar.foldSymmetry).toBe(0);
    expect(jajar.rotationalSymmetry).toBe(2);
    expect(samaSisi.foldSymmetry).toBe(3);
    expect(samaSisi.rotationalSymmetry).toBe(3);
  });
});

describe("V13 Sprint 3 — PEMDAS, Fraction/Rounding, Algebra Simplifier, PLSV & Patterns", () => {
  it("evaluates PEMDAS step-by-step: 12 + 3 × (8 - 2^2) ÷ 2 = 18", () => {
    const res = solvePemdasSteps("12 + 3 × (8 - 2^2) ÷ 2");
    expect(res.error).toBeUndefined();
    expect(res.finalValue).toBeCloseTo(18, 5);
    expect(res.steps.length).toBeGreaterThanOrEqual(4);
  });

  it("analyzes fractions (3/4 = 0.75 = 75%) and rounding (67 to nearest 10 -> 70)", () => {
    const f = analyzeFraction(6, 8);
    expect(f.simplifiedNum).toBe(3);
    expect(f.simplifiedDen).toBe(4);
    expect(f.decimal).toBeCloseTo(0.75, 5);
    expect(f.percent).toBeCloseTo(75, 5);

    const r = analyzeRounding(67, 10);
    expect(r.lowerBound).toBe(60);
    expect(r.upperBound).toBe(70);
    expect(r.midpoint).toBe(65);
    expect(r.rounded).toBe(70);
    expect(r.direction).toBe("up");
  });

  it("simplifies algebra like terms (3x + 2y + 5x - y -> 8x + y), solves PLSV (2x + 3 = 11 -> x = 4) & generates patterns", () => {
    const alg = analyzeAlgebraExpression("3x + 2y + 5x - y", { x: 4, y: 3 });
    expect(alg.simplifiedLatex).toBe("8x + y");
    expect(alg.substitutionValue).toBe(35);

    const plsv = solveLinearBalance(2, 3, 11);
    expect(plsv.solutionX).toBe(4);

    const sq = generateNumberPattern("square", 5);
    expect(sq.terms).toEqual([1, 4, 9, 16, 25]);
    const tri = generateNumberPattern("triangular", 5);
    expect(tri.terms).toEqual([1, 3, 6, 10, 15]);
    const fib = generateNumberPattern("fibonacci", 6);
    expect(fib.terms).toEqual([1, 1, 2, 3, 5, 8]);
  });
});
