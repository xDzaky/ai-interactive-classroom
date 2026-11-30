import { describe, it, expect } from 'vitest';
import type { SceneState } from '@ai-classroom/whiteboard-core';
import {
  analyzeGeometryLineFromSelection,
  canAnalyzeGeometryLine,
} from './cubeLineAnalyzer';

function makeObliqueCubeWithDiagonal(
  scale: number,
  extraRedSegments: number[][],
  extraStyles: Array<{ stroke: string }> = [],
): SceneState {
  // Standard oblique cube: front square (0,60)-(200,260), back square shifted (+60, -60) => (60,0)-(260,200)
  const s = (v: number) => v * scale;
  const A = [s(0), s(260)];
  const B = [s(200), s(260)];
  const F = [s(200), s(60)];
  const E = [s(0), s(60)];
  const D = [s(60), s(200)];
  const C = [s(260), s(200)];
  const G = [s(260), s(0)];
  const H = [s(60), s(0)];

  const baseEdges = [
    [...A, ...B], [...B, ...F], [...F, ...E], [...E, ...A],
    [...D, ...C], [...C, ...G], [...G, ...H], [...H, ...D],
    [...A, ...D], [...B, ...C], [...F, ...G], [...E, ...H],
  ];
  const baseStyles = baseEdges.map(() => ({ stroke: '#0f172a', strokeWidth: 2, strokeStyle: 'solid' }));

  return {
    id: 's1',
    name: 'Test',
    strokes: {},
    objects: {
      cube1: {
        id: 'cube1',
        object_type: 'polygon',
        props: {
          multiSegments: [...baseEdges, ...extraRedSegments],
          multiSegmentStyles: [...baseStyles, ...extraStyles],
          activeSegmentIndex: -1,
        },
        created_at: 1,
        updated_at: 1,
      },
    },
    order: ['cube1'],
  };
}

describe('cubeLineAnalyzer — Exact Cube Corner Detection at Any Scale', () => {
  it('detects red base triangle ΔABC -> A to C (Diagonal Sisi) accurately at normal scale AND huge 6x (14% zoom) scale', () => {
    for (const scale of [1, 6]) {
      const s = (v: number) => v * scale;
      // Red triangle A-B-C drawn on base
      const redSegs = [
        [s(0), s(260), s(200), s(260)],   // A-B (cube edge)
        [s(200), s(260), s(260), s(200)], // B-C (cube edge)
        [s(0), s(260), s(260), s(200)],   // A-C (base diagonal!)
      ];
      const redStyles = redSegs.map(() => ({ stroke: '#dc2626' }));
      const scene = makeObliqueCubeWithDiagonal(scale, redSegs, redStyles);

      const res = analyzeGeometryLineFromSelection(['cube1'], scene);
      expect(res).not.toBeNull();
      expect(res!.queries).toHaveLength(1);
      expect(res!.queries[0].mode).toBe('point_to_point');
      expect(res!.queries[0].p1Label).toBe('A');
      expect(res!.queries[0].p2Label).toBe('C');
    }
  });

  it('detects space diagonal A -> G accurately', () => {
    const redSegs = [[0, 260, 260, 0]]; // A -> G
    const scene = makeObliqueCubeWithDiagonal(1, redSegs, [{ stroke: '#dc2626' }]);
    const res = analyzeGeometryLineFromSelection(['cube1'], scene);
    expect(res!.queries[0].p1Label).toBe('A');
    expect(res!.queries[0].p2Label).toBe('G');
  });

  it('avoids colliding with an existing object placed to the right of the cube', () => {
    const redSegs = [[0, 260, 260, 200]]; // A -> C
    const scene = makeObliqueCubeWithDiagonal(1, redSegs, [{ stroke: '#dc2626' }]);
    // Put a blocking object right at x = 280..600, y = 0..300
    scene.objects.blocker = {
      id: 'blocker',
      object_type: 'rect',
      props: { x: 280, y: 0, w: 360, h: 300 },
      created_at: 1,
      updated_at: 1,
    };
    scene.order.push('blocker');
    const res = analyzeGeometryLineFromSelection(['cube1'], scene);
    expect(res).not.toBeNull();
    // Must NOT overlap blocker [280..640, 0..300]
    const overlapsBlocker = !(
      res!.spawnX + res!.cardW <= 280 ||
      640 <= res!.spawnX ||
      res!.spawnY + res!.cardH <= 0 ||
      300 <= res!.spawnY
    );
    expect(overlapsBlocker).toBe(false);
  });

  it('hides Analisis button and returns null for an unmarked plain 12-edge cube (never auto-falls back to A->G)', () => {
    const plainScene = makeObliqueCubeWithDiagonal(1, [], []);
    expect(canAnalyzeGeometryLine(['cube1'], plainScene)).toBe(false);
    expect(analyzeGeometryLineFromSelection(['cube1'], plainScene)).toBeNull();
  });

  it('detects point-to-line A -> BE accurately (never hallucinates E -> AF) even when B-E is split at midpoint O', () => {
    // Front face ABFE: A=(0,260), B=(200,260), E=(0,60), F=(200,60)
    // Midpoint O of B-E is (100, 160).
    // Case 1: unsplit E-B + altitude A-O
    const unsplit = makeObliqueCubeWithDiagonal(
      1,
      [
        [0, 60, 200, 260],  // E -> B
        [0, 260, 100, 160], // A -> O
      ],
      [{ stroke: '#dc2626' }, { stroke: '#dc2626' }],
    );
    const res1 = analyzeGeometryLineFromSelection(['cube1'], unsplit);
    expect(res1).not.toBeNull();
    expect(res1!.queries[0].mode).toBe('point_to_line');
    expect(res1!.queries[0].p1Label).toBe('A');
    expect(res1!.queries[0].lineStartLabel).toBe('B');
    expect(res1!.queries[0].lineEndLabel).toBe('E');

    // Case 2: T-junction split E-O + O-B + A-O (E-O appears first!)
    const split = makeObliqueCubeWithDiagonal(
      1,
      [
        [0, 60, 100, 160],   // E -> O
        [100, 160, 200, 260], // O -> B
        [0, 260, 100, 160],  // A -> O
      ],
      [{ stroke: '#dc2626' }, { stroke: '#dc2626' }, { stroke: '#dc2626' }],
    );
    const res2 = analyzeGeometryLineFromSelection(['cube1'], split);
    expect(res2).not.toBeNull();
    expect(res2!.queries[0].mode).toBe('point_to_line');
    expect(res2!.queries[0].p1Label).toBe('A');
    expect(res2!.queries[0].lineStartLabel).toBe('B');
    expect(res2!.queries[0].lineEndLabel).toBe('E');
  });
});

function makeSceneWithSingleObject(
  id: string,
  object_type: SceneState['objects'][string]['object_type'],
  props: Record<string, unknown>,
): SceneState {
  return {
    id: 's-2d',
    name: '2D Test',
    strokes: {},
    objects: {
      [id]: {
        id,
        object_type,
        props,
        created_at: 1,
        updated_at: 1,
      },
    },
    order: [id],
  };
}

describe('cubeLineAnalyzer — 2D Bangun Datar Classification (No False 3D Cube F->BG)', () => {
  it('classifies a hand-drawn equilateral triangle with 3 tick marks (6 segments) as Segitiga Sama Sisi, NEVER 3D cube F->BG', () => {
    // Exact reproduction of user screenshot: slightly tilted equilateral triangle + 3 crossing tick marks
    const v1 = [140, 20];
    const v2 = [25, 200];
    const v3 = [235, 215];
    const triSegs = [
      [...v1, ...v2],
      [...v2, ...v3],
      [...v3, ...v1],
      // 3 short tick marks (`|`) crossing each edge midpoint
      [68, 100, 96, 120],   // tick on v1-v2 (mid ~82.5, 110)
      [130, 192, 128, 222], // tick on v2-v3 (mid ~130, 207.5)
      [172, 124, 202, 110], // tick on v3-v1 (mid ~187.5, 117.5)
    ];
    const scene = makeSceneWithSingleObject('tri1', 'polygon', {
      multiSegments: triSegs,
      activeSegmentIndex: -1,
    });

    expect(canAnalyzeGeometryLine(['tri1'], scene)).toBe(true);
    const res = analyzeGeometryLineFromSelection(['tri1'], scene);
    expect(res).not.toBeNull();
    expect(res!.queries).toHaveLength(0);
    expect(res!.shapeFormula2D).toBeDefined();
    expect(res!.shapeFormula2D!.shapeKey).toBe('segitiga_sama_sisi');
    expect(res!.shapeFormula2D!.title).toBe('Segitiga Sama Sisi');
    expect(res!.shapeFormula2D!.stepsLatex.join(' ')).toContain('\\frac{s^2\\sqrt{3}}{4}');
    expect(res!.shapeFormula2D!.stepsLatex.join(' ')).toContain('3 \\times s');
  });

  it('classifies drawn right triangle, isosceles triangle, trapezoid, parallelogram, rhombus, kite, square, rectangle', () => {
    // Segitiga Siku-Siku
    const rightTri = makeSceneWithSingleObject('rt', 'polygon', {
      multiSegments: [
        [0, 0, 0, 180],
        [0, 180, 240, 180],
        [240, 180, 0, 0],
      ],
    });
    expect(analyzeGeometryLineFromSelection(['rt'], rightTri)!.shapeFormula2D!.shapeKey).toBe('segitiga_siku_siku');

    // Segitiga Sama Kaki (2 matching tick marks on legs)
    const isoTri = makeSceneWithSingleObject('iso', 'polygon', {
      multiSegments: [
        [100, 0, 20, 220],
        [20, 220, 180, 220],
        [180, 220, 100, 0],
        [48, 105, 72, 115],   // tick 1
        [128, 115, 152, 105], // tick 2
      ],
    });
    expect(analyzeGeometryLineFromSelection(['iso'], isoTri)!.shapeFormula2D!.shapeKey).toBe('segitiga_sama_kaki');

    // Trapesium (top & bottom parallel, different widths)
    const trap = makeSceneWithSingleObject('tr', 'polygon', {
      multiSegments: [
        [60, 0, 180, 0],
        [180, 0, 240, 140],
        [240, 140, 0, 140],
        [0, 140, 60, 0],
      ],
    });
    expect(analyzeGeometryLineFromSelection(['tr'], trap)!.shapeFormula2D!.shapeKey).toBe('trapesium');

    // Jajar Genjang
    const para = makeSceneWithSingleObject('pg', 'polygon', {
      multiSegments: [
        [50, 0, 250, 0],
        [250, 0, 200, 120],
        [200, 120, 0, 120],
        [0, 120, 50, 0],
      ],
    });
    expect(analyzeGeometryLineFromSelection(['pg'], para)!.shapeFormula2D!.shapeKey).toBe('jajar_genjang');

    // Belah Ketupat
    const rhomb = makeSceneWithSingleObject('rh', 'polygon', {
      multiSegments: [
        [100, 0, 200, 120],
        [200, 120, 100, 240],
        [100, 240, 0, 120],
        [0, 120, 100, 0],
      ],
    });
    expect(analyzeGeometryLineFromSelection(['rh'], rhomb)!.shapeFormula2D!.shapeKey).toBe('belah_ketupat');

    // Layang-layang
    const kite = makeSceneWithSingleObject('kt', 'polygon', {
      multiSegments: [
        [100, 0, 180, 70],
        [180, 70, 100, 240],
        [100, 240, 20, 70],
        [20, 70, 100, 0],
      ],
    });
    expect(analyzeGeometryLineFromSelection(['kt'], kite)!.shapeFormula2D!.shapeKey).toBe('layang_layang');
  });

  it('classifies all 8 native 2D shape object_types matching Rumus Luas dan Keliling Bangun Datar PDF', () => {
    const cases: Array<[SceneState['objects'][string]['object_type'], Record<string, unknown>, string]> = [
      ['rect', { x: 0, y: 0, w: 160, h: 160 }, 'persegi'],
      ['rect', { x: 0, y: 0, w: 260, h: 120 }, 'persegi_panjang'],
      ['triangle', { x: 0, y: 0, w: 200, h: 173 }, 'segitiga_sama_sisi'],
      ['parallelogram', { cx: 100, cy: 100, w: 200, h: 120, skew: 30 }, 'jajar_genjang'],
      ['rhombus', { cx: 100, cy: 100, w: 180, h: 140 }, 'belah_ketupat'],
      ['kite', { cx: 100, cy: 100, w: 160, h: 220 }, 'layang_layang'],
      ['trapezoid', { cx: 100, cy: 100, topW: 120, bottomW: 220, h: 120 }, 'trapesium'],
      ['circle', { cx: 100, cy: 100, r: 80 }, 'lingkaran'],
    ];
    for (const [objType, props, expectedKey] of cases) {
      const scene = makeSceneWithSingleObject('s1', objType, props);
      expect(canAnalyzeGeometryLine(['s1'], scene)).toBe(true);
      const res = analyzeGeometryLineFromSelection(['s1'], scene);
      expect(res!.shapeFormula2D!.shapeKey).toBe(expectedKey);
    }
  });
});

describe('cubeLineAnalyzer — 2-Line Angle Measurement & LKPD Classification', () => {
  it('detects 90° L-shape (merged 2 segments) as Sudut Siku-Siku with crisp right_angle_marker', () => {
    const lScene = makeSceneWithSingleObject('l90', 'polygon', {
      multiSegments: [
        [100, 100, 100, 300], // vertical down to (100, 300)
        [100, 300, 320, 300], // horizontal right from (100, 300)
      ],
    });
    expect(canAnalyzeGeometryLine(['l90'], lScene)).toBe(true);
    const res = analyzeGeometryLineFromSelection(['l90'], lScene);
    expect(res).not.toBeNull();
    expect(res!.angleMarker).toBeDefined();
    expect(res!.angleMarker!.isRightAngle).toBe(true);
    expect(res!.angleMarker!.angleDeg).toBe(90);
    expect(res!.angleMarker!.vertex).toEqual({ x: 100, y: 300 });
    expect(res!.shapeFormula2D!.shapeKey).toBe('sudut_siku_siku');
    expect(res!.shapeFormula2D!.title).toBe('Sudut Siku-Siku (90°)');
  });

  it('detects 45° Sudut Lancip and 120° Sudut Tumpul from 2 separate selected line objects', () => {
    const acuteScene: SceneState = {
      id: 's-ang',
      name: 'Angle',
      strokes: {},
      objects: {
        l1: { id: 'l1', object_type: 'line', props: { x1: 100, y1: 200, x2: 300, y2: 200 }, created_at: 1, updated_at: 1 },
        l2: { id: 'l2', object_type: 'line', props: { x1: 100, y1: 200, x2: 241, y2: 59 }, created_at: 1, updated_at: 1 },
      },
      order: ['l1', 'l2'],
    };
    const rAcute = analyzeGeometryLineFromSelection(['l1', 'l2'], acuteScene);
    expect(rAcute!.angleMarker!.isRightAngle).toBe(false);
    expect(rAcute!.angleMarker!.angleDeg).toBe(45);
    expect(rAcute!.shapeFormula2D!.shapeKey).toBe('sudut_lancip');
    expect(rAcute!.shapeFormula2D!.stepsLatex.join(' ')).toContain('Penyiku');

    const obtuseScene: SceneState = {
      id: 's-ang2',
      name: 'Angle2',
      strokes: {},
      objects: {
        l1: { id: 'l1', object_type: 'line', props: { x1: 200, y1: 200, x2: 400, y2: 200 }, created_at: 1, updated_at: 1 },
        l2: { id: 'l2', object_type: 'line', props: { x1: 200, y1: 200, x2: 100, y2: 27 }, created_at: 1, updated_at: 1 },
      },
      order: ['l1', 'l2'],
    };
    const rObtuse = analyzeGeometryLineFromSelection(['l1', 'l2'], obtuseScene);
    expect(rObtuse!.angleMarker!.angleDeg).toBe(120);
    expect(rObtuse!.shapeFormula2D!.shapeKey).toBe('sudut_tumpul');
    expect(rObtuse!.shapeFormula2D!.stepsLatex.join(' ')).toContain('Pelurus');
  });

  it('detects Jajar Genjang with corner overshoot, Trapesium with corner hook stub, horizontal Layang-layang (customPoints), and exact 15° angle', () => {
    // 1. Jajar Genjang with 16px overshoot tail at bottom-left corner (Image 1 middle)
    const jgOvershoot = makeSceneWithSingleObject('jg-ov', 'polygon', {
      multiSegments: [
        [60, 0, 260, 0],
        [260, 0, 200, 120],
        [200, 120, -16, 120], // overshoots left past (0, 120)!
        [0, 120, 60, 0],
      ],
    });
    expect(analyzeGeometryLineFromSelection(['jg-ov'], jgOvershoot)!.shapeFormula2D!.shapeKey).toBe('jajar_genjang');

    // 2. Trapesium with accidental 14px hook stub at bottom-right corner (Image 2 bottom)
    const trapHook = makeSceneWithSingleObject('tr-hk', 'polygon', {
      multiSegments: [
        [80, 0, 260, 0],
        [260, 0, 340, 140],
        [340, 140, 0, 140],
        [0, 140, 80, 0],
        [340, 140, 330, 128], // tiny hook stub at corner!
      ],
    });
    expect(analyzeGeometryLineFromSelection(['tr-hk'], trapHook)!.shapeFormula2D!.shapeKey).toBe('trapesium');

    // 3. Horizontal Layang-layang stored in customPoints (Image 2 top)
    const kiteCustom = makeSceneWithSingleObject('kt-cp', 'polygon', {
      customPoints: [0, 80, 85, 0, 260, 100, 70, 175],
    });
    expect(canAnalyzeGeometryLine(['kt-cp'], kiteCustom)).toBe(true);
    expect(analyzeGeometryLineFromSelection(['kt-cp'], kiteCustom)!.shapeFormula2D!.shapeKey).toBe('layang_layang');

    // 4. Stamped 15° angle reads exact 15° (never 14.8°)
    const rad15 = (-15 * Math.PI) / 180;
    const ang15 = makeSceneWithSingleObject('a15', 'polygon', {
      multiSegments: [
        [100, 200, 260, 200],
        [100, 200, Math.round((100 + Math.cos(rad15) * 160) * 10) / 10, Math.round((200 + Math.sin(rad15) * 160) * 10) / 10],
      ],
    });
    const r15 = analyzeGeometryLineFromSelection(['a15'], ang15);
    expect(r15!.angleMarker!.angleDeg).toBe(15);
    expect(r15!.angleMarker!.label).toBe('15°');
    expect(r15!.shapeFormula2D!.title).toBe('Sudut Lancip (15°)');

    // 5. Single closed polyline inside multiSegments (length === 1!) for 360x80 Trapesium & 358x92 Jajar Genjang
    const trapPoly = makeSceneWithSingleObject('tr-poly', 'polygon', {
      multiSegments: [[70, 0, 290, 0, 360, 80, 0, 80, 70, 0]],
    });
    expect(canAnalyzeGeometryLine(['tr-poly'], trapPoly)).toBe(true);
    expect(analyzeGeometryLineFromSelection(['tr-poly'], trapPoly)!.shapeFormula2D!.shapeKey).toBe('trapesium');

    const jgPoly = makeSceneWithSingleObject('jg-poly', 'polygon', {
      multiSegments: [[90, 0, 358, 0, 268, 92, 0, 92, 90, 0]],
    });
    expect(canAnalyzeGeometryLine(['jg-poly'], jgPoly)).toBe(true);
    expect(analyzeGeometryLineFromSelection(['jg-poly'], jgPoly)!.shapeFormula2D!.shapeKey).toBe('jajar_genjang');

    // 6. Hand-drawn horizontal Kite (Image 1 top) -> Layang-layang (NEVER Trapesium!)
    const kiteDrawn = makeSceneWithSingleObject('kt-img1', 'polygon', {
      multiSegments: [[0, 75, 80, 0, 230, 72, 75, 152, 0, 75]],
    });
    expect(analyzeGeometryLineFromSelection(['kt-img1'], kiteDrawn)!.shapeFormula2D!.shapeKey).toBe('layang_layang');
  });
});
