/**
 * CartesianPlaneWidget.tsx — V13 Interactive Cartesian Coordinate Plane & Geometric Transformation Studio
 *
 * Ultra-clean textbook aesthetic (#FFFFFF surface, 1px #E2E8F0 border, 3 semantic colors):
 * - Blue (#2563EB): Original points / polygon
 * - Rose-Red (#E11D48): Transformed images (A', A'') & reflection mirror axis
 * - Green (#16A34A): Dashed connector guides, rotation sweep arcs, projection rays
 * - Direct canvas interaction: click grid to add point A, B, C...; drag any point live at 60fps
 * - Supports Translasi, 7 Refleksi, Rotasi O(0,0)/P(p,q), Komposisi Rotasi, & Dilatasi + KaTeX matrix card!
 */
import React, { useMemo, useRef, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import type { CartesianEntity, CartesianPlaneProps, TransformOp } from "@ai-classroom/whiteboard-core";
import { evaluateTransformChain, fmtPt, type Pt2 } from "@ai-classroom/math-core";

export interface CartesianPlaneWidgetProps {
  id: string;
  props: CartesianPlaneProps;
  selected?: boolean;
  onSelect?: (e?: React.PointerEvent) => void;
  onUpdateProps?: (patch: Partial<CartesianPlaneProps>) => void;
  onMovePosition?: (dx: number, dy: number) => void;
  onDelete?: () => void;
  onSendToMathBlock?: (latex: string) => void;
}

function renderLatex(tex: string): string {
  try {
    return katex.renderToString(tex, { throwOnError: false, displayMode: false, strict: false });
  } catch {
    return tex;
  }
}

const SVG_W = 420;
const SVG_H = 340;
const PAD = 28;

export const CartesianPlaneWidget: React.FC<CartesianPlaneWidgetProps> = ({
  id,
  props,
  selected = false,
  onSelect,
  onUpdateProps,
  onMovePosition,
  onDelete,
  onSendToMathBlock,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [connectPolygon, setConnectPolygon] = useState(true);
  const [draggingEntityId, setDraggingEntityId] = useState<string | null>(null);
  const [showAxisConfig, setShowAxisConfig] = useState(false);
  const [draftXMin, setDraftXMin] = useState(String((props.xRange ?? [-10, 10])[0]));
  const [draftXMax, setDraftXMax] = useState(String((props.xRange ?? [-10, 10])[1]));
  const [draftYMin, setDraftYMin] = useState(String((props.yRange ?? [-10, 10])[0]));
  const [draftYMax, setDraftYMax] = useState(String((props.yRange ?? [-10, 10])[1]));
  const [draftStep, setDraftStep] = useState(String(props.gridStep ?? 1));
  const [draftPtX, setDraftPtX] = useState("");
  const [draftPtY, setDraftPtY] = useState("");

  const [xMin, xMax] = props.xRange ?? [-6, 6];
  const [yMin, yMax] = props.yRange ?? [-5, 5];
  const entities = props.entities ?? [];
  const transforms = props.transforms ?? [];
  const animT = props.animationT ?? 1;

  const toSvgX = (x: number) => PAD + ((x - xMin) / Math.max(1, xMax - xMin)) * (SVG_W - PAD * 2);
  const toSvgY = (y: number) => SVG_H - PAD - ((y - yMin) / Math.max(1, yMax - yMin)) * (SVG_H - PAD * 2);

  const clientToMath = (clientX: number, clientY: number): Pt2 => {
    const svg = svgRef.current;
    if (!svg) return [0, 0];
    const rect = svg.getBoundingClientRect();
    const sx = ((clientX - rect.left) / Math.max(1, rect.width)) * SVG_W;
    const sy = ((clientY - rect.top) / Math.max(1, rect.height)) * SVG_H;
    let mx = xMin + ((sx - PAD) / (SVG_W - PAD * 2)) * (xMax - xMin);
    let my = yMin + ((SVG_H - PAD - sy) / (SVG_H - PAD * 2)) * (yMax - yMin);
    if (props.snapToGrid !== false) {
      mx = Math.round(mx * 2) / 2;
      my = Math.round(my * 2) / 2;
    }
    mx = Math.max(xMin, Math.min(xMax, mx));
    my = Math.max(yMin, Math.min(yMax, my));
    return [mx, my];
  };

  const chain = useMemo(
    () => evaluateTransformChain(entities, transforms, animT),
    [entities, transforms, animT],
  );

  const primaryOp: TransformOp | undefined = transforms[0];
  const activeMode =
    transforms.length >= 2 && transforms.every((t) => t.kind === "rotate")
      ? "compose_rotate"
      : primaryOp?.kind ?? "reflect";

  // Smooth GPU widget drag
  const handleWidgetDrag = (e: React.PointerEvent) => {
    if (!onMovePosition) return;
    e.stopPropagation();
    e.preventDefault();
    onSelect?.(e);
    const startX = e.clientX;
    const startY = e.clientY;
    let dx = 0;
    let dy = 0;
    const parentEl = rootRef.current?.parentElement;
    let baseX = 0, baseY = 0, baseScale = 1, hasMatrix = false;
    if (parentEl && typeof window !== "undefined" && typeof DOMMatrix !== "undefined") {
      const comp = window.getComputedStyle(parentEl).transform;
      if (comp && comp !== "none") {
        const m = new DOMMatrix(comp);
        baseX = m.e; baseY = m.f; baseScale = m.a || 1; hasMatrix = true;
      }
    }
    const onMove = (ev: PointerEvent) => {
      dx = ev.clientX - startX;
      dy = ev.clientY - startY;
      if (parentEl && hasMatrix) {
        parentEl.style.transform = `translate3d(${baseX + dx}px, ${baseY + dy}px, 0) scale(${baseScale})`;
      }
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) onMovePosition(dx, dy);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Click grid to add next letter point A..H
  const handleGridClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (draggingEntityId) return;
    const target = e.target as SVGElement;
    if (target.dataset?.pointId) return;
    if (entities.length >= 8) return;
    const pt = clientToMath(e.clientX, e.clientY);
    const used = new Set(entities.map((en) => en.label));
    const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];
    const nextLbl = letters.find((l) => !used.has(l)) ?? `P${entities.length + 1}`;
    const nextEnt: CartesianEntity = {
      id: `pt-${Date.now()}-${nextLbl}`,
      type: "point",
      label: nextLbl,
      coords: [pt],
      color: "#2563EB",
    };
    onUpdateProps?.({ entities: [...entities, nextEnt] });
  };

  // Drag individual point directly on Cartesian grid (60fps live update)
  const startPointDrag = (e: React.PointerEvent, entityId: string) => {
    e.stopPropagation();
    setDraggingEntityId(entityId);
    const onMove = (ev: PointerEvent) => {
      const nextPt = clientToMath(ev.clientX, ev.clientY);
      const updated = entities.map((en) =>
        en.id === entityId ? { ...en, coords: [nextPt] as [number, number][] } : en,
      );
      onUpdateProps?.({ entities: updated });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setTimeout(() => setDraggingEntityId(null), 30);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const setTransformMode = (mode: "reflect" | "rotate" | "compose_rotate" | "translate" | "dilate") => {
    if (mode === "reflect") {
      onUpdateProps?.({ transforms: [{ kind: "reflect", axis: "y" }], animationT: 1 });
    } else if (mode === "rotate") {
      onUpdateProps?.({ transforms: [{ kind: "rotate", center: [0, 0], angleDeg: 90 }], animationT: 1 });
    } else if (mode === "compose_rotate") {
      onUpdateProps?.({
        transforms: [
          { kind: "rotate", center: [1, 1], angleDeg: 90 },
          { kind: "rotate", center: [1, 1], angleDeg: 90 },
        ],
        animationT: 1,
      });
    } else if (mode === "translate") {
      onUpdateProps?.({ transforms: [{ kind: "translate", dx: 4, dy: -2 }], animationT: 1 });
    } else {
      onUpdateProps?.({ transforms: [{ kind: "dilate", center: [0, 0], scale: 2 }], animationT: 1 });
    }
  };

  // Build reflection mirror line SVG endpoints
  const mirrorLine = useMemo(() => {
    if (primaryOp?.kind !== "reflect") return null;
    const k = primaryOp.k ?? 0;
    switch (primaryOp.axis) {
      case "x": return { x1: toSvgX(xMin), y1: toSvgY(0), x2: toSvgX(xMax), y2: toSvgY(0), label: "Sumbu X" };
      case "y": return { x1: toSvgX(0), y1: toSvgY(yMin), x2: toSvgX(0), y2: toSvgY(yMax), label: "Sumbu Y" };
      case "y=x": {
        const lo = Math.max(xMin, yMin);
        const hi = Math.min(xMax, yMax);
        return { x1: toSvgX(lo), y1: toSvgY(lo), x2: toSvgX(hi), y2: toSvgY(hi), label: "y = x" };
      }
      case "y=-x": {
        const lo = Math.max(xMin, -yMax);
        const hi = Math.min(xMax, -yMin);
        return { x1: toSvgX(lo), y1: toSvgY(-lo), x2: toSvgX(hi), y2: toSvgY(-hi), label: "y = -x" };
      }
      case "x=k": return { x1: toSvgX(k), y1: toSvgY(yMin), x2: toSvgX(k), y2: toSvgY(yMax), label: `x = ${k}` };
      case "y=h": return { x1: toSvgX(xMin), y1: toSvgY(k), x2: toSvgX(xMax), y2: toSvgY(k), label: `y = ${k}` };
      default: return null;
    }
  }, [primaryOp, xMin, xMax, yMin, yMax]);

  const xTicks: number[] = [];
  for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x++) xTicks.push(x);
  const yTicks: number[] = [];
  for (let y = Math.ceil(yMin); y <= Math.floor(yMax); y++) yTicks.push(y);

  // Build SVG arc path for rotation
  const buildArcPath = (center: Pt2, startPt: Pt2, angleDeg: number): string | null => {
    const r = Math.hypot(startPt[0] - center[0], startPt[1] - center[1]);
    if (r < 0.05 || Math.abs(angleDeg) < 1) return null;
    const cx = toSvgX(center[0]);
    const cy = toSvgY(center[1]);
    const rx = (r / Math.max(1, xMax - xMin)) * (SVG_W - PAD * 2);
    const ry = (r / Math.max(1, yMax - yMin)) * (SVG_H - PAD * 2);
    const a0 = Math.atan2(startPt[1] - center[1], startPt[0] - center[0]);
    const a1 = a0 + (angleDeg * Math.PI) / 180;
    const x1 = cx + rx * Math.cos(a0);
    const y1 = cy - ry * Math.sin(a0);
    const x2 = cx + rx * Math.cos(a1);
    const y2 = cy - ry * Math.sin(a1);
    const largeArc = Math.abs(angleDeg) > 180 ? 1 : 0;
    const sweepFlag = angleDeg > 0 ? 0 : 1; // SVG y-down: CCW math angle = sweep 0
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 ${largeArc} ${sweepFlag} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };

  // =========================================================================
  // ULTRA-CLEAN TEXTBOOK BLANK CARTESIAN GRID (`cleanMode: true`)
  // Exact textbook aesthetic: light-cyan square grid, crisp black X/Y axes
  // with arrowheads, custom range/step, blank by default, discreet hover bar!
  // =========================================================================
  if (props.cleanMode) {
    const step = Math.max(0.1, Number(props.gridStep ?? 1));
    // Add 1 extra margin step beyond [min, max] so arrowheads & X/Y labels sit cleanly inside the grid!
    const padXMin = xMin - step;
    const padXMax = xMax + step;
    const padYMin = yMin - step;
    const padYMax = yMax + step;
    const spanX = Math.max(step * 2, padXMax - padXMin);
    const spanY = Math.max(step * 2, padYMax - padYMin);

    const gridW = Math.max(260, Number(props.w ?? props.width ?? 460));
    const gridH = Math.max(260, Number(props.h ?? props.height ?? 460));
    const margin = 12;
    const innerW = gridW - margin * 2;
    const innerH = gridH - margin * 2;

    const mapX = (mx: number) => margin + ((mx - padXMin) / spanX) * innerW;
    const mapY = (my: number) => margin + ((padYMax - my) / spanY) * innerH;

    // Generate grid ticks at `step` intervals (cap total lines <= 80 for crisp performance)
    const rawCountX = Math.round(spanX / step);
    const rawCountY = Math.round(spanY / step);
    const effectiveStepX = rawCountX > 60 ? Math.ceil(spanX / 40) : step;
    const effectiveStepY = rawCountY > 60 ? Math.ceil(spanY / 40) : step;

    const cleanXTicks: number[] = [];
    for (
      let v = Math.ceil(padXMin / effectiveStepX) * effectiveStepX;
      v <= padXMax + 1e-6;
      v = Math.round((v + effectiveStepX) * 1000) / 1000
    ) {
      cleanXTicks.push(v);
    }
    const cleanYTicks: number[] = [];
    for (
      let v = Math.ceil(padYMin / effectiveStepY) * effectiveStepY;
      v <= padYMax + 1e-6;
      v = Math.round((v + effectiveStepY) * 1000) / 1000
    ) {
      cleanYTicks.push(v);
    }

    // Thin labels automatically if ticks are dense (< 18px apart)
    const pxPerXTick = innerW / Math.max(1, cleanXTicks.length - 1);
    const pxPerYTick = innerH / Math.max(1, cleanYTicks.length - 1);
    const xLabelEvery = pxPerXTick < 15 ? Math.ceil(22 / Math.max(1, pxPerXTick)) : 1;
    const yLabelEvery = pxPerYTick < 15 ? Math.ceil(20 / Math.max(1, pxPerYTick)) : 1;

    const xAxisY = Math.max(margin, Math.min(margin + innerH, mapY(0)));
    const yAxisX = Math.max(margin, Math.min(margin + innerW, mapX(0)));

    const applyRange = (nxMin: number, nxMax: number, nyMin: number, nyMax: number, nStep: number) => {
      if (!Number.isFinite(nxMin) || !Number.isFinite(nxMax) || nxMax <= nxMin) return;
      if (!Number.isFinite(nyMin) || !Number.isFinite(nyMax) || nyMax <= nyMin) return;
      const safeStep = Number.isFinite(nStep) && nStep > 0 ? nStep : 1;
      setDraftXMin(String(nxMin));
      setDraftXMax(String(nxMax));
      setDraftYMin(String(nyMin));
      setDraftYMax(String(nyMax));
      setDraftStep(String(safeStep));
      onUpdateProps?.({
        xRange: [nxMin, nxMax],
        yRange: [nyMin, nyMax],
        gridStep: safeStep,
      });
    };

    const handleCleanSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
      if (draggingEntityId) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * gridW;
      const sy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * gridH;
      let mx = padXMin + ((sx - margin) / innerW) * spanX;
      let my = padYMax - ((sy - margin) / innerH) * spanY;
      mx = Math.round(mx / effectiveStepX) * effectiveStepX;
      my = Math.round(my / effectiveStepY) * effectiveStepY;
      mx = Math.round(mx * 100) / 100;
      my = Math.round(my * 100) / 100;
      if (mx < xMin || mx > xMax || my < yMin || my > yMax) return;
      // Avoid creating duplicate point right on top of an existing point
      const existing = entities.find(
        (en) => en.coords[0] && Math.abs(en.coords[0][0] - mx) < 1e-3 && Math.abs(en.coords[0][1] - my) < 1e-3,
      );
      if (existing) return;
      const usedLabels = new Set(entities.map((en) => en.label));
      const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      const nextLbl = alphabet.split("").find((ch) => !usedLabels.has(ch)) ?? `P${entities.length + 1}`;
      onUpdateProps?.({
        entities: [
          ...entities,
          { id: `pt-${Date.now()}`, type: "point", label: nextLbl, coords: [[mx, my]], color: "#2563EB" },
        ],
      });
    };

    const startCleanPointDrag = (e: React.PointerEvent, entityId: string) => {
      e.stopPropagation();
      setDraggingEntityId(entityId);
      const svgEl = svgRef.current;
      const onMove = (ev: PointerEvent) => {
        if (!svgEl) return;
        const rect = svgEl.getBoundingClientRect();
        const sx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * gridW;
        const sy = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * gridH;
        let mx = padXMin + ((sx - margin) / innerW) * spanX;
        let my = padYMax - ((sy - margin) / innerH) * spanY;
        const snapUnit = ev.shiftKey ? effectiveStepX / 2 : effectiveStepX;
        const snapUnitY = ev.shiftKey ? effectiveStepY / 2 : effectiveStepY;
        mx = Math.round(mx / snapUnit) * snapUnit;
        my = Math.round(my / snapUnitY) * snapUnitY;
        mx = Math.max(xMin, Math.min(xMax, Math.round(mx * 100) / 100));
        my = Math.max(yMin, Math.min(yMax, Math.round(my * 100) / 100));
        onUpdateProps?.({
          entities: entities.map((en) =>
            en.id === entityId ? { ...en, coords: [[mx, my]] as [number, number][] } : en,
          ),
        });
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        setTimeout(() => setDraggingEntityId(null), 50);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    };

    const deleteCleanPoint = (entityId: string) => {
      onUpdateProps?.({
        entities: entities.filter((en) => en.id !== entityId),
      });
    };

    const handleAddTypedPoint = () => {
      const px = Number(draftPtX);
      const py = Number(draftPtY);
      if (!Number.isFinite(px) || !Number.isFinite(py)) return;
      // Auto-expand axis range if typed coordinate is outside current range!
      const nextXMin = Math.min(xMin, Math.floor(px));
      const nextXMax = Math.max(xMax, Math.ceil(px));
      const nextYMin = Math.min(yMin, Math.floor(py));
      const nextYMax = Math.max(yMax, Math.ceil(py));
      const usedLabels = new Set(entities.map((en) => en.label));
      const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      const nextLbl = alphabet.split("").find((ch) => !usedLabels.has(ch)) ?? `P${entities.length + 1}`;
      onUpdateProps?.({
        xRange: [nextXMin, nextXMax],
        yRange: [nextYMin, nextYMax],
        entities: [
          ...entities,
          { id: `pt-${Date.now()}`, type: "point", label: nextLbl, coords: [[px, py]], color: "#2563EB" },
        ],
      });
      setDraftPtX("");
      setDraftPtY("");
    };

    return (
      <div
        ref={rootRef}
        data-testid={`cartesian-widget-${id}`}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect?.(e);
        }}
        style={{ width: gridW, height: gridH }}
        className={`group relative bg-white select-none transition ${
          selected ? "ring-1 ring-dashed ring-blue-400/80" : ""
        }`}
      >
        {/* Discreet Floating Control Pill — anchored BELOW grid so it NEVER collides with top SelectionToolbar! */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`absolute -bottom-10 left-0 right-0 z-30 mx-auto flex w-max items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-slate-600 shadow-lg backdrop-blur-sm transition ${
            selected || showAxisConfig
              ? "opacity-100"
              : "opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto"
          }`}
        >
          {onMovePosition && (
            <button
              type="button"
              onPointerDown={handleWidgetDrag}
              title="Geser Kartesius"
              className="cursor-grab px-1 text-slate-700 hover:text-blue-600 active:cursor-grabbing"
            >
              ✥
            </button>
          )}
          {(
            [
              ["±5", -5, 5, -5, 5, 1],
              ["±10", -10, 10, -10, 10, 1],
              ["±20", -20, 20, -20, 20, 2],
              ["K1", 0, 10, 0, 10, 1],
            ] as const
          ).map(([lbl, a, b, c, d, st]) => (
            <button
              key={lbl}
              type="button"
              onClick={() => applyRange(a, b, c, d, st)}
              className={`rounded px-1.5 py-0.5 transition ${
                xMin === a && xMax === b && yMin === c && yMax === d
                  ? "bg-blue-600 text-white"
                  : "hover:bg-slate-100"
              }`}
            >
              {lbl}
            </button>
          ))}
          <button
            type="button"
            data-testid={`cartesian-axis-config-btn-${id}`}
            onClick={() => {
              setDraftXMin(String(xMin));
              setDraftXMax(String(xMax));
              setDraftYMin(String(yMin));
              setDraftYMax(String(yMax));
              setDraftStep(String(step));
              setShowAxisConfig((v) => !v);
            }}
            className={`rounded px-1.5 py-0.5 ${
              showAxisConfig ? "bg-indigo-600 text-white" : "text-indigo-700 hover:bg-indigo-50"
            }`}
          >
            Atur Sumbu
          </button>
          <button
            type="button"
            title="Perkecil Grid"
            onClick={() => {
              const next = Math.max(300, gridW - 60);
              onUpdateProps?.({ w: next, h: next, width: next, height: next });
            }}
            className="rounded px-1 hover:bg-slate-100"
          >
            −
          </button>
          <button
            type="button"
            title="Perbesar Grid"
            onClick={() => {
              const next = Math.min(820, gridW + 60);
              onUpdateProps?.({ w: next, h: next, width: next, height: next });
            }}
            className="rounded px-1 hover:bg-slate-100"
          >
            +
          </button>
          {entities.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => onUpdateProps?.({ entities: entities.slice(0, -1) })}
                title="Hapus Titik Terakhir (Undo)"
                className="rounded px-1.5 py-0.5 text-slate-700 hover:bg-slate-100"
              >
                ↶
              </button>
              <button
                type="button"
                onClick={() => onUpdateProps?.({ entities: [] })}
                title="Kosongkan Semua Titik"
                className="rounded px-1.5 py-0.5 text-amber-700 hover:bg-amber-50"
              >
                Reset
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onUpdateProps?.({ cleanMode: false, w: 740, h: 470, width: 740, height: 470 })}
            title="Buka Studio Transformasi Lengkap"
            className="rounded px-1.5 py-0.5 text-blue-600 hover:bg-blue-50"
          >
            Studio
          </button>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              title="Hapus"
              className="px-1 font-bold text-slate-400 hover:text-red-600"
            >
              ×
            </button>
          )}
        </div>

        {/* Custom Axis Range & Point Input Popover */}
        {showAxisConfig && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-2 right-2 z-40 w-[235px] rounded-xl border border-slate-200 bg-white/98 p-2.5 text-[11px] text-slate-700 shadow-xl backdrop-blur-sm space-y-2"
          >
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span>Custom Koordinat Sumbu</span>
              <button
                type="button"
                onClick={() => setShowAxisConfig(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ×
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <label className="flex flex-col gap-0.5">
                <span className="text-[10px] text-slate-500">X min</span>
                <input
                  type="number"
                  value={draftXMin}
                  onChange={(e) => setDraftXMin(e.target.value)}
                  className="rounded border border-slate-200 px-1.5 py-0.5 text-xs"
                />
              </label>
              <label className="flex flex-col gap-0.5">
                <span className="text-[10px] text-slate-500">X max</span>
                <input
                  type="number"
                  value={draftXMax}
                  onChange={(e) => setDraftXMax(e.target.value)}
                  className="rounded border border-slate-200 px-1.5 py-0.5 text-xs"
                />
              </label>
              <label className="flex flex-col gap-0.5">
                <span className="text-[10px] text-slate-500">Y min</span>
                <input
                  type="number"
                  value={draftYMin}
                  onChange={(e) => setDraftYMin(e.target.value)}
                  className="rounded border border-slate-200 px-1.5 py-0.5 text-xs"
                />
              </label>
              <label className="flex flex-col gap-0.5">
                <span className="text-[10px] text-slate-500">Y max</span>
                <input
                  type="number"
                  value={draftYMax}
                  onChange={(e) => setDraftYMax(e.target.value)}
                  className="rounded border border-slate-200 px-1.5 py-0.5 text-xs"
                />
              </label>
            </div>
            <div className="flex items-end gap-1.5">
              <label className="flex flex-1 flex-col gap-0.5">
                <span className="text-[10px] text-slate-500">Skala / Step</span>
                <input
                  type="number"
                  step="any"
                  min="0.1"
                  value={draftStep}
                  onChange={(e) => setDraftStep(e.target.value)}
                  className="rounded border border-slate-200 px-1.5 py-0.5 text-xs"
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  applyRange(
                    Number(draftXMin),
                    Number(draftXMax),
                    Number(draftYMin),
                    Number(draftYMax),
                    Number(draftStep),
                  )
                }
                className="rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700"
              >
                Terapkan
              </button>
            </div>

            <div className="border-t border-slate-100 pt-1.5 space-y-1">
              <div className="text-[10px] font-semibold text-slate-500">Tambah Titik Custom (x, y)</div>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step="any"
                  placeholder="x"
                  value={draftPtX}
                  onChange={(e) => setDraftPtX(e.target.value)}
                  className="w-16 rounded border border-slate-200 px-1.5 py-0.5 text-xs"
                />
                <input
                  type="number"
                  step="any"
                  placeholder="y"
                  value={draftPtY}
                  onChange={(e) => setDraftPtY(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddTypedPoint();
                  }}
                  className="w-16 rounded border border-slate-200 px-1.5 py-0.5 text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddTypedPoint}
                  className="flex-1 rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-slate-800"
                >
                  + Titik
                </button>
              </div>
              {entities.length > 0 && (
                <div className="max-h-28 overflow-y-auto pt-1 space-y-1 border-t border-slate-100">
                  <div className="text-[10px] text-slate-400">
                    Geser titik di grid · Klik ganda untuk hapus
                  </div>
                  {entities.map((en) => {
                    const pt = en.coords[0];
                    if (!pt) return null;
                    return (
                      <div key={en.id} className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="font-bold text-blue-700 w-4">{en.label}</span>
                        <input
                          type="number"
                          step="any"
                          value={pt[0]}
                          onChange={(e) => {
                            const nx = Number(e.target.value);
                            if (!Number.isFinite(nx)) return;
                            onUpdateProps?.({
                              entities: entities.map((item) =>
                                item.id === en.id ? { ...item, coords: [[nx, pt[1]]] } : item,
                              ),
                            });
                          }}
                          className="w-14 rounded border border-slate-200 px-1 py-0.5 text-[10px]"
                        />
                        <input
                          type="number"
                          step="any"
                          value={pt[1]}
                          onChange={(e) => {
                            const ny = Number(e.target.value);
                            if (!Number.isFinite(ny)) return;
                            onUpdateProps?.({
                              entities: entities.map((item) =>
                                item.id === en.id ? { ...item, coords: [[pt[0], ny]] } : item,
                              ),
                            });
                          }}
                          className="w-14 rounded border border-slate-200 px-1 py-0.5 text-[10px]"
                        />
                        <button
                          type="button"
                          onClick={() => deleteCleanPoint(en.id)}
                          title={`Hapus titik ${en.label}`}
                          className="rounded px-1 font-bold text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Crisp Textbook Cartesian SVG */}
        <svg
          ref={svgRef}
          width={gridW}
          height={gridH}
          viewBox={`0 0 ${gridW} ${gridH}`}
          onClick={handleCleanSvgClick}
          className="block h-full w-full cursor-crosshair"
        >
          <defs>
            <marker
              id={`cart-arrow-${id}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.2 L 9 5 L 0 8.8 L 2.2 5 Z" fill="#0f172a" />
            </marker>
          </defs>

          {/* Outer border */}
          <rect
            x={margin}
            y={margin}
            width={innerW}
            height={innerH}
            fill="#ffffff"
            stroke="#b8d9e6"
            strokeWidth={1.1}
          />

          {/* Vertical light-cyan grid lines */}
          {cleanXTicks.map((vx) => {
            const px = mapX(vx);
            return (
              <line
                key={`gx-${vx}`}
                x1={px}
                y1={margin}
                x2={px}
                y2={margin + innerH}
                stroke="#cde4ee"
                strokeWidth={1}
              />
            );
          })}

          {/* Horizontal light-cyan grid lines */}
          {cleanYTicks.map((vy) => {
            const py = mapY(vy);
            return (
              <line
                key={`gy-${vy}`}
                x1={margin}
                y1={py}
                x2={margin + innerW}
                y2={py}
                stroke="#cde4ee"
                strokeWidth={1}
              />
            );
          })}

          {/* Main Black X-Axis with Arrowhead */}
          <line
            x1={margin}
            y1={xAxisY}
            x2={margin + innerW}
            y2={xAxisY}
            stroke="#0f172a"
            strokeWidth={1.7}
            markerEnd={`url(#cart-arrow-${id})`}
          />

          {/* Main Black Y-Axis with Arrowhead */}
          <line
            x1={yAxisX}
            y1={margin + innerH}
            x2={yAxisX}
            y2={margin}
            stroke="#0f172a"
            strokeWidth={1.7}
            markerEnd={`url(#cart-arrow-${id})`}
          />

          {/* Axis Labels X & Y */}
          <text
            x={margin + innerW - 10}
            y={xAxisY - 9}
            textAnchor="middle"
            fontSize={13}
            fontWeight={800}
            fill="#0f172a"
          >
            X
          </text>
          <text
            x={yAxisX + 12}
            y={margin + 14}
            textAnchor="middle"
            fontSize={13}
            fontWeight={800}
            fill="#0f172a"
          >
            Y
          </text>

          {/* X-Axis Tick Marks & Crisp Numbers */}
          {cleanXTicks.map((vx, idx) => {
            if (Math.abs(vx) < 1e-6 || vx < xMin - 1e-6 || vx > xMax + 1e-6) return null;
            const px = mapX(vx);
            const showLabel = idx % xLabelEvery === 0;
            return (
              <g key={`tx-${vx}`}>
                <line
                  x1={px}
                  y1={xAxisY - 3.5}
                  x2={px}
                  y2={xAxisY + 3.5}
                  stroke="#0f172a"
                  strokeWidth={1.2}
                />
                {showLabel && (
                  <text
                    x={px}
                    y={xAxisY + 13}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontWeight={600}
                    fill="#0f172a"
                  >
                    {vx}
                  </text>
                )}
              </g>
            );
          })}

          {/* Y-Axis Tick Marks & Crisp Numbers */}
          {cleanYTicks.map((vy, idx) => {
            if (Math.abs(vy) < 1e-6 || vy < yMin - 1e-6 || vy > yMax + 1e-6) return null;
            const py = mapY(vy);
            const showLabel = idx % yLabelEvery === 0;
            return (
              <g key={`ty-${vy}`}>
                <line
                  x1={yAxisX - 3.5}
                  y1={py}
                  x2={yAxisX + 3.5}
                  y2={py}
                  stroke="#0f172a"
                  strokeWidth={1.2}
                />
                {showLabel && (
                  <text
                    x={yAxisX - 7}
                    y={py + 3}
                    textAnchor="end"
                    fontSize={9.5}
                    fontWeight={600}
                    fill="#0f172a"
                  >
                    {vy}
                  </text>
                )}
              </g>
            );
          })}

          {/* User-Plotted Points (draggable to fix position, double-click or right-click to delete!) */}
          {entities.map((en) => {
            const pt = en.coords[0];
            if (!pt) return null;
            const cx = mapX(pt[0]);
            const cy = mapY(pt[1]);
            return (
              <g
                key={en.id}
                onPointerDown={(e) => startCleanPointDrag(e, en.id)}
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  deleteCleanPoint(en.id);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  deleteCleanPoint(en.id);
                }}
                className="cursor-grab active:cursor-grabbing"
              >
                <line
                  x1={cx}
                  y1={cy}
                  x2={cx}
                  y2={xAxisY}
                  stroke="#94a3b8"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                  style={{ pointerEvents: "none" }}
                />
                <line
                  x1={cx}
                  y1={cy}
                  x2={yAxisX}
                  y2={cy}
                  stroke="#94a3b8"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                  style={{ pointerEvents: "none" }}
                />
                {/* Larger transparent hit target for effortless dragging */}
                <circle cx={cx} cy={cy} r={11} fill="transparent" />
                <circle
                  cx={cx}
                  cy={cy}
                  r={5}
                  fill={en.color || "#2563EB"}
                  stroke="#ffffff"
                  strokeWidth={1.6}
                />
                <title>{`${en.label}(${pt[0]}, ${pt[1]}) — Seret untuk pindahkan · Klik ganda / klik kanan untuk hapus`}</title>
                <text
                  x={cx + 8}
                  y={cy - 6}
                  fontSize={10.5}
                  fontWeight={700}
                  fill="#1e3a8a"
                  style={{ pointerEvents: "none" }}
                >
                  {en.label}({pt[0]}, {pt[1]})
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      data-testid={`cartesian-widget-${id}`}
      onPointerDown={(e) => {
        e.stopPropagation();
        onSelect?.(e);
      }}
      className={`flex h-full w-full flex-col overflow-hidden rounded-[10px] border bg-white text-slate-900 select-none ${
        selected ? "border-blue-500 ring-1 ring-blue-300" : "border-slate-200"
      }`}
    >
      {/* Clean Top Bar */}
      <div
        onPointerDown={handleWidgetDrag}
        className="flex cursor-grab items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-3 py-1.5 active:cursor-grabbing"
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-900">📐 Studio Kartesius & Transformasi</span>
          <div className="flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
            {(
              [
                ["reflect", "Refleksi"],
                ["rotate", "Rotasi"],
                ["compose_rotate", "Komposisi"],
                ["translate", "Translasi"],
                ["dilate", "Dilatasi"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                data-testid={`cartesian-mode-${k}`}
                onClick={() => setTransformMode(k)}
                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                  activeMode === k
                    ? "bg-blue-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1.5" onPointerDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setConnectPolygon((v) => !v)}
            className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
              connectPolygon ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-500"
            }`}
          >
            Poligon
          </button>
          <button
            type="button"
            onClick={() => onUpdateProps?.({ cleanMode: true, w: 460, h: 460, width: 460, height: 460 })}
            className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-blue-600 hover:bg-blue-50"
          >
            Kosongan
          </button>
          <button
            type="button"
            onClick={() => onUpdateProps?.({ entities: [] })}
            className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-100"
          >
            Bersih
          </button>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label="Tutup Kartesius"
              className="flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Parameter Strip */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-white px-3 py-1.5 text-[11px]"
      >
        {activeMode === "reflect" && primaryOp?.kind === "reflect" && (
          <>
            <span className="font-semibold text-slate-500">Cermin:</span>
            <select
              value={primaryOp.axis}
              onChange={(e) =>
                onUpdateProps?.({
                  transforms: [{ kind: "reflect", axis: e.target.value as typeof primaryOp.axis, k: primaryOp.k ?? 2 }],
                })
              }
              className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold"
            >
              <option value="y">Sumbu Y (x = 0)</option>
              <option value="x">Sumbu X (y = 0)</option>
              <option value="origin">Titik Asal O(0,0)</option>
              <option value="y=x">Garis y = x</option>
              <option value="y=-x">Garis y = -x</option>
              <option value="x=k">Garis x = k</option>
              <option value="y=h">Garis y = h</option>
            </select>
            {(primaryOp.axis === "x=k" || primaryOp.axis === "y=h") && (
              <label className="flex items-center gap-1">
                <span>{primaryOp.axis === "x=k" ? "k =" : "h ="}</span>
                <input
                  type="number"
                  value={primaryOp.k ?? 2}
                  onChange={(e) =>
                    onUpdateProps?.({
                      transforms: [{ ...primaryOp, k: Number(e.target.value) || 0 }],
                    })
                  }
                  className="w-12 rounded border border-slate-200 px-1 py-0.5 text-center font-mono"
                />
              </label>
            )}
          </>
        )}

        {activeMode === "translate" && primaryOp?.kind === "translate" && (
          <>
            <span className="font-semibold text-slate-500">Vektor T(a, b):</span>
            <label className="flex items-center gap-1">
              <span>a=</span>
              <input
                type="number"
                value={primaryOp.dx}
                onChange={(e) => onUpdateProps?.({ transforms: [{ ...primaryOp, dx: Number(e.target.value) || 0 }] })}
                className="w-12 rounded border border-slate-200 px-1 py-0.5 text-center font-mono"
              />
            </label>
            <label className="flex items-center gap-1">
              <span>b=</span>
              <input
                type="number"
                value={primaryOp.dy}
                onChange={(e) => onUpdateProps?.({ transforms: [{ ...primaryOp, dy: Number(e.target.value) || 0 }] })}
                className="w-12 rounded border border-slate-200 px-1 py-0.5 text-center font-mono"
              />
            </label>
          </>
        )}

        {(activeMode === "rotate" || activeMode === "compose_rotate") && primaryOp?.kind === "rotate" && (
          <>
            <span className="font-semibold text-slate-500">Pusat P:</span>
            <input
              type="number"
              value={primaryOp.center[0]}
              onChange={(e) => {
                const px = Number(e.target.value) || 0;
                onUpdateProps?.({
                  transforms: transforms.map((tr) =>
                    tr.kind === "rotate" ? { ...tr, center: [px, tr.center[1]] } : tr,
                  ),
                });
              }}
              className="w-10 rounded border border-slate-200 px-1 py-0.5 text-center font-mono"
            />
            <input
              type="number"
              value={primaryOp.center[1]}
              onChange={(e) => {
                const py = Number(e.target.value) || 0;
                onUpdateProps?.({
                  transforms: transforms.map((tr) =>
                    tr.kind === "rotate" ? { ...tr, center: [tr.center[0], py] } : tr,
                  ),
                });
              }}
              className="w-10 rounded border border-slate-200 px-1 py-0.5 text-center font-mono"
            />
            <label className="flex items-center gap-1">
              <span>α=</span>
              <select
                value={primaryOp.angleDeg}
                onChange={(e) => {
                  const deg = Number(e.target.value);
                  const next = [...transforms];
                  next[0] = { ...primaryOp, angleDeg: deg };
                  onUpdateProps?.({ transforms: next });
                }}
                className="rounded border border-slate-200 bg-white px-1 py-0.5 font-mono"
              >
                {[-270, -180, -90, -60, -45, -30, 30, 45, 60, 90, 120, 180, 270].map((d) => (
                  <option key={d} value={d}>{d}°</option>
                ))}
              </select>
            </label>
            {activeMode === "compose_rotate" && transforms[1]?.kind === "rotate" && (
              <label className="flex items-center gap-1">
                <span>β=</span>
                <select
                  value={transforms[1].angleDeg}
                  onChange={(e) => {
                    const deg = Number(e.target.value);
                    const next = [...transforms];
                    next[1] = { ...(transforms[1] as Extract<TransformOp, { kind: "rotate" }>), angleDeg: deg };
                    onUpdateProps?.({ transforms: next });
                  }}
                  className="rounded border border-slate-200 bg-white px-1 py-0.5 font-mono"
                >
                  {[-180, -90, -45, 30, 45, 60, 90, 180].map((d) => (
                    <option key={d} value={d}>{d}°</option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}

        {activeMode === "dilate" && primaryOp?.kind === "dilate" && (
          <>
            <span className="font-semibold text-slate-500">Faktor Skala k:</span>
            <input
              type="number"
              step={0.5}
              value={primaryOp.scale}
              onChange={(e) =>
                onUpdateProps?.({ transforms: [{ ...primaryOp, scale: Number(e.target.value) || 1 }] })
              }
              className="w-14 rounded border border-slate-200 px-1 py-0.5 text-center font-mono"
            />
          </>
        )}

        <label className="ml-auto flex items-center gap-1.5 text-[10px] text-slate-500">
          <span>Animasi</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={animT}
            onChange={(e) => onUpdateProps?.({ animationT: Number(e.target.value) })}
            className="w-16 accent-blue-600"
          />
          <span className="w-7 font-mono text-slate-700">{Math.round(animT * 100)}%</span>
        </label>
      </div>

      {/* Main Split: Left = Interactive Cartesian SVG | Right = Side Table & Matrix Card */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="flex flex-1 items-center justify-center border-r border-slate-100 p-1.5">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            onClick={handleGridClick}
            className="h-full w-full cursor-crosshair"
          >
            {/* Minor Grid Lines */}
            {xTicks.map((x) => (
              <line
                key={`gx-${x}`}
                x1={toSvgX(x)}
                y1={PAD}
                x2={toSvgX(x)}
                y2={SVG_H - PAD}
                stroke={x === 0 ? "#0F172A" : "#E2E8F0"}
                strokeWidth={x === 0 ? 1.5 : 0.8}
              />
            ))}
            {yTicks.map((y) => (
              <line
                key={`gy-${y}`}
                x1={PAD}
                y1={toSvgY(y)}
                x2={SVG_W - PAD}
                y2={toSvgY(y)}
                stroke={y === 0 ? "#0F172A" : "#E2E8F0"}
                strokeWidth={y === 0 ? 1.5 : 0.8}
              />
            ))}

            {/* Axis Tick Labels */}
            {xTicks.filter((x) => x !== 0).map((x) => (
              <text key={`tx-${x}`} x={toSvgX(x)} y={toSvgY(0) + 12} textAnchor="middle" fontSize="9" fill="#64748B">
                {x}
              </text>
            ))}
            {yTicks.filter((y) => y !== 0).map((y) => (
              <text key={`ty-${y}`} x={toSvgX(0) - 8} y={toSvgY(y) + 3} textAnchor="end" fontSize="9" fill="#64748B">
                {y}
              </text>
            ))}
            <text x={SVG_W - PAD + 8} y={toSvgY(0) + 3} fontSize="11" fontWeight="700" fill="#0F172A">x</text>
            <text x={toSvgX(0) + 6} y={PAD - 6} fontSize="11" fontWeight="700" fill="#0F172A">y</text>

            {/* Reflection Mirror Line (Bold Rose-Red) */}
            {mirrorLine && (
              <g>
                <line
                  x1={mirrorLine.x1}
                  y1={mirrorLine.y1}
                  x2={mirrorLine.x2}
                  y2={mirrorLine.y2}
                  stroke="#E11D48"
                  strokeWidth="2.2"
                  strokeDasharray="6 3"
                />
                <text x={mirrorLine.x2 - 4} y={mirrorLine.y2 + 12} textAnchor="end" fontSize="9.5" fontWeight="700" fill="#E11D48">
                  {mirrorLine.label}
                </text>
              </g>
            )}

            {/* Rotation / Dilation Center P */}
            {(primaryOp?.kind === "rotate" || primaryOp?.kind === "dilate") && (
              <g>
                <circle
                  cx={toSvgX(primaryOp.center[0])}
                  cy={toSvgY(primaryOp.center[1])}
                  r="4"
                  fill="#0F172A"
                />
                <text
                  x={toSvgX(primaryOp.center[0]) + 6}
                  y={toSvgY(primaryOp.center[1]) - 6}
                  fontSize="10"
                  fontWeight="700"
                  fill="#0F172A"
                >
                  {primaryOp.center[0] === 0 && primaryOp.center[1] === 0 ? "O" : "P"}
                </text>
              </g>
            )}

            {/* Optional Polygon Fill for Original (Blue) & Final Image (Rose-Red) */}
            {connectPolygon && chain.traces.length >= 3 && (
              <>
                <polygon
                  points={chain.traces
                    .map((tr) => `${toSvgX(tr.stages[0].coords[0][0])},${toSvgY(tr.stages[0].coords[0][1])}`)
                    .join(" ")}
                  fill="rgba(37, 99, 235, 0.10)"
                  stroke="#2563EB"
                  strokeWidth="1.6"
                />
                {transforms.length > 0 && (
                  <polygon
                    points={chain.traces
                      .map((tr) => {
                        const last = tr.stages[tr.stages.length - 1];
                        return `${toSvgX(last.displayCoords[0][0])},${toSvgY(last.displayCoords[0][1])}`;
                      })
                      .join(" ")}
                    fill="rgba(225, 29, 72, 0.10)"
                    stroke="#E11D48"
                    strokeWidth="1.6"
                  />
                )}
              </>
            )}

            {/* Green Dashed Connectors / Rotation Arcs / Dilation Rays */}
            {props.showConnectorGuides !== false &&
              chain.traces.map((tr) => {
                const orig = tr.stages[0].coords[0];
                return tr.stages.slice(1).map((st, si) => {
                  const prev = tr.stages[si].coords[0];
                  const curr = st.displayCoords[0];
                  const op = transforms[si];
                  if (op?.kind === "rotate") {
                    const arc = buildArcPath(op.center, prev, op.angleDeg * animT);
                    return (
                      <g key={`guide-${tr.entityId}-${si}`}>
                        <line
                          x1={toSvgX(op.center[0])}
                          y1={toSvgY(op.center[1])}
                          x2={toSvgX(prev[0])}
                          y2={toSvgY(prev[1])}
                          stroke="#94A3B8"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                        <line
                          x1={toSvgX(op.center[0])}
                          y1={toSvgY(op.center[1])}
                          x2={toSvgX(curr[0])}
                          y2={toSvgY(curr[1])}
                          stroke="#94A3B8"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                        {arc && <path d={arc} fill="none" stroke="#16A34A" strokeWidth="1.5" strokeDasharray="4 3" />}
                      </g>
                    );
                  }
                  if (op?.kind === "dilate") {
                    return (
                      <line
                        key={`ray-${tr.entityId}-${si}`}
                        x1={toSvgX(op.center[0])}
                        y1={toSvgY(op.center[1])}
                        x2={toSvgX(curr[0])}
                        y2={toSvgY(curr[1])}
                        stroke="#16A34A"
                        strokeWidth="1.2"
                        strokeDasharray="4 3"
                      />
                    );
                  }
                  return (
                    <line
                      key={`conn-${tr.entityId}-${si}`}
                      x1={toSvgX(orig[0])}
                      y1={toSvgY(orig[1])}
                      x2={toSvgX(curr[0])}
                      y2={toSvgY(curr[1])}
                      stroke="#16A34A"
                      strokeWidth="1.3"
                      strokeDasharray="4 4"
                    />
                  );
                });
              })}

            {/* Render Original Points (Draggable Blue) & Image Points (Rose-Red) */}
            {chain.traces.map((tr) => {
              const orig = tr.stages[0].coords[0];
              const ox = toSvgX(orig[0]);
              const oy = toSvgY(orig[1]);
              return (
                <g key={tr.entityId}>
                  {/* Original Blue Point */}
                  <circle
                    data-point-id={tr.entityId}
                    cx={ox}
                    cy={oy}
                    r="5.5"
                    fill="#2563EB"
                    stroke="#FFFFFF"
                    strokeWidth="1.6"
                    className="cursor-grab active:cursor-grabbing"
                    onPointerDown={(e) => startPointDrag(e, tr.entityId)}
                  />
                  <text x={ox + 7} y={oy - 6} fontSize="10.5" fontWeight="700" fill="#2563EB">
                    {tr.baseLabel}{fmtPt(orig)}
                  </text>

                  {/* Transformed Image Points (A', A'') */}
                  {tr.stages.slice(1).map((st, si) => {
                    const pt = st.displayCoords[0];
                    const ix = toSvgX(pt[0]);
                    const iy = toSvgY(pt[1]);
                    const isFinal = si === tr.stages.length - 2;
                    return (
                      <g key={`img-${tr.entityId}-${si}`}>
                        <circle
                          cx={ix}
                          cy={iy}
                          r={isFinal ? 5 : 4}
                          fill={isFinal ? "#E11D48" : "#F43F5E"}
                          stroke="#FFFFFF"
                          strokeWidth="1.4"
                        />
                        <text x={ix + 7} y={iy + 12} fontSize="10" fontWeight="700" fill="#E11D48">
                          {st.stageLabel}{fmtPt(st.coords[0])}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Clean Right Panel: Objek | Bayangan Table + Matrix Derivation */}
        {(props.showSideTable !== false || props.showMatrixCard !== false) && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="flex w-[265px] shrink-0 flex-col gap-2 overflow-y-auto bg-slate-50/40 p-2.5 text-[11px]"
          >
            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-bold text-slate-900">{chain.derivation.title}</span>
                {onSendToMathBlock && (
                  <button
                    type="button"
                    onClick={() =>
                      onSendToMathBlock(
                        [chain.derivation.ruleLatex, chain.derivation.matrixLatex, ...chain.derivation.stepsLatex]
                          .filter(Boolean)
                          .join(" \\\\ "),
                      )
                    }
                    className="rounded bg-blue-50 px-1.5 py-0.5 text-[9.5px] font-bold text-blue-700 hover:bg-blue-600 hover:text-white"
                  >
                    + Papan
                  </button>
                )}
              </div>
              <div
                className="overflow-x-auto text-[11px] text-slate-800"
                dangerouslySetInnerHTML={{ __html: renderLatex(chain.derivation.ruleLatex) }}
              />
              {chain.derivation.matrixLatex && (
                <div
                  className="mt-1.5 overflow-x-auto border-t border-slate-100 pt-1.5 text-[10.5px] text-slate-900"
                  dangerouslySetInnerHTML={{ __html: renderLatex(chain.derivation.matrixLatex) }}
                />
              )}
              <div className="mt-1.5 space-y-1 border-t border-slate-100 pt-1.5">
                {chain.derivation.stepsLatex.map((st, i) => (
                  <div
                    key={i}
                    className="overflow-x-auto text-[10.5px] text-slate-800"
                    dangerouslySetInnerHTML={{ __html: renderLatex(st) }}
                  />
                ))}
              </div>
            </div>

            {/* Objek | Bayangan Table */}
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              <table className="w-full text-left text-[10.5px]">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-2 py-1 font-bold">Objek</th>
                    <th className="px-2 py-1 font-bold text-rose-600">Bayangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {chain.tableRows.map((row) => {
                    const lastImg = row.images[row.images.length - 1];
                    return (
                      <tr key={row.pointLabel}>
                        <td className="px-2 py-1 font-semibold text-blue-700">
                          {row.pointLabel}{fmtPt(row.original)}
                        </td>
                        <td className="px-2 py-1 font-semibold text-rose-600">
                          {lastImg ? `${lastImg.label}${fmtPt(lastImg.coord)}` : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="text-[10px] text-slate-400">
              Klik grid untuk tambah titik · Seret titik biru untuk ubah koordinat real-time.
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
