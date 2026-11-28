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
