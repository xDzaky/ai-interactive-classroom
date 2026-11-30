/**
 * DistanceDerivationCard.tsx — V11 "Always-Beside" Interactive Distance & All-About-Cube Card
 *
 * Features:
 * - Tab 1: "Jarak Dimensi Tiga" (Titik-ke-Titik, Titik-ke-Garis Teknik Luas Segitiga \cancel{1/2}, Titik-ke-Bidang)
 *   - Built-in crisp interactive 3D-projected SVG diagram showing the exact red distance segment,
 *     helper right-triangle (ΔABC, ΔACG, ΔABE), 90° marker, foot point O, and highlighted target plane!
 *   - Quick chips for classic textbook queries (A→C, A→G, A→BE, A→BCGF, A→DCGH, A→BDHF, A→BDE)
 *   - Multi-Query Stack: stack 2–3 measurements in 1 comparison card!
 *   - Toggle Simbolik (a) <-> Angka (cm) + Step-by-Step Reveal + Kirim ke Blok Rumus
 * - Tab 2: "Materi Kubus (16 Topik)" powered by CubeStudyPanel
 */
import React, { useMemo, useRef, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import type { DistanceCardProps, DistanceCardQueryItem } from "@ai-classroom/whiteboard-core";
import {
  getCubeExtendedAnchors,
  createRatioAnchor,
  solveGeometryDistance,
  type AnchorRef,
  type CubeTopicId,
  type DistanceDerivationResult,
  type DistanceQuery,
  type Vec3,
} from "@ai-classroom/math-core";
import { CubeStudyPanel } from "./CubeStudyPanel";
import { GeometryEncyclopediaDrawer } from "./GeometryEncyclopediaDrawer";

export interface DistanceDerivationCardProps {
  id: string;
  cardProps: DistanceCardProps;
  selected?: boolean;
  onSelect?: (e?: React.PointerEvent) => void;
  onUpdateProps?: (patch: Partial<DistanceCardProps>) => void;
  onMovePosition?: (dx: number, dy: number) => void;
  onDelete?: () => void;
  onSendToMathBlock?: (latex: string) => void;
}

const ANCHORS = getCubeExtendedAnchors();

const PLANE_PRESETS: Record<string, string[]> = {
  BCGF: ["B", "C", "G", "F"],
  DCGH: ["D", "C", "G", "H"],
  EFGH: ["E", "F", "G", "H"],
  BDHF: ["B", "D", "H", "F"],
  ACGE: ["A", "C", "G", "E"],
  BDE: ["B", "D", "E"],
  BDG: ["B", "D", "G"],
  CFH: ["C", "F", "H"],
};

const QUICK_DISTANCE_PRESETS: Array<{ label: string; item: Omit<DistanceCardQueryItem, "id"> }> = [
  { label: "A → C (Diag. Sisi)", item: { mode: "point_to_point", p1Label: "A", p2Label: "C" } },
  { label: "A → G (Diag. Ruang)", item: { mode: "point_to_point", p1Label: "A", p2Label: "G" } },
  { label: "A → M_CG (3a/2)", item: { mode: "point_to_point", p1Label: "A", p2Label: "M_CG" } },
  { label: "A → Garis BE", item: { mode: "point_to_line", p1Label: "A", lineStartLabel: "B", lineEndLabel: "E" } },
  { label: "C → Garis BE (Siku B)", item: { mode: "point_to_line", p1Label: "C", lineStartLabel: "B", lineEndLabel: "E" } },
  { label: "G → Garis BE", item: { mode: "point_to_line", p1Label: "G", lineStartLabel: "B", lineEndLabel: "E" } },
  { label: "B → Garis AG", item: { mode: "point_to_line", p1Label: "B", lineStartLabel: "A", lineEndLabel: "G" } },
  { label: "AE ↔ BD (Bersilangan)", item: { mode: "line_to_line", p1Label: "A", lineStartLabel: "A", lineEndLabel: "E", line2StartLabel: "B", line2EndLabel: "D" } },
  { label: "A → Bidang BDHF", item: { mode: "point_to_plane", p1Label: "A", planeName: "BDHF" } },
  { label: "A → Bidang BDE", item: { mode: "point_to_plane", p1Label: "A", planeName: "BDE" } },
  { label: "G → Bidang BDE", item: { mode: "point_to_plane", p1Label: "G", planeName: "BDE" } },
];

function renderLatex(tex: string): string {
  try {
    return katex.renderToString(tex, {
      throwOnError: false,
      displayMode: false,
      strict: false,
    });
  } catch {
    return tex;
  }
}

/** Oblique cabinet projection of unit cube [0..1]^3 into crisp 2D SVG coords */
function projectCubePt(v: Vec3): [number, number] {
  const ox = 56;
  const oy = 148;
  const scale = 92;
  const depthX = 36;
  const depthY = -28;
  return [
    ox + v[0] * scale + v[1] * depthX,
    oy - v[2] * scale + v[1] * depthY,
  ];
}

function resolveAnchor(label: string, ratio?: DistanceCardQueryItem["p1Ratio"]): AnchorRef {
  if (ratio && ANCHORS[ratio.u] && ANCHORS[ratio.v]) {
    return createRatioAnchor(
      ANCHORS[ratio.u],
      ANCHORS[ratio.v],
      ratio.m,
      ratio.n,
      ratio.label ?? `K(${ratio.u}${ratio.v}\\,${ratio.m}:${ratio.n})`,
    );
  }
  return ANCHORS[label] ?? ANCHORS.A;
}

function itemToQuery(item: DistanceCardQueryItem): DistanceQuery | null {
  const p1 = resolveAnchor(item.p1Label, item.p1Ratio);
  if (item.mode === "point_to_point") {
    const p2 = resolveAnchor(item.p2Label ?? "G", item.p2Ratio);
    return { mode: "point_to_point", p1, p2 };
  }
  if (item.mode === "point_to_line") {
    const u = resolveAnchor(item.lineStartLabel ?? "B");
    const v = resolveAnchor(item.lineEndLabel ?? "E");
    return { mode: "point_to_line", point: p1, lineStart: u, lineEnd: v };
  }
  if (item.mode === "line_to_line") {
    return {
      mode: "line_to_line",
      line1Start: resolveAnchor(item.lineStartLabel ?? item.p1Label ?? "A"),
      line1End: resolveAnchor(item.lineEndLabel ?? item.p2Label ?? "E"),
      line2Start: resolveAnchor(item.line2StartLabel ?? "B"),
      line2End: resolveAnchor(item.line2EndLabel ?? "D"),
    };
  }
  if (item.mode === "angle_3d") {
    const kind = item.angleKind ?? "line_line";
    const pn1 = item.planeName ?? "ABCD";
    const pn2 = item.plane2Name ?? "BDE";
    const plane1Keys = PLANE_PRESETS[pn1] ?? ["A", "B", "C", "D"];
    const plane2Keys = PLANE_PRESETS[pn2] ?? ["B", "D", "E"];
    return {
      mode: "angle_3d",
      angleKind: kind,
      line1Start: resolveAnchor(item.lineStartLabel ?? item.p1Label ?? "A"),
      line1End: resolveAnchor(item.lineEndLabel ?? item.p2Label ?? "G"),
      line2Start: resolveAnchor(item.line2StartLabel ?? "A"),
      line2End: resolveAnchor(item.line2EndLabel ?? "C"),
      plane1Vertices: plane1Keys.map((k) => ANCHORS[k] ?? ANCHORS.A),
      plane1Name: pn1,
      plane2Vertices: plane2Keys.map((k) => ANCHORS[k] ?? ANCHORS.B),
      plane2Name: pn2,
    };
  }
  const planeName = item.planeName ?? "BDHF";
  const keys = PLANE_PRESETS[planeName] ?? ["B", "D", "H", "F"];
  return {
    mode: "point_to_plane",
    point: p1,
    planeVertices: keys.map((k) => ANCHORS[k] ?? ANCHORS.B),
    planeName,
  };
}

export const DistanceDerivationCard: React.FC<DistanceDerivationCardProps> = ({
  id,
  cardProps,
  selected = false,
  onSelect,
  onUpdateProps,
  onMovePosition,
  onDelete,
  onSendToMathBlock,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [revealStep, setRevealStep] = useState<number>(-1);
  const [customMode, setCustomMode] = useState<"point_to_point" | "point_to_line" | "point_to_plane" | "line_to_line" | "angle_3d">("point_to_point");
  const [p1Sel, setP1Sel] = useState("A");
  const [p2Sel, setP2Sel] = useState("G");
  const [lineU, setLineU] = useState("B");
  const [lineV, setLineV] = useState("E");
  const [line2U, setLine2U] = useState("B");
  const [line2V, setLine2V] = useState("D");
  const [planeSel, setPlaneSel] = useState("BDHF");
  const [useRatioP1, setUseRatioP1] = useState(false);
  const [ratioU, setRatioU] = useState("E");
  const [ratioV, setRatioV] = useState("F");
  const [ratioM, setRatioM] = useState(1);
  const [ratioN, setRatioN] = useState(1);

  const edgeLength = cardProps.edgeLength ?? 6;
  const queries = cardProps.queries ?? [];

  const solvedResults: DistanceDerivationResult[] = useMemo(() => {
    const out: DistanceDerivationResult[] = [];
    for (const qItem of queries) {
      const q = itemToQuery(qItem);
      if (q) out.push(solveGeometryDistance(q, edgeLength, "a"));
    }
    return out;
  }, [queries, edgeLength]);

  const activeResult = solvedResults[solvedResults.length - 1] ?? null;

  // Smooth GPU drag preserving ViewportSyncedOverlayBox DOMMatrix
  const handleDragStart = (e: React.PointerEvent) => {
    if (!onMovePosition) return;
    e.stopPropagation();
    e.preventDefault();
    onSelect?.(e);
    if (e.shiftKey || e.ctrlKey || e.metaKey) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let dx = 0;
    let dy = 0;
    const parentEl = rootRef.current?.parentElement;
    let baseX = 0;
    let baseY = 0;
    let baseScale = 1;
    let hasMatrix = false;
    if (parentEl && typeof window !== "undefined" && typeof DOMMatrix !== "undefined") {
      const comp = window.getComputedStyle(parentEl).transform;
      if (comp && comp !== "none") {
        const m = new DOMMatrix(comp);
        baseX = m.e;
        baseY = m.f;
        baseScale = m.a || 1;
        hasMatrix = true;
      }
    }
    const prevUserSelect = typeof document !== "undefined" ? document.body.style.userSelect : "";
    if (typeof document !== "undefined") {
      document.body.style.userSelect = "none";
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
      if (typeof document !== "undefined") {
        document.body.style.userSelect = prevUserSelect;
      }
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        onMovePosition(dx, dy);
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const pushQuery = (item: Omit<DistanceCardQueryItem, "id">, replaceAll = false) => {
    const nextItem: DistanceCardQueryItem = {
      ...item,
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    setRevealStep(-1);
    onUpdateProps?.({
      queries: replaceAll ? [nextItem] : [...queries.slice(-3), nextItem],
    });
  };

  const vertexKeys = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const abstractPointOptions: Array<{ value: string; label: string }> = [
    ...vertexKeys.map((k) => ({ value: k, label: k })),
    { value: "M_AB", label: "M_AB (tengah AB)" },
    { value: "M_BC", label: "M_BC (tengah BC)" },
    { value: "M_CG", label: "M_CG (tengah CG)" },
    { value: "M_EF", label: "M_EF (tengah EF)" },
    { value: "M_FG", label: "M_FG (tengah FG)" },
    { value: "O_ABCD", label: "O_ABCD (pusat alas)" },
    { value: "O_EFGH", label: "O_EFGH (pusat tutup)" },
    { value: "O_ruang", label: "O_ruang (pusat kubus)" },
  ];

  // Cube wireframe edges for mini 3D construction diagram
  const solidEdges: Array<[string, string]> = [
    ["A", "B"], ["B", "C"], ["E", "F"], ["F", "G"], ["G", "H"], ["H", "E"],
    ["A", "E"], ["B", "F"], ["C", "G"],
  ];
  const dashedEdges: Array<[string, string]> = [
    ["A", "D"], ["D", "C"], ["D", "H"],
  ];

  // ULTRA-CLEAN BORDERLESS TEXTBOOK VIEW FOR 2D BANGUN DATAR (spawned by 📐 Analisis right beside any 2D shape!)
  if (cardProps.cleanMode && cardProps.shapeFormula2D) {
    const f2d = cardProps.shapeFormula2D;
    const contentScale = cardProps.contentScale ?? 1;
    return (
      <div
        ref={rootRef}
        data-testid={`distance-card-${id}`}
        onPointerDown={(e) => {
          if (onMovePosition && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
            handleDragStart(e);
          } else {
            e.stopPropagation();
            onSelect?.(e);
          }
        }}
        style={{
          transform: contentScale !== 1 ? `scale(${contentScale})` : undefined,
          transformOrigin: "top left",
        }}
        className={`group relative w-max max-w-[460px] cursor-grab active:cursor-grabbing rounded-xl bg-transparent px-3 py-2 text-slate-900 select-none transition ${
          selected ? "ring-1 ring-dashed ring-indigo-400/80 bg-white/55 backdrop-blur-[2px]" : ""
        }`}
      >
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`absolute -top-7 right-0 z-30 flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-slate-600 shadow-md transition ${
            selected ? "opacity-100" : "opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto"
          }`}
        >
          {onMovePosition && (
            <button
              type="button"
              onPointerDown={handleDragStart}
              title="Geser Rumus"
              className="cursor-grab px-1 text-slate-700 hover:text-indigo-600 active:cursor-grabbing"
            >
              ✥
            </button>
          )}
          <button
            type="button"
            onClick={() => onUpdateProps?.({ cleanMode: false, cardTab: "encyclopedia" })}
            title="Buka Ensiklopedia Rumus Lengkap"
            className="rounded px-1.5 py-0.5 text-indigo-600 hover:bg-indigo-50"
          >
            Ensiklopedia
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

        <div
          onPointerDown={handleDragStart}
          className="cursor-grab active:cursor-grabbing space-y-2"
        >
          <div className="flex items-baseline gap-2 text-[17px] font-semibold tracking-tight text-slate-900">
            <span className="text-slate-700">▸</span>
            <span>{f2d.title}</span>
          </div>

          <div className="pl-5 space-y-1.5">
            <div className="text-[14px] font-extrabold text-amber-800">
              {f2d.methodBadge}
            </div>
            <div className="space-y-1.5 pl-2 text-[16px] leading-relaxed text-slate-900">
              {f2d.stepsLatex.map((tex, si) => (
                <div
                  key={si}
                  dangerouslySetInnerHTML={{ __html: renderLatex(tex) }}
                />
              ))}
            </div>
            {f2d.notes && f2d.notes.length > 0 && (
              <div className="pl-2 pt-1 space-y-0.5 text-[12px] text-slate-600">
                {f2d.notes.map((n, ni) => (
                  <div key={ni}>• {n}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ULTRA-CLEAN BORDERLESS TEXTBOOK VIEW (spawned by 📐 Analisis right beside the user's drawn object!)
  if (cardProps.cleanMode && activeResult) {
    const steps = revealStep >= 0 ? activeResult.stepsLatex.slice(0, revealStep) : activeResult.stepsLatex;
    const contentScale = cardProps.contentScale ?? 1;
    return (
      <div
        ref={rootRef}
        data-testid={`distance-card-${id}`}
        onPointerDown={(e) => {
          if (onMovePosition && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
            handleDragStart(e);
          } else {
            e.stopPropagation();
            onSelect?.(e);
          }
        }}
        style={{
          transform: contentScale !== 1 ? `scale(${contentScale})` : undefined,
          transformOrigin: "top left",
        }}
        className={`group relative w-max max-w-[440px] cursor-grab active:cursor-grabbing rounded-xl bg-transparent px-3 py-2 text-slate-900 select-none transition ${
          selected ? "ring-1 ring-dashed ring-indigo-400/80 bg-white/55 backdrop-blur-[2px]" : ""
        }`}
      >
        {/* Discreet floating control pill — visible ONLY when selected or hovered */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`absolute -top-7 right-0 z-30 flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-slate-600 shadow-md transition ${
            selected ? "opacity-100" : "opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto"
          }`}
        >
          {onMovePosition && (
            <button
              type="button"
              onPointerDown={handleDragStart}
              title="Geser Rumus"
              className="cursor-grab px-1 text-slate-700 hover:text-indigo-600 active:cursor-grabbing"
            >
              ✥
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              onUpdateProps?.({
                displayMode: cardProps.displayMode === "symbolic" ? "numeric" : "symbolic",
              })
            }
            className="rounded px-1.5 py-0.5 hover:bg-slate-100"
          >
            {cardProps.displayMode === "symbolic" ? "a" : `${edgeLength}cm`}
          </button>
          <button
            type="button"
            onClick={() => onUpdateProps?.({ cleanMode: false })}
            title="Buka Mode Studio Lengkap"
            className="rounded px-1.5 py-0.5 text-indigo-600 hover:bg-indigo-50"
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

        {/* Pure Clean Textbook Layout (Left = user's object, Right = crisp title + method + steps) */}
        <div
          onPointerDown={handleDragStart}
          className="cursor-grab active:cursor-grabbing space-y-2"
        >
          <div className="flex items-baseline gap-2 text-[17px] font-semibold tracking-tight text-slate-900">
            <span className="text-slate-700">▸</span>
            <span>{activeResult.title}</span>
          </div>

          <div className="pl-5 space-y-1.5">
            <div className="text-[15px] font-extrabold text-amber-800">
              {activeResult.methodBadge}
            </div>
            <div className="space-y-1 pl-2 text-[16px] leading-relaxed text-slate-900">
              {steps.map((tex, si) => (
                <div
                  key={si}
                  dangerouslySetInnerHTML={{ __html: renderLatex(tex) }}
                />
              ))}
              {cardProps.displayMode === "numeric" && (
                <div
                  className="pt-0.5 font-bold text-indigo-800"
                  dangerouslySetInnerHTML={{
                    __html: renderLatex(`= ${activeResult.numericResultLatex}`),
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      data-testid={`distance-card-${id}`}
      onPointerDown={(e) => {
        e.stopPropagation();
        onSelect?.();
      }}
      className={`relative flex w-[450px] max-w-[95vw] flex-col rounded-2xl border bg-white/98 p-3 text-slate-800 shadow-xl select-none transition ${
        selected ? "border-indigo-400 ring-2 ring-indigo-300/60" : "border-slate-200/90"
      }`}
    >
      {/* Drag Header + Tab Switcher */}
      <div
        onPointerDown={handleDragStart}
        className="mb-2 flex cursor-grab items-center justify-between gap-2 border-b border-slate-100 pb-2 active:cursor-grabbing"
      >
        <div className="flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => onUpdateProps?.({ cardTab: "distance" })}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              cardProps.cardTab === "distance"
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Jarak Dimensi Tiga
          </button>
          <button
            type="button"
            onClick={() => onUpdateProps?.({ cardTab: "cube_16" })}
            className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
              cardProps.cardTab === "cube_16"
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Kubus (16)
          </button>
          <button
            type="button"
            data-testid="tab-encyclopedia"
            onClick={() => onUpdateProps?.({ cardTab: "encyclopedia" })}
            className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
              cardProps.cardTab === "encyclopedia"
                ? "bg-emerald-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Ensiklopedia
          </button>
        </div>

        <div className="flex items-center gap-1.5" onPointerDown={(e) => e.stopPropagation()}>
          <label className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
            <span>a =</span>
            <input
              type="number"
              min="1"
              max="100"
              value={edgeLength}
              onChange={(e) => {
                const v = Math.max(1, Number(e.target.value) || 6);
                onUpdateProps?.({ edgeLength: v });
              }}
              className="w-11 rounded border border-slate-300 px-1 py-0.5 text-center font-mono text-[11px] font-bold text-slate-800"
            />
            <span>cm</span>
          </label>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              title="Tutup Kartu"
              className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-slate-400 hover:bg-red-50 hover:text-red-600"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* TAB 2 & 3: ALL ABOUT CUBE (16 TOPIK) / ENSIKLOPEDIA GEOMETRI 2D & 3D */}
      {cardProps.cardTab === "encyclopedia" ? (
        <div onPointerDown={(e) => e.stopPropagation()}>
          <GeometryEncyclopediaDrawer
            compact
            onSendToMathBlock={onSendToMathBlock}
          />
        </div>
      ) : cardProps.cardTab === "cube_16" ? (
        <div onPointerDown={(e) => e.stopPropagation()}>
          <CubeStudyPanel
            edgeLength={edgeLength}
            activeTopicId={(cardProps.activeCubeTopic as CubeTopicId) || "vol_from_edge"}
            onChangeTopic={(topicId) => onUpdateProps?.({ activeCubeTopic: topicId })}
            onChangeEdgeLength={(nextEdge) => onUpdateProps?.({ edgeLength: nextEdge })}
            onSendToMathBlock={onSendToMathBlock}
          />
        </div>
      ) : (
        /* TAB 1: INTERACTIVE DISTANCE ENGINE */
        <div className="space-y-2" onPointerDown={(e) => e.stopPropagation()}>
          {/* Quick Textbook Presets */}
          <div className="flex flex-wrap gap-1">
            {QUICK_DISTANCE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => pushQuery(p.item, false)}
                className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700"
              >
                + {p.label}
              </button>
            ))}
          </div>

          {/* Custom Picker Bar (Titik-Titik | Titik-Garis | Titik-Bidang | Garis Bersilangan | Sudut 3D + Rasio λ) */}
          <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/80 p-1.5 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={customMode}
                onChange={(e) => setCustomMode(e.target.value as typeof customMode)}
                className="rounded-md border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] font-semibold"
              >
                <option value="point_to_point">Titik → Titik</option>
                <option value="point_to_line">Titik → Garis</option>
                <option value="point_to_plane">Titik → Bidang</option>
                <option value="line_to_line">Garis ↔ Garis</option>
                <option value="angle_3d">Sudut 2 Garis</option>
              </select>

              {customMode !== "line_to_line" && customMode !== "angle_3d" && (
                <>
                  <select
                    value={p1Sel}
                    onChange={(e) => setP1Sel(e.target.value)}
                    disabled={useRatioP1}
                    className="max-w-[105px] truncate rounded-md border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold disabled:opacity-50"
                  >
                    {abstractPointOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setUseRatioP1((v) => !v)}
                    title="Gunakan Titik Rasio Bebas K (m:n) pada rusuk"
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold border ${
                      useRatioP1
                        ? "border-amber-400 bg-amber-100 text-amber-800"
                        : "border-slate-200 bg-white text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    λ
                  </button>
                  <span className="text-slate-400">ke</span>
                </>
              )}

              {customMode === "point_to_point" && (
                <select
                  value={p2Sel}
                  onChange={(e) => setP2Sel(e.target.value)}
                  className="max-w-[105px] truncate rounded-md border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold"
                >
                  {abstractPointOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              )}

              {customMode === "point_to_line" && (
                <>
                  <select
                    value={lineU}
                    onChange={(e) => setLineU(e.target.value)}
                    className="rounded-md border border-slate-300 bg-white px-1 py-0.5 font-mono text-[11px] font-bold"
                  >
                    {vertexKeys.map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                  <select
                    value={lineV}
                    onChange={(e) => setLineV(e.target.value)}
                    className="rounded-md border border-slate-300 bg-white px-1 py-0.5 font-mono text-[11px] font-bold"
                  >
                    {vertexKeys.map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </>
              )}

              {(customMode === "line_to_line" || customMode === "angle_3d") && (
                <>
                  <select value={lineU} onChange={(e) => setLineU(e.target.value)} className="rounded border border-slate-300 bg-white px-1 py-0.5 font-mono text-[11px] font-bold">
                    {vertexKeys.map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                  <select value={lineV} onChange={(e) => setLineV(e.target.value)} className="rounded border border-slate-300 bg-white px-1 py-0.5 font-mono text-[11px] font-bold">
                    {vertexKeys.map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                  <span className="text-slate-400">↔</span>
                  <select value={line2U} onChange={(e) => setLine2U(e.target.value)} className="rounded border border-slate-300 bg-white px-1 py-0.5 font-mono text-[11px] font-bold">
                    {vertexKeys.map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                  <select value={line2V} onChange={(e) => setLine2V(e.target.value)} className="rounded border border-slate-300 bg-white px-1 py-0.5 font-mono text-[11px] font-bold">
                    {vertexKeys.map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                </>
              )}

              {customMode === "point_to_plane" && (
                <select
                  value={planeSel}
                  onChange={(e) => setPlaneSel(e.target.value)}
                  className="rounded-md border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold"
                >
                  {Object.keys(PLANE_PRESETS).map((pl) => (
                    <option key={pl} value={pl}>{pl}</option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => {
                  const p1Ratio = useRatioP1
                    ? { u: ratioU, v: ratioV, m: Math.max(1, ratioM), n: Math.max(1, ratioN), label: "K" }
                    : undefined;
                  const p1Lbl = useRatioP1 ? "K" : p1Sel;
                  if (customMode === "point_to_point") {
                    pushQuery({ mode: "point_to_point", p1Label: p1Lbl, p1Ratio, p2Label: p2Sel });
                  } else if (customMode === "point_to_line") {
                    pushQuery({ mode: "point_to_line", p1Label: p1Lbl, p1Ratio, lineStartLabel: lineU, lineEndLabel: lineV });
                  } else if (customMode === "line_to_line") {
                    pushQuery({ mode: "line_to_line", p1Label: lineU, lineStartLabel: lineU, lineEndLabel: lineV, line2StartLabel: line2U, line2EndLabel: line2V });
                  } else if (customMode === "angle_3d") {
                    pushQuery({ mode: "angle_3d", angleKind: "line_line", p1Label: lineU, lineStartLabel: lineU, lineEndLabel: lineV, line2StartLabel: line2U, line2EndLabel: line2V });
                  } else {
                    pushQuery({ mode: "point_to_plane", p1Label: p1Lbl, p1Ratio, planeName: planeSel });
                  }
                }}
                className="ml-auto rounded-lg bg-indigo-600 px-2.5 py-0.5 font-bold text-white hover:bg-indigo-700"
              >
                Hitung
              </button>
            </div>

            {/* Optional Ratio λ = m : n Picker on any edge UV */}
            {useRatioP1 && customMode !== "line_to_line" && customMode !== "angle_3d" && (
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-amber-50/90 px-2 py-1 text-[10px] text-amber-900">
                <span className="font-bold">Titik K pada rusuk</span>
                <select value={ratioU} onChange={(e) => setRatioU(e.target.value)} className="rounded border border-amber-300 bg-white px-1 font-mono font-bold">
                  {vertexKeys.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
                <select value={ratioV} onChange={(e) => setRatioV(e.target.value)} className="rounded border border-amber-300 bg-white px-1 font-mono font-bold">
                  {vertexKeys.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
                <span>rasio</span>
                <input type="number" min={1} max={9} value={ratioM} onChange={(e) => setRatioM(Math.max(1, Number(e.target.value) || 1))} className="w-9 rounded border border-amber-300 bg-white px-1 text-center font-mono font-bold" />
                <span>:</span>
                <input type="number" min={1} max={9} value={ratioN} onChange={(e) => setRatioN(Math.max(1, Number(e.target.value) || 1))} className="w-9 rounded border border-amber-300 bg-white px-1 text-center font-mono font-bold" />
              </div>
            )}
          </div>

          {/* Live Construction Diagram SVG (Red distance segment + Helper Δ + 90° + Highlighted Plane) */}
          {activeResult && (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2">
              <svg viewBox="0 0 210 175" className="w-[180px] shrink-0 h-auto">
                {/* Highlighted Target Plane */}
                {activeResult.helperGeometry.highlightedPlane && (
                  <polygon
                    points={activeResult.helperGeometry.highlightedPlane
                      .map((pt) => projectCubePt(pt).join(","))
                      .join(" ")}
                    fill="rgba(59, 130, 246, 0.22)"
                    stroke="#2563eb"
                    strokeWidth="1.2"
                  />
                )}

                {/* Helper Triangle (e.g. ΔABC, ΔACG, ΔABE) */}
                {activeResult.helperGeometry.helperTriangle && (
                  <polygon
                    points={activeResult.helperGeometry.helperTriangle
                      .map((pt) => projectCubePt(pt).join(","))
                      .join(" ")}
                    fill="rgba(239, 68, 68, 0.14)"
                    stroke="#dc2626"
                    strokeWidth="1.4"
                    strokeDasharray="4 3"
                  />
                )}

                {/* Cube Wireframe (dashed back + solid front) */}
                {dashedEdges.map(([u, v]) => {
                  const [x1, y1] = projectCubePt(ANCHORS[u].unitPos);
                  const [x2, y2] = projectCubePt(ANCHORS[v].unitPos);
                  return <line key={`${u}${v}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />;
                })}
                {solidEdges.map(([u, v]) => {
                  const [x1, y1] = projectCubePt(ANCHORS[u].unitPos);
                  const [x2, y2] = projectCubePt(ANCHORS[v].unitPos);
                  return <line key={`${u}${v}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1e293b" strokeWidth="1.5" />;
                })}

                {/* Reference Segments (Target line UV / Skew lines) */}
                {activeResult.helperGeometry.referenceSegments?.map(([rA, rB], rIdx) => {
                  const [x1, y1] = projectCubePt(rA);
                  const [x2, y2] = projectCubePt(rB);
                  return (
                    <line
                      key={`ref-${rIdx}`}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#4f46e5"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* Dashed Extension Segment when projection foot O falls outside UV (t < 0 or t > 1) */}
                {activeResult.helperGeometry.extensionSegment && (() => {
                  const [eA, eB] = activeResult.helperGeometry.extensionSegment!;
                  const [x1, y1] = projectCubePt(eA);
                  const [x2, y2] = projectCubePt(eB);
                  return (
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#d97706"
                      strokeWidth="1.6"
                      strokeDasharray="4 3"
                    />
                  );
                })()}

                {/* Main Red Distance Segment */}
                {(() => {
                  const [pA, pB] = activeResult.helperGeometry.distanceSegment;
                  const [x1, y1] = projectCubePt(pA);
                  const [x2, y2] = projectCubePt(pB);
                  return (
                    <g>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#dc2626" strokeWidth="2.8" strokeLinecap="round" />
                      <circle cx={x1} cy={y1} r="3.5" fill="#dc2626" />
                      <circle cx={x2} cy={y2} r="3.5" fill="#dc2626" />
                    </g>
                  );
                })()}

                {/* 90° Right-Angle Marker at foot/corner */}
                {activeResult.helperGeometry.rightAngleMarkers.slice(0, 1).map((m, idx) => {
                  const [vx, vy] = projectCubePt(m.vertex);
                  return (
                    <rect
                      key={`ra-${idx}`}
                      x={vx - 4}
                      y={vy - 4}
                      width={8}
                      height={8}
                      fill="rgba(220, 38, 38, 0.25)"
                      stroke="#dc2626"
                      strokeWidth="1.2"
                    />
                  );
                })}

                {/* Foot Point Label O / O₁ & Secondary Foot Point O₂ */}
                {activeResult.helperGeometry.footPoint && (() => {
                  const [fx, fy] = projectCubePt(activeResult.helperGeometry.footPoint!.pos);
                  return (
                    <text x={fx + 6} y={fy - 4} fontSize="10" fontWeight="800" fill="#dc2626">
                      {activeResult.helperGeometry.footPoint!.label}
                    </text>
                  );
                })()}
                {activeResult.helperGeometry.secondaryFootPoint && (() => {
                  const [fx, fy] = projectCubePt(activeResult.helperGeometry.secondaryFootPoint!.pos);
                  return (
                    <text x={fx + 6} y={fy - 4} fontSize="10" fontWeight="800" fill="#dc2626">
                      {activeResult.helperGeometry.secondaryFootPoint!.label}
                    </text>
                  );
                })()}

                {/* Vertex Labels A..H */}
                {vertexKeys.map((k) => {
                  const [vx, vy] = projectCubePt(ANCHORS[k].unitPos);
                  const dy = k === "E" || k === "F" || k === "G" || k === "H" ? -6 : 12;
                  const dx = k === "A" || k === "E" || k === "D" || k === "H" ? -10 : 5;
                  return (
                    <text key={`lbl-${k}`} x={vx + dx} y={vy + dy} fontSize="10" fontWeight="700" fill="#0f172a">
                      {k}
                    </text>
                  );
                })}
              </svg>

              {/* Result Summary & Toggle */}
              <div className="min-w-0 flex-1 space-y-1.5">
                <span className="inline-block rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700 border border-red-200">
                  {activeResult.methodBadge}
                </span>
                <div className="text-xs font-bold text-slate-900 leading-snug">{activeResult.title}</div>
                <div
                  className="rounded-lg bg-indigo-50/80 px-2.5 py-1.5 text-sm font-bold text-indigo-900"
                  dangerouslySetInnerHTML={{
                    __html: renderLatex(
                      cardProps.displayMode === "numeric"
                        ? activeResult.numericResultLatex
                        : activeResult.symbolicResultLatex,
                    ),
                  }}
                />
                <div className="flex flex-wrap gap-1 pt-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProps?.({
                        displayMode: cardProps.displayMode === "symbolic" ? "numeric" : "symbolic",
                      })
                    }
                    className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {cardProps.displayMode === "symbolic" ? "Mode: Simbolik (a)" : `Mode: Angka (${edgeLength} cm)`}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRevealStep((prev) =>
                        prev < 0 ? 1 : prev >= activeResult.stepsLatex.length ? -1 : prev + 1,
                      )
                    }
                    className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    {revealStep < 0 ? "Step-by-Step" : `${revealStep}/${activeResult.stepsLatex.length}`}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Multi-Query Stack: Step-by-Step Derivations */}
          <div className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5">
            {solvedResults.map((res, idx) => {
              const isLast = idx === solvedResults.length - 1;
              const steps = isLast && revealStep >= 0 ? res.stepsLatex.slice(0, revealStep) : res.stepsLatex;
              return (
                <div
                  key={res.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-2 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-800">{res.title}</span>
                    <div className="flex items-center gap-1">
                      {onSendToMathBlock && (
                        <button
                          type="button"
                          onClick={() => onSendToMathBlock(res.stepsLatex.join(" \\\\ "))}
                          className="rounded bg-indigo-600 px-1.5 py-0.5 text-[9px] font-semibold text-white hover:bg-indigo-700"
                        >
                          Ke Rumus
                        </button>
                      )}
                      {queries.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProps?.({ queries: queries.filter((_, qi) => qi !== idx) })
                          }
                          className="text-[10px] font-bold text-slate-400 hover:text-red-600 px-1"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-0.5 rounded-lg bg-white p-1.5 border border-slate-100">
                    {steps.map((tex, si) => (
                      <div
                        key={si}
                        className="overflow-x-auto text-[11px] text-slate-900"
                        dangerouslySetInnerHTML={{ __html: renderLatex(tex) }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
