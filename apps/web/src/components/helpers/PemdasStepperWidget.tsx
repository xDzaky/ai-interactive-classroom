/**
 * PemdasStepperWidget.tsx — V13 Clean PEMDAS / KABATAKU Step-by-Step Evaluator (A.5)
 */
import React, { useMemo, useRef, useState } from "react";
import { solvePemdasSteps } from "@ai-classroom/math-core";

export interface PemdasStepperWidgetProps {
  id: string;
  selected?: boolean;
  onSelect?: (e?: React.PointerEvent) => void;
  onMovePosition?: (dx: number, dy: number) => void;
  onDelete?: () => void;
  onSendToMathBlock?: (latex: string) => void;
}

const PRESETS = [
  "12 + 3 × (8 - 2^2) ÷ 2",
  "(15 - 3) ÷ 4 + 2^3 × 2",
  "50 - 6 × (3 + 4) + 8 ÷ 2",
];

export const PemdasStepperWidget: React.FC<PemdasStepperWidgetProps> = ({
  id,
  selected = false,
  onSelect,
  onMovePosition,
  onDelete,
  onSendToMathBlock,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [expr, setExpr] = useState(PRESETS[0]);
  const [revealCount, setRevealCount] = useState<number>(-1);

  const res = useMemo(() => solvePemdasSteps(expr), [expr]);
  const visibleSteps = revealCount < 0 ? res.steps : res.steps.slice(0, revealCount);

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

  return (
    <div
      ref={rootRef}
      data-testid={`pemdas-widget-${id}`}
      onPointerDown={(e) => { e.stopPropagation(); onSelect?.(e); }}
      className={`flex h-full w-full flex-col overflow-hidden rounded-[10px] border bg-white text-slate-900 select-none ${
        selected ? "border-blue-500 ring-1 ring-blue-300" : "border-slate-200"
      }`}
    >
      <div
        onPointerDown={handleDrag}
        className="flex cursor-grab items-center justify-between border-b border-slate-200 bg-slate-50/70 px-3 py-1.5 active:cursor-grabbing"
      >
        <span className="text-xs font-bold">🧮 Urutan Operasi (PEMDAS / KABATAKU)</span>
        {onDelete && (
          <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={onDelete} className="flex h-6 w-6 items-center justify-center rounded text-xs font-bold text-slate-400 hover:bg-rose-50 hover:text-rose-600">×</button>
        )}
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto p-3" onPointerDown={(e) => e.stopPropagation()}>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={expr}
            onChange={(e) => { setExpr(e.target.value); setRevealCount(-1); }}
            placeholder="cth: 12 + 3 × (8 - 2^2) ÷ 2"
            className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs font-semibold focus:border-blue-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setRevealCount((c) => (c < 0 ? 1 : c >= res.steps.length ? -1 : c + 1))}
            className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
          >
            {revealCount < 0 ? "Step-by-Step" : `${revealCount}/${res.steps.length}`}
          </button>
        </div>

        <div className="flex flex-wrap gap-1">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => { setExpr(p); setRevealCount(-1); }}
              className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-600 hover:border-blue-300 hover:text-blue-700"
            >
              {p}
            </button>
          ))}
        </div>

        {res.error ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700">{res.error}</div>
        ) : (
          <div className="space-y-1.5">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 font-mono text-xs font-bold text-slate-800">
              Soal: {expr}
            </div>
            {visibleSteps.map((st, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-white px-2.5 py-1.5 text-xs">
                <div className="space-y-0.5">
                  <span className="inline-block rounded bg-blue-50 px-1.5 py-0.5 text-[9.5px] font-bold text-blue-700">
                    Langkah {idx + 1}: {st.rule}
                  </span>
                  <div className="font-mono text-slate-900">= {st.expression}</div>
                </div>
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-emerald-700">
                  {st.evaluatedSubExpr}
                </span>
              </div>
            ))}
            {(revealCount < 0 || revealCount >= res.steps.length) && Number.isFinite(res.finalValue) && (
              <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-bold text-emerald-800">
                <span>Hasil Akhir = {res.finalValue}</span>
                {onSendToMathBlock && (
                  <button
                    type="button"
                    onClick={() =>
                      onSendToMathBlock(
                        `${expr.replace(/×/g, "\\times ").replace(/÷/g, "\\div ")} = ${res.finalValue}`,
                      )
                    }
                    className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] text-white hover:bg-emerald-700"
                  >
                    + Papan
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
