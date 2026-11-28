/**
 * cubeLineAnalyzer.ts — Detects drawn 3D/2D distance lines (Diagonal Ruang, Diagonal Sisi,
 * Titik-ke-Garis, Rusuk) directly from a user's drawn wireframe cube / polygon on canvas
 * and builds the exact `DistanceCardQueryItem[]` to spawn beside the object!
 */
import type { SceneState, DistanceCardQueryItem } from '@ai-classroom/whiteboard-core';
import { computeObjectBbox } from './selectionHitTest';

interface Pt {
  x: number;
  y: number;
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
 * Checks whether the current selection can be analyzed for geometry distance formulas:
 * ONLY true when there is an actual drawn/marked distance line (diagonal, interior segment,
 * explicitly selected edge/line, or 3D `viz_solid`).
 * Plain unmarked cubes (12 edges only) return `false` so the Analisis button stays hidden!
 */
export function canAnalyzeGeometryLine(selectedIds: string[], scene: SceneState): boolean {
  if (selectedIds.length === 0) return false;
  let hasCandidateObject = false;
  for (const id of selectedIds) {
    const obj = scene.objects[id];
    if (!obj) continue;
    if (obj.object_type === 'viz_solid') return true;
    const p = obj.props as Record<string, unknown>;
    if (Array.isArray(p.multiSegments) && p.multiSegments.length >= 3) {
      hasCandidateObject = true;
    } else if (
      selectedIds.length >= 2 &&
      (obj.object_type === 'rect' || obj.object_type === 'polygon' || obj.object_type === 'line' || obj.object_type === 'arrow')
    ) {
      hasCandidateObject = true;
    }
  }
  if (!hasCandidateObject) return false;
  return analyzeGeometryLineFromSelection(selectedIds, scene) !== null;
}

/**
 * Infers the 8 canonical cube corners A..H in 2D screen coordinates from the
 * clustered vertices of a drawn oblique cube wireframe.
 * - Uses scale-adaptive clustering tolerance (works at 14% zoom huge cubes AND 100% normal cubes!)
 * - Ranks clusters by vertex degree (true cube corners have 3+ incident edges) so stray midpoints
 *   or crossings NEVER displace real corners!
 * - Honors any user-placed text labels (even partial labels like A, B, C, D) on top of geometric inference!
 */
function inferCubeCorners2D(
  segs: number[][],
  objDiag: number,
  groupedLabels?: Array<{ x: number; y: number; text: string }>,
): Record<string, Pt> | null {
  const clusterTol = Math.max(14, objDiag * 0.045);

  // 1. Cluster all segment endpoints within scale-adaptive tolerance
  const clusters: Array<{ x: number; y: number; count: number }> = [];
  for (const s of segs) {
    if (!Array.isArray(s) || s.length < 4) continue;
    const endPts: Pt[] = [
      { x: s[0], y: s[1] },
      { x: s[s.length - 2], y: s[s.length - 1] },
    ];
    for (const pt of endPts) {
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

  if (clusters.length < 4) return null;

  // 2. Geometric oblique 2D cube corner mapping using the 8 highest-degree vertices
  let corners: Record<string, Pt>;
  if (clusters.length >= 8) {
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

    corners = {
      H: backTop[0],
      G: backTop[1],
      E: frontTop[0],
      F: frontTop[1],
      D: backBot[0],
      C: backBot[1],
      A: frontBot[0],
      B: frontBot[1],
    };
  } else {
    // Fallback for 2D rectangle (4 corners: A=BL, B=BR, C=TR, D=TL)
    const xs = clusters.map((c) => c.x);
    const ys = clusters.map((c) => c.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    corners = {
      A: { x: minX, y: maxY },
      B: { x: maxX, y: maxY },
      C: { x: maxX, y: minY },
      D: { x: minX, y: minY },
    };
  }

  // 3. Refine/confirm with ANY user-placed text labels A..H (even partial A,B,C,D!)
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

export interface GeometryLineAnalysisResult {
  queries: DistanceCardQueryItem[];
  spawnX: number;
  spawnY: number;
  cardW: number;
  cardH: number;
  contentScale: number;
  edgeLength: number;
  linkedObjectId?: string;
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
      allSegs.push(...segs);
      const activeIdx = typeof p.activeSegmentIndex === 'number' ? p.activeSegmentIndex : -1;
      if (activeIdx >= 0 && activeIdx < segs.length && segs[activeIdx].length >= 4) {
        const s = segs[activeIdx];
        activeSegment = [
          { x: s[0], y: s[1] },
          { x: s[s.length - 2], y: s[s.length - 1] },
        ];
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
