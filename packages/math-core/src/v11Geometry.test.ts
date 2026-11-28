/**
 * v11Geometry.test.ts — Verification suite for V11:
 * - Sprint 1: Radical Simplifier + All 16 Topics of "All About Cube"
 * - Sprint 2: Exact 3D & 2D Distance Engine (A->C, A->G, A->BE Teknik Luas Segitiga, A->BCGF/DCGH/BDHF/BDE)
 */
import { describe, it, expect } from "vitest";
import { cubeRootByPrimeFactorization, simplifySqrt } from "./radicalSimplify.js";
import { CUBE_TOPICS_CATALOG, solveCubeTopic } from "./cubeAllAboutEngine.js";
import { getCubeCanonicalAnchors, solveGeometryDistance } from "./geometryDistanceEngine.js";

describe("V11 Sprint 1 — Radical Simplifier & All About Cube (16 Topics)", () => {
  it("simplifies radicals accurately", () => {
    expect(simplifySqrt(12).latex).toBe("2\\sqrt{3}");
    expect(simplifySqrt(18).latex).toBe("3\\sqrt{2}");
    expect(simplifySqrt(36).latex).toBe("6");
  });

  it("computes V = 1728 -> r = 12 via prime factorization 2^6 * 3^3", () => {
    const pf = cubeRootByPrimeFactorization(1728);
    expect(pf.isPerfectCube).toBe(true);
    expect(pf.exactRoot).toBe(12);
    expect(pf.factorizationLatex).toBe("2^{6} \\times 3^{3}");
    const sol = solveCubeTopic("edge_from_prime_factor", { V: 1728 });
    expect(sol.decimalValue).toBe(12);
    expect(sol.numericStepsLatex.join(" ")).toContain("2^{6} \\times 3^{3}");
  });

  it("computes Lp = 150 -> V = 125 and K_total = 96 -> r = 8", () => {
    const volFromLp = solveCubeTopic("vol_from_surface_area", { Lp: 150 });
    expect(volFromLp.computed.r).toBeCloseTo(5, 4);
    expect(volFromLp.decimalValue).toBeCloseTo(125, 4);

    const fromK = solveCubeTopic("total_edge_length", { Ktotal: 96 });
    expect(fromK.computed.r).toBeCloseTo(8, 4);
    expect(fromK.decimalValue).toBeCloseTo(96, 4);
  });

  it("runs all 16 cube topics deterministically without NaN or empty steps", () => {
    expect(CUBE_TOPICS_CATALOG).toHaveLength(16);
    for (const topic of CUBE_TOPICS_CATALOG) {
      const sol = solveCubeTopic(topic.id, { r: 6 });
      expect(sol.symbolicStepsLatex.length).toBeGreaterThan(0);
      expect(sol.numericStepsLatex.length).toBeGreaterThan(0);
      expect(Number.isFinite(sol.decimalValue)).toBe(true);
    }
  });
});

describe("V11 Sprint 2 — Exact 3D & 2D Geometry Distance Engine", () => {
  const anchors = getCubeCanonicalAnchors();

  it("Case 1: Cube edge a -> A to C = a\\sqrt{2} (Teorema Pythagoras, ΔABC)", () => {
    const res = solveGeometryDistance({ mode: "point_to_point", p1: anchors.A, p2: anchors.C }, 6);
    expect(res.methodBadge).toBe("Teorema Pythagoras");
    expect(res.symbolicResultLatex).toBe("a\\sqrt{2}");
    expect(res.numericValue).toBeCloseTo(6 * Math.SQRT2, 4);
    expect(res.helperGeometry.helperTriangle).toHaveLength(3);
    expect(res.helperGeometry.rightAngleMarkers).toHaveLength(1);
  });

  it("Case 2: Cube edge a -> A to G = a\\sqrt{3} (Teorema Pythagoras, ΔACG)", () => {
    const res = solveGeometryDistance({ mode: "point_to_point", p1: anchors.A, p2: anchors.G }, 6);
    expect(res.methodBadge).toBe("Teorema Pythagoras");
    expect(res.symbolicResultLatex).toBe("a\\sqrt{3}");
    expect(res.numericValue).toBeCloseTo(6 * Math.sqrt(3), 4);
  });

  it("Case 3: Cube edge a -> A to line BE = \\frac{1}{2}a\\sqrt{2} via Teknik Luas Segitiga with \\cancel{\\frac{1}{2}}", () => {
    const res = solveGeometryDistance(
      { mode: "point_to_line", point: anchors.A, lineStart: anchors.B, lineEnd: anchors.E },
      6,
    );
    expect(res.methodBadge).toBe("Teknik Luas Segitiga");
    expect(res.symbolicResultLatex).toBe("\\frac{1}{2}a\\sqrt{2}");
    expect(res.stepsLatex.some((s) => s.includes("\\cancel{\\frac{1}{2}}"))).toBe(true);
    expect(res.numericValue).toBeCloseTo(3 * Math.SQRT2, 4);
  });

  it("Case 4: Cube edge a -> A to BCGF (a), A to DCGH (a), A to BDHF (\\frac{1}{2}a\\sqrt{2}), A to BDE (\\frac{1}{3}a\\sqrt{3})", () => {
    const toBCGF = solveGeometryDistance(
      { mode: "point_to_plane", point: anchors.A, planeVertices: [anchors.B, anchors.C, anchors.G, anchors.F], planeName: "BCGF" },
      6,
    );
    expect(toBCGF.symbolicResultLatex).toBe("a");
    expect(toBCGF.helperGeometry.footPoint?.label).toBe("B");

    const toDCGH = solveGeometryDistance(
      { mode: "point_to_plane", point: anchors.A, planeVertices: [anchors.D, anchors.C, anchors.G, anchors.H], planeName: "DCGH" },
      6,
    );
    expect(toDCGH.symbolicResultLatex).toBe("a");
    expect(toDCGH.helperGeometry.footPoint?.label).toBe("D");

    const toBDHF = solveGeometryDistance(
      { mode: "point_to_plane", point: anchors.A, planeVertices: [anchors.B, anchors.D, anchors.H, anchors.F], planeName: "BDHF" },
      6,
    );
    expect(toBDHF.symbolicResultLatex).toBe("\\frac{1}{2}a\\sqrt{2}");

    const toBDE = solveGeometryDistance(
      { mode: "point_to_plane", point: anchors.A, planeVertices: [anchors.B, anchors.D, anchors.E], planeName: "BDE" },
      6,
    );
    expect(toBDE.symbolicResultLatex).toBe("\\frac{1}{3}a\\sqrt{3}");
  });

  it("Exhaustive: all 28 vertex pairs (12 edges, 12 face diagonals, 4 space diagonals) use real canonical vertices A..H, never 'K'", () => {
    const keys = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;
    let edges = 0;
    let faceDiags = 0;
    let spaceDiags = 0;

    for (let i = 0; i < keys.length; i++) {
      for (let j = i + 1; j < keys.length; j++) {
        const p1 = anchors[keys[i]];
        const p2 = anchors[keys[j]];
        const dx = p1.unitPos[0] - p2.unitPos[0];
        const dy = p1.unitPos[1] - p2.unitPos[1];
        const dz = p1.unitPos[2] - p2.unitPos[2];
        const dSq = Math.round(dx * dx + dy * dy + dz * dz);

        const res = solveGeometryDistance({ mode: "point_to_point", p1, p2 }, 6);
        const joined = res.stepsLatex.join(" ");

        if (dSq === 1) {
          edges++;
          expect(res.symbolicResultLatex).toBe(`${p1.label}${p2.label} = a`);
        } else if (dSq === 2) {
          faceDiags++;
          expect(res.symbolicResultLatex).toBe("a\\sqrt{2}");
          expect(joined).not.toContain("siku-siku di } K");
          expect(joined).toMatch(/siku-siku di \}\s*[A-H]/);
          expect(res.helperGeometry.helperTriangle).toHaveLength(3);
        } else if (dSq === 3) {
          spaceDiags++;
          expect(res.symbolicResultLatex).toBe("a\\sqrt{3}");
          expect(joined).not.toContain("siku-siku di } P");
          expect(joined).not.toContain("siku-siku di } K");
          expect(joined).toMatch(/siku-siku di \}\s*[A-H]/);
          expect(res.helperGeometry.helperTriangle).toHaveLength(3);
        }
      }
    }

    expect(edges).toBe(12);
    expect(faceDiags).toBe(12);
    expect(spaceDiags).toBe(4);
  });
});
