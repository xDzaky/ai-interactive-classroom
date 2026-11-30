/**
 * v12DistanceOracle.test.ts — Master Golden Oracle Verification Suite for V12 (§6.3)
 *
 * Verifies:
 * 1. ExactRadical rationalized algebra (sqrtRational & formatExactRadicalLatex)
 * 2. Regression fix for screenshot_20261129_041108.jpg:
 *    - A -> BE: Teknik Luas Segitiga, footPoint = midpoint(B, E), \frac{a\sqrt{2}}{2}
 *    - C -> BE: Siku-siku di B (t = 0), footPoint = vertex B, a (NEVER Rumus Heron, NEVER midpoint!)
 *    - C -> EB: Siku-siku di B (t = 1), footPoint = vertex B, a
 * 3. Complete 6-case point-to-line classification (incl. on-line d=0 & extension segment t<0/t>1)
 * 4. Complete cube & abstract point oracle (midpoints, face centers, ratio λ, skew lines, planes, 3D angles)
 * 5. Complete 2D/3D/Dimensi-Tiga formula encyclopedia coverage
 */
import { describe, it, expect } from "vitest";
import {
  sqrtRational,
  formatExactRadicalLatex,
  getCubeCanonicalAnchors,
  getCubeExtendedAnchors,
  createMidpointAnchor,
  createRatioAnchor,
  solveGeometryDistance,
  GEOMETRY_ENCYCLOPEDIA,
  searchGeometryEncyclopedia,
} from "./index.js";

describe("V12 Sprint 1 — ExactRadical Rationalized Algebra", () => {
  it("rationalizes and simplifies textbook cube fractions cleanly", () => {
    expect(formatExactRadicalLatex(sqrtRational(1, 2, "a"))).toBe("\\frac{a\\sqrt{2}}{2}");
    expect(formatExactRadicalLatex(sqrtRational(2, 3, "a"))).toBe("\\frac{a\\sqrt{6}}{3}");
    expect(formatExactRadicalLatex(sqrtRational(9, 4, "a"))).toBe("\\frac{3a}{2}");
    expect(formatExactRadicalLatex(sqrtRational(5, 4, "a"))).toBe("\\frac{a\\sqrt{5}}{2}");
    expect(formatExactRadicalLatex(sqrtRational(6, 4, "a"))).toBe("\\frac{a\\sqrt{6}}{2}");
    expect(formatExactRadicalLatex(sqrtRational(1, 3, "a"))).toBe("\\frac{a\\sqrt{3}}{3}");
    expect(formatExactRadicalLatex(sqrtRational(4, 3, "a"))).toBe("\\frac{2a\\sqrt{3}}{3}");
    expect(formatExactRadicalLatex(sqrtRational(2, 1, "a"))).toBe("a\\sqrt{2}");
    expect(formatExactRadicalLatex(sqrtRational(3, 1, "a"))).toBe("a\\sqrt{3}");
    expect(formatExactRadicalLatex(sqrtRational(1, 1, "a"))).toBe("a");
    expect(formatExactRadicalLatex(sqrtRational(0, 1, "a"))).toBe("0");
  });
});

describe("V12 Sprint 2 — Forensik Regression Fix (screenshot_20261129_041108.jpg)", () => {
  const A = getCubeCanonicalAnchors();

  it("A -> BE: Teknik Luas Segitiga, footPoint === midpoint(B, E), result === \\frac{a\\sqrt{2}}{2}", () => {
    const res = solveGeometryDistance(
      { mode: "point_to_line", point: A.A, lineStart: A.B, lineEnd: A.E },
      6,
      "a",
    );
    expect(res.methodBadge).toBe("Teknik Luas Segitiga");
    expect(res.symbolicResultLatex).toBe("\\frac{a\\sqrt{2}}{2}");
    expect(res.numericValue).toBeCloseTo(3 * Math.SQRT2, 5);
    expect(res.stepsLatex.some((s) => s.includes("\\cancel{\\frac{1}{2}}"))).toBe(true);
    // Single-source geometry binding check: distanceSegment[0] === A, footPoint === midpoint(B, E)
    expect(res.helperGeometry.distanceSegment[0]).toEqual(A.A.unitPos);
    expect(res.helperGeometry.footPoint?.pos[0]).toBeCloseTo(0.5, 5);
    expect(res.helperGeometry.footPoint?.pos[1]).toBeCloseTo(0, 5);
    expect(res.helperGeometry.footPoint?.pos[2]).toBeCloseTo(0.5, 5);
    expect(res.helperGeometry.rightAngleMarkers).toHaveLength(2);
  });

  it("C -> BE: Siku-siku di B (t = 0), footPoint === vertex(B), result === a (NEVER Heron or midpoint!)", () => {
    const res = solveGeometryDistance(
      { mode: "point_to_line", point: A.C, lineStart: A.B, lineEnd: A.E },
      6,
      "a",
    );
    expect(res.methodBadge).toBe("Siku-siku di B");
    expect(res.symbolicResultLatex).toBe("a");
    expect(res.numericValue).toBeCloseTo(6, 5);
    expect(res.projectionT).toBeCloseTo(0, 6);
    expect(res.helperGeometry.footPoint?.label).toBe("B");
    expect(res.helperGeometry.footPoint?.pos).toEqual(A.B.unitPos);
    expect(res.helperGeometry.distanceSegment).toEqual([A.C.unitPos, A.B.unitPos]);
    expect(res.stepsLatex.join(" ")).not.toContain("Heron");
  });

  it("C -> EB (reversed endpoints): Siku-siku di B (t = 1), footPoint === vertex(B), result === a", () => {
    const res = solveGeometryDistance(
      { mode: "point_to_line", point: A.C, lineStart: A.E, lineEnd: A.B },
      6,
      "a",
    );
    expect(res.methodBadge).toBe("Siku-siku di B");
    expect(res.symbolicResultLatex).toBe("a");
    expect(res.projectionT).toBeCloseTo(1, 6);
    expect(res.helperGeometry.footPoint?.label).toBe("B");
    expect(res.helperGeometry.footPoint?.pos).toEqual(A.B.unitPos);
  });

  it("handles Case 1 (on line d=0) and Case 6 (external projection with dashed extensionSegment)", () => {
    const midBE = createMidpointAnchor(A.B, A.E, "M");
    const onLine = solveGeometryDistance(
      { mode: "point_to_line", point: midBE, lineStart: A.B, lineEnd: A.E },
      6,
      "a",
    );
    expect(onLine.methodBadge).toBe("Titik pada Garis");
    expect(onLine.symbolicResultLatex).toBe("0");
    expect(onLine.numericValue).toBeCloseTo(0, 6);

    // Obtuse triangle where foot falls outside segment UV (t < 0): P=(0,0,0), U=(1,0,0), V=(2,1,0)
    const extRes = solveGeometryDistance(
      {
        mode: "point_to_line",
        point: { label: "P", unitPos: [0, 0, 0] },
        lineStart: { label: "U", unitPos: [1, 0, 0] },
        lineEnd: { label: "V", unitPos: [2, 1, 0] },
      },
      6,
      "a",
    );
    expect(extRes.methodBadge).toBe("Proyeksi & Aturan Kosinus");
    expect(extRes.projectionT).toBeLessThan(0);
    expect(extRes.helperGeometry.extensionSegment).toBeDefined();
    expect(extRes.symbolicResultLatex).toBe("\\frac{a\\sqrt{2}}{2}");
  });
});

describe("V12 Sprint 2 — Complete Cube, Abstract Point, Plane, Skew Line & 3D Angle Oracle (§5.1 & §6.3)", () => {
  const X = getCubeExtendedAnchors();

  it("verifies all point-to-point & abstract midpoint/face-center distances on cube edge a", () => {
    expect(solveGeometryDistance({ mode: "point_to_point", p1: X.A, p2: X.C }, 6, "a").symbolicResultLatex).toBe("a\\sqrt{2}");
    expect(solveGeometryDistance({ mode: "point_to_point", p1: X.A, p2: X.G }, 6, "a").symbolicResultLatex).toBe("a\\sqrt{3}");
    // A -> P(mid BC) = a\sqrt{5}/2
    expect(solveGeometryDistance({ mode: "point_to_point", p1: X.A, p2: X.M_BC }, 6, "a").symbolicResultLatex).toBe("\\frac{a\\sqrt{5}}{2}");
    // A -> Q(mid CG) = 3a/2
    expect(solveGeometryDistance({ mode: "point_to_point", p1: X.A, p2: X.M_CG }, 6, "a").symbolicResultLatex).toBe("\\frac{3a}{2}");
    // A -> O_EFGH = a\sqrt{6}/2
    expect(solveGeometryDistance({ mode: "point_to_point", p1: X.A, p2: X.O_EFGH }, 6, "a").symbolicResultLatex).toBe("\\frac{a\\sqrt{6}}{2}");
    // M_AB -> M_CG = a\sqrt{6}/2
    expect(solveGeometryDistance({ mode: "point_to_point", p1: X.M_AB, p2: X.M_CG }, 6, "a").symbolicResultLatex).toBe("\\frac{a\\sqrt{6}}{2}");

    // Arbitrary ratio anchor K on AB with 1:2 -> K=(1/3,0,0), dist(K, E) = sqrt(1/9 + 1) = sqrt(10)/3
    const K = createRatioAnchor(X.A, X.B, 1, 2, "K");
    expect(solveGeometryDistance({ mode: "point_to_point", p1: K, p2: X.E }, 6, "a").symbolicResultLatex).toBe("\\frac{a\\sqrt{10}}{3}");
  });

  it("verifies G -> BE = a\\sqrt{6}/2, B -> AG = a\\sqrt{6}/3, and M_EF -> AG = a\\sqrt{2}/2", () => {
    const gToBE = solveGeometryDistance({ mode: "point_to_line", point: X.G, lineStart: X.B, lineEnd: X.E }, 6, "a");
    expect(gToBE.methodBadge).toBe("Teorema Pythagoras");
    expect(gToBE.symbolicResultLatex).toBe("\\frac{a\\sqrt{6}}{2}");

    const bToAG = solveGeometryDistance({ mode: "point_to_line", point: X.B, lineStart: X.A, lineEnd: X.G }, 6, "a");
    expect(bToAG.methodBadge).toBe("Teknik Luas Segitiga");
    expect(bToAG.symbolicResultLatex).toBe("\\frac{a\\sqrt{6}}{3}");

    const pToAG = solveGeometryDistance({ mode: "point_to_line", point: X.M_EF, lineStart: X.A, lineEnd: X.G }, 6, "a");
    expect(pToAG.methodBadge).toBe("Teorema Pythagoras");
    expect(pToAG.symbolicResultLatex).toBe("\\frac{a\\sqrt{2}}{2}");
  });

  it("verifies all point-to-plane cases: A->BCGF (a), A->BDHF (a√2/2), A->BDE (a√3/3), G->BDE (2a√3/3)", () => {
    const toBCGF = solveGeometryDistance(
      { mode: "point_to_plane", point: X.A, planeVertices: [X.B, X.C, X.G, X.F], planeName: "BCGF" },
      6,
      "a",
    );
    expect(toBCGF.symbolicResultLatex).toBe("a");

    const toBDHF = solveGeometryDistance(
      { mode: "point_to_plane", point: X.A, planeVertices: [X.B, X.D, X.H, X.F], planeName: "BDHF" },
      6,
      "a",
    );
    expect(toBDHF.symbolicResultLatex).toBe("\\frac{a\\sqrt{2}}{2}");

    const aToBDE = solveGeometryDistance(
      { mode: "point_to_plane", point: X.A, planeVertices: [X.B, X.D, X.E], planeName: "BDE" },
      6,
      "a",
    );
    expect(aToBDE.symbolicResultLatex).toBe("\\frac{a\\sqrt{3}}{3}");

    const gToBDE = solveGeometryDistance(
      { mode: "point_to_plane", point: X.G, planeVertices: [X.B, X.D, X.E], planeName: "BDE" },
      6,
      "a",
    );
    expect(gToBDE.symbolicResultLatex).toBe("\\frac{2a\\sqrt{3}}{3}");
  });

  it("verifies skew lines: AB ↔ CG = a, AE ↔ BD = a√2/2, BE ↔ CH = a", () => {
    const abCg = solveGeometryDistance(
      { mode: "line_to_line", line1Start: X.A, line1End: X.B, line2Start: X.C, line2End: X.G },
      6,
      "a",
    );
    expect(abCg.methodBadge).toBe("Garis Bersilangan");
    expect(abCg.symbolicResultLatex).toBe("a");

    const aeBd = solveGeometryDistance(
      { mode: "line_to_line", line1Start: X.A, line1End: X.E, line2Start: X.B, line2End: X.D },
      6,
      "a",
    );
    expect(aeBd.symbolicResultLatex).toBe("\\frac{a\\sqrt{2}}{2}");

    const beCh = solveGeometryDistance(
      { mode: "line_to_line", line1Start: X.B, line1End: X.E, line2Start: X.C, line2End: X.H },
      6,
      "a",
    );
    expect(beCh.symbolicResultLatex).toBe("a");
  });

  it("verifies 3D angles (line-line, line-plane, dihedral)", () => {
    // Angle between AC and AF = 60° (equilateral ΔACF)
    const angLL = solveGeometryDistance(
      { mode: "angle_3d", angleKind: "line_line", line1Start: X.A, line1End: X.C, line2Start: X.A, line2End: X.F },
      6,
      "a",
    );
    expect(angLL.angleDegrees).toBeCloseTo(60, 3);
    expect(angLL.symbolicResultLatex).toBe("\\cos\\theta = \\frac{1}{2}");

    // Angle between space diagonal AG and base plane ABCD: sin(α) = 1/sqrt(3) = sqrt(3)/3 (~35.26°)
    const angLP = solveGeometryDistance(
      {
        mode: "angle_3d",
        angleKind: "line_plane",
        line1Start: X.A,
        line1End: X.G,
        plane1Vertices: [X.A, X.B, X.C, X.D],
        plane1Name: "ABCD",
      },
      6,
      "a",
    );
    expect(angLP.angleDegrees).toBeCloseTo(35.264, 2);
    expect(angLP.symbolicResultLatex).toBe("\\sin\\alpha = \\frac{\\sqrt{3}}{3}");

    // Dihedral angle between ABCD and ABFE = 90°
    const angPP = solveGeometryDistance(
      {
        mode: "angle_3d",
        angleKind: "plane_plane",
        plane1Vertices: [X.A, X.B, X.C, X.D],
        plane1Name: "ABCD",
        plane2Vertices: [X.A, X.B, X.F, X.E],
        plane2Name: "ABFE",
      },
      6,
      "a",
    );
    expect(angPP.angleDegrees).toBeCloseTo(90, 3);
  });

  it("provides complete searchable 2D, 3D, and Dimensi Tiga formula encyclopedia", () => {
    expect(GEOMETRY_ENCYCLOPEDIA.length).toBeGreaterThanOrEqual(28);
    expect(searchGeometryEncyclopedia("", "2d").length).toBeGreaterThanOrEqual(12);
    expect(searchGeometryEncyclopedia("", "3d").length).toBeGreaterThanOrEqual(12);
    expect(searchGeometryEncyclopedia("", "dimensi3").length).toBeGreaterThanOrEqual(4);
    expect(searchGeometryEncyclopedia("heron").length).toBeGreaterThanOrEqual(1);
    expect(searchGeometryEncyclopedia("platonic").length).toBeGreaterThanOrEqual(1);
  });
});
