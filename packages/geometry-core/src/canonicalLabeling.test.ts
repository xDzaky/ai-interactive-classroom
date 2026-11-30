/**
 * canonicalLabeling.test.ts — V12 Auto-Labeling (2D & 3D) & Front-Most 3D Picking Verification (§6.3)
 */
import { describe, it, expect } from "vitest";
import {
  buildPolyhedron,
  generateCanonical2DLabels,
  generateCanonical3DLabels,
  getCanonicalCuboidVerticesYUp,
  pickFrontMostVertex3D,
  createRatioPoint3D,
  type ProjectedVertexCandidate,
} from "./index.js";

describe("V12 Canonical Auto-Labeling (Hukum 1 & 2) & Front-Most Picking (Hukum 3)", () => {
  it("Hukum 1: Right-Handed Y-Up cuboid vertices place front face ABFE at z = +l", () => {
    const v = getCanonicalCuboidVerticesYUp(6, 4, 5);
    expect(v.A).toEqual([0, 0, 4]);
    expect(v.B).toEqual([6, 0, 4]);
    expect(v.C).toEqual([6, 0, 0]);
    expect(v.D).toEqual([0, 0, 0]);
    expect(v.E).toEqual([0, 5, 4]);
    expect(v.F).toEqual([6, 5, 4]);
    expect(v.G).toEqual([6, 5, 0]);
    expect(v.H).toEqual([0, 5, 0]);
  });

  it("Hukum 2 (2D): Triangle, Square, Trapezoid, Circle auto-generate canonical labels with outward radial offset", () => {
    // Triangle -> A, B, C
    const tri = generateCanonical2DLabels("triangle", { x1: 0, y1: 100, x2: 100, y2: 100, x3: 50, y3: 0 });
    expect(tri.map((l) => l.label)).toEqual(["A", "B", "C"]);
    // Every label must be pushed strictly outside the triangle centroid (no edge overlap!)
    const triCentroid = { x: 50, y: 200 / 3 };
    for (const lbl of tri) {
      const dVert = Math.hypot(lbl.vertex.x - triCentroid.x, lbl.vertex.y - triCentroid.y);
      const dLbl = Math.hypot(lbl.labelPos.x - triCentroid.x, lbl.labelPos.y - triCentroid.y);
      expect(dLbl).toBeGreaterThan(dVert + 10);
    }

    // Square/Rect -> A, B, C, D (CCW from bottom-left) + Layer-2 O
    const sq = generateCanonical2DLabels("rect", { x: 100, y: 100, w: 120, h: 120 });
    const sqL1 = sq.filter((l) => l.layer === 1);
    expect(sqL1.map((l) => l.label)).toEqual(["A", "B", "C", "D"]);
    expect(sqL1[0].vertex).toEqual({ x: 100, y: 220 }); // A = bottom-left
    expect(sqL1[1].vertex).toEqual({ x: 220, y: 220 }); // B = bottom-right
    expect(sqL1[2].vertex).toEqual({ x: 220, y: 100 }); // C = top-right
    expect(sqL1[3].vertex).toEqual({ x: 100, y: 100 }); // D = top-left

    // Trapezoid -> A, B, C, D with AB || DC
    const trap = generateCanonical2DLabels("trapezoid", { cx: 200, cy: 200, bottomW: 160, topW: 90, h: 80 });
    expect(trap.filter((l) => l.layer === 1).map((l) => l.label)).toEqual(["A", "B", "C", "D"]);

    // Circle -> O, A
    const circ = generateCanonical2DLabels("circle", { x: 150, y: 150, r: 60 });
    expect(circ.map((l) => l.label)).toEqual(["O", "A"]);
  });

  it("Hukum 2 (3D): Cube, Cuboid, Prism, Pyramid, Cylinder, Cone, Sphere generate canonical labels", () => {
    const cubePoly = buildPolyhedron("cube", { s: 6 });
    const cubeL1 = generateCanonical3DLabels({ type: "cube", s: 6 }, cubePoly).filter((l) => l.layer === 1);
    expect(cubeL1.map((l) => l.label)).toEqual(["A", "B", "C", "D", "E", "F", "G", "H"]);

    const cuboidPoly = buildPolyhedron("cuboid", { l: 6, w: 4, h: 5 });
    const cuboidL1 = generateCanonical3DLabels({ type: "cuboid", l: 6, w: 4, h: 5 }, cuboidPoly).filter((l) => l.layer === 1);
    expect(cuboidL1.map((l) => l.label)).toEqual(["A", "B", "C", "D", "E", "F", "G", "H"]);

    const prismPoly = buildPolyhedron("prism", { a: 3, b: 4, h: 8 });
    const prismL1 = generateCanonical3DLabels({ type: "prism", a: 3, b: 4, c: 5, h: 8 }, prismPoly).filter((l) => l.layer === 1);
    expect(prismL1.map((l) => l.label)).toEqual(["A", "B", "C", "D", "E", "F"]);

    const pyrPoly = buildPolyhedron("pyramid", { b: 6, h: 4 });
    const pyrL1 = generateCanonical3DLabels({ type: "pyramid", b: 6, h: 4 }, pyrPoly).filter((l) => l.layer === 1);
    expect(pyrL1.map((l) => l.label)).toEqual(["T", "A", "B", "C", "D", "O"]);

    const cylL1 = generateCanonical3DLabels({ type: "cylinder", r: 3, h: 6 }, null);
    expect(cylL1.map((l) => l.label)).toEqual(["O₁", "O₂", "A", "B"]);

    const coneL1 = generateCanonical3DLabels({ type: "cone", r: 3, h: 6 }, null);
    expect(coneL1.map((l) => l.label)).toEqual(["T", "O", "A"]);

    const sphL1 = generateCanonical3DLabels({ type: "sphere", r: 4 }, null);
    expect(sphL1.map((l) => l.label)).toEqual(["O", "N", "S", "A"]);

    // Ratio point helper
    expect(createRatioPoint3D([0, 0, 0], [6, 0, 0], 1, 2)).toEqual([2, 0, 0]);
  });

  it("Hukum 3: Clicking front-left-bottom corner on default isometric cube ALWAYS picks A (never C or D)", () => {
    // Simulate isometric camera at (5.2, 4.2, 6.2) looking at centered cube [-2..2]^3
    const cam: [number, number, number] = [5.2, 4.2, 6.2];
    const verts = getCanonicalCuboidVerticesYUp(4, 4, 4);
    const center = [2, 2, 2];

    const distToCam = (v: [number, number, number]) =>
      Math.hypot(v[0] - center[0] - cam[0], v[1] - center[1] - cam[1], v[2] - center[2] - cam[2]);

    // Suppose in 2D screen projection, front-left-bottom A and back-left-bottom D project within 12px of each other
    const candidates: ProjectedVertexCandidate[] = [
      { id: "D", label: "D", screenX: 102, screenY: 196, cameraDistance: distToCam(verts.D) },
      { id: "C", label: "C", screenX: 112, screenY: 192, cameraDistance: distToCam(verts.C) },
      { id: "A", label: "A", screenX: 100, screenY: 200, cameraDistance: distToCam(verts.A) },
    ];

    // Even if clicking slightly closer to D in 2D screen pixels (101.5, 197), A is closer to camera -> MUST pick A!
    const picked = pickFrontMostVertex3D(101.5, 197, candidates, 18);
    expect(picked).not.toBeNull();
    expect(picked!.label).toBe("A");
  });
});
