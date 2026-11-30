/**
 * SymmetryLabWidget.tsx — V13 Interactive Fold & Rotational Symmetry Lab
 *
 * Covers Materi-Simetri-Lipat-Dan-Putar-Bangun-Datar.pdf:
 * - All 11 textbook 2D shapes (Persegi, Persegi Panjang, Belah Ketupat, Jajar Genjang,
 *   Segitiga Sama Sisi/Kaki/Siku, Trapesium Sama Kaki/Siku, Layang-Layang, Lingkaran)
 * - Fold Mode: Click any symmetry axis -> smooth fold animation (0% -> 100%) proving congruence
 * - Rotation Mode: 0° -> 360° slider with ghost outline + rotating labels A, B, C, D + green checkmarks at each hit!
 */
import React, { useMemo, useRef, useState } from "react";
import { SYMMETRY_SHAPES_CATALOG } from "@ai-classroom/math-core";

export interface SymmetryLabWidgetProps {
  id: string;
  selected?: boolean;
  onSelect?: (e?: React.PointerEvent) => void;
  onMovePosition?: (dx: number, dy: number) => void;
  onDelete?: () => void;
}

export const SymmetryLabWidget: React.FC<SymmetryLabWidgetProps> = ({
  id,
  selected = false,
  onSelect,
  onMovePosition,
  onDelete,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [shapeId, setShapeId] = useState("persegi");
  const [mode, setMode] = useState<"fold" | "rotate" | "table">("fold");
  const [activeAxisIdx, setActiveAxisIdx] = useState(0);
  const [foldProgress, setFoldProgress] = useState(0); // 0..1
  const [rotDeg, setRotDeg] = useState(0);

  const shape = useMemo(
    () => SYMMETRY_SHAPES_CATALOG.find((s) => s.id === shapeId) ?? SYMMETRY_SHAPES_CATALOG[0],
    [shapeId],
  );

  const cx = 130;
  const cy = 110;
  const S = 72;

  const isRotHit = shape.rotationAnglesDeg.some((ang) => Math.abs(rotDeg - ang) <= 4) && rotDeg > 0;

  const handleDrag = (e: React.PointerEvent) => {
    if (!onMovePosition) return;
    e.stopPropagation();
    e.preventDefault();
    onSelect?.(e);
    const sx = e.clientX, sy = e.clientY;
    let dx = 0, dy = 0;
    const parentEl = rootRef.current?.parentElement;
    let baseX = 0, baseY = 0, baseScale = 1, hasM = false;
    if (parentEl && typeof window !== "undefined" && typeof DOMMatrix !== "undefined") {
      const comp = window.getComputedStyle(parentEl).transform;
      if (comp && comp !== "none") {
        const m = new DOMMatrix(comp);
        baseX = m.e; baseY = m.f; baseScale = m.a || 1; hasM = true;
      }
    }
    const onMove = (ev: PointerEvent) => {
      dx = ev.clientX - sx; dy = ev.clientY - sy;
      if (parentEl && hasM) parentEl.style.transform = `translate3d(${baseX + dx}px, ${baseY + dy}px, 0) scale(${baseScale})`;
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) onMovePosition(dx, dy);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const polyPointsStr = shape.vertices.map(([vx, vy]) => `${(cx + vx * S).toFixed(1)},${(cy + vy * S).toFixed(1)}`).join(" ");

  return (
    <div
      ref={rootRef}
      data-testid={`symmetry-lab-widget-${id}`}
      onPointerDown={(e) => { e.stopPropagation(); onSelect?.(e); }}
      className={`flex h-full w-full flex-col overflow-hidden rounded-[10px] border bg-white text-slate-900 select-none ${
        selected ? "border-blue-500 ring-1 ring-blue-300" : "border-slate-200"
      }`}
    >
      <div
        onPointerDown={handleDrag}
        className="flex cursor-grab items-center justify-between border-b border-slate-200 bg-slate-50/70 px-3 py-1.5 active:cursor-grabbing"
      >
        <div className="flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
          {(
            [
              ["fold", "Simetri Lipat"],
              ["rotate", "Simetri Putar"],
              ["table", "Tabel Ringkasan"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setMode(k)}
              className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold transition ${
                mode === k ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        {onDelete && (
          <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={onDelete} className="flex h-6 w-6 items-center justify-center rounded text-xs font-bold text-slate-400 hover:bg-rose-50 hover:text-rose-600">×</button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3" onPointerDown={(e) => e.stopPropagation()}>
        {mode === "table" ? (
          <table className="w-full rounded-lg border border-slate-200 text-left text-[11px]">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-2 py-1.5">Bangun Datar</th>
                <th className="px-2 py-1.5 text-center">Simetri Lipat</th>
                <th className="px-2 py-1.5 text-center">Simetri Putar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SYMMETRY_SHAPES_CATALOG.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-2 py-1 font-semibold">{s.name}</td>
                  <td className="px-2 py-1 text-center font-mono font-bold text-blue-700">{s.foldSymmetry}</td>
                  <td className="px-2 py-1 text-center font-mono font-bold text-emerald-700">{s.rotationalSymmetry}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select
                value={shapeId}
                onChange={(e) => {
                  setShapeId(e.target.value);
                  setActiveAxisIdx(0);
                  setFoldProgress(0);
                  setRotDeg(0);
                }}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-800"
              >
                {SYMMETRY_SHAPES_CATALOG.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="rounded-md bg-blue-50 px-2 py-0.5 font-bold text-blue-700">
                  Lipat: {shape.foldSymmetry}
                </span>
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                  Putar: {shape.rotationalSymmetry}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <svg viewBox="0 0 260 220" className="h-52 w-64 shrink-0 rounded-lg border border-slate-100 bg-slate-50/40">
                {/* Ghost Outline in Rotate mode */}
                {mode === "rotate" && (
                  shape.vertices.length === 0 ? (
                    <circle cx={cx} cy={cy} r={S * 0.9} fill="none" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 4" />
                  ) : (
                    <polygon points={polyPointsStr} fill="none" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 4" />
                  )
                )}

                {/* Main Shape (Rotated or Fold-Perspective) */}
                <g
                  transform={
                    mode === "rotate"
                      ? `rotate(${rotDeg}, ${cx}, ${cy})`
                      : `translate(${cx}, ${cy}) scale(${1 - foldProgress * 0.45}, 1) translate(${-cx}, ${-cy})`
                  }
                >
                  {shape.vertices.length === 0 ? (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={S * 0.9}
                      fill={isRotHit ? "rgba(22, 163, 74, 0.16)" : "rgba(37, 99, 235, 0.10)"}
                      stroke={isRotHit ? "#16A34A" : "#2563EB"}
                      strokeWidth="2.2"
                    />
                  ) : (
                    <polygon
                      points={polyPointsStr}
                      fill={isRotHit ? "rgba(22, 163, 74, 0.16)" : "rgba(37, 99, 235, 0.10)"}
                      stroke={isRotHit ? "#16A34A" : "#2563EB"}
                      strokeWidth="2.2"
                    />
                  )}
                  {shape.vertices.map(([vx, vy], idx) => (
                    <text
                      key={idx}
                      x={cx + vx * (S + 14)}
                      y={cy + vy * (S + 14) + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#0F172A"
                    >
                      {shape.vertexLabels[idx]}
                    </text>
                  ))}
                </g>

                {/* Symmetry Fold Axes */}
                {mode === "fold" &&
                  shape.foldAxes.map(([x1, y1, x2, y2], idx) => (
                    <line
                      key={idx}
                      x1={cx + x1 * S}
                      y1={cy + y1 * S}
                      x2={cx + x2 * S}
                      y2={cy + y2 * S}
                      stroke={idx === activeAxisIdx ? "#E11D48" : "#94A3B8"}
                      strokeWidth={idx === activeAxisIdx ? 2.2 : 1.2}
                      strokeDasharray="5 4"
                      className="cursor-pointer"
                      onClick={() => setActiveAxisIdx(idx)}
                    />
                  ))}
              </svg>

              <div className="flex-1 space-y-2 text-xs">
                {mode === "fold" ? (
                  shape.foldAxes.length === 0 ? (
                    <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-2.5 text-[11px] text-rose-700">
                      <strong>{shape.name}</strong> tidak memiliki sumbu simetri lipat (0 simetri lipat).
                    </div>
                  ) : (
                    <>
                      <div className="text-[11px] font-semibold text-slate-600">
                        Pilih Sumbu Simetri ({shape.foldAxes.length} sumbu):
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {shape.foldAxes.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setActiveAxisIdx(idx)}
                            className={`rounded px-2 py-0.5 text-[10.5px] font-bold ${
                              activeAxisIdx === idx ? "bg-rose-600 text-white" : "border border-slate-200 bg-white text-slate-600"
                            }`}
                          >
                            Sumbu {idx + 1}
                          </button>
                        ))}
                      </div>
                      <label className="block space-y-1 pt-1 text-[11px] text-slate-600">
                        <span>Simulasi Lipat ({Math.round(foldProgress * 100)}%)</span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={foldProgress}
                          onChange={(e) => setFoldProgress(Number(e.target.value))}
                          className="w-full accent-rose-600"
                        />
                      </label>
                    </>
                  )
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="font-bold">Sudut Putar: {rotDeg}°</span>
                      {isRotHit && (
                        <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          ✓ Menempati Bingkai!
                        </span>
                      )}
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={rotDeg}
                      onChange={(e) => setRotDeg(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                    <div className="text-[11px] text-slate-600">
                      Sudut simetri putar:
                      <div className="mt-1 flex flex-wrap gap-1">
                        {shape.rotationAnglesDeg.map((deg) => (
                          <button
                            key={deg}
                            type="button"
                            onClick={() => setRotDeg(deg)}
                            className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 hover:bg-emerald-600 hover:text-white"
                          >
                            {deg}°
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
