/**
 * FractionRatioWidget.tsx — V13 Clean Fraction–Decimal–Percent–Proportion & Rounding Bar (A.6–A.11, A.18)
 */
import React, { useMemo, useRef, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { analyzeFraction, analyzeRounding } from "@ai-classroom/math-core";

export interface FractionRatioWidgetProps {
  id: string;
  selected?: boolean;
  onSelect?: (e?: React.PointerEvent) => void;
  onMovePosition?: (dx: number, dy: number) => void;
  onDelete?: () => void;
}

function renderLatex(tex: string): string {
  try {
    return katex.renderToString(tex, { throwOnError: false, displayMode: false, strict: false });
  } catch {
    return tex;
  }
}

export const FractionRatioWidget: React.FC<FractionRatioWidgetProps> = ({
  id,
  selected = false,
  onSelect,
  onMovePosition,
  onDelete,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"fraction" | "proportion" | "rounding">("fraction");

  // Fraction
  const [num, setNum] = useState(3);
  const [den, setDen] = useState(4);
  const frac = useMemo(() => analyzeFraction(num, den), [num, den]);

  // Proportion a : b = c : d
  const [propA, setPropA] = useState(2);
  const [propB, setPropB] = useState(3);
  const [propScale, setPropScale] = useState(4);

  // Rounding
  const [roundVal, setRoundVal] = useState(67);
  const [roundPlace, setRoundPlace] = useState<1 | 10 | 100 | 1000>(10);
  const roundRes = useMemo(() => analyzeRounding(roundVal, roundPlace), [roundVal, roundPlace]);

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
      data-testid={`fraction-ratio-widget-${id}`}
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
              ["fraction", "Pecahan & Persen"],
              ["proportion", "Rasio & Proporsi"],
              ["rounding", "Pembulatan"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold transition ${
                tab === k ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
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

      <div className="flex-1 space-y-3 overflow-y-auto p-3" onPointerDown={(e) => e.stopPropagation()}>
        {tab === "fraction" && (
          <>
            <div className="flex items-center gap-4 text-xs">
              <label className="flex-1 space-y-1">
                <span className="font-semibold">Pembilang: <strong className="font-mono text-blue-700">{num}</strong></span>
                <input type="range" min={0} max={Math.max(12, den * 2)} value={num} onChange={(e) => setNum(Number(e.target.value))} className="w-full accent-blue-600" />
              </label>
              <label className="flex-1 space-y-1">
                <span className="font-semibold">Penyebut: <strong className="font-mono text-slate-800">{den}</strong></span>
                <input type="range" min={1} max={12} value={den} onChange={(e) => setDen(Number(e.target.value))} className="w-full accent-slate-700" />
              </label>
            </div>

            {/* Clean Fraction Bar */}
            <div className="space-y-1">
              <div className="flex h-9 w-full overflow-hidden rounded-lg border border-slate-300">
                {Array.from({ length: den }, (_, i) => (
                  <div
                    key={i}
                    className={`flex-1 border-r border-slate-200 last:border-r-0 transition ${
                      i < Math.min(num, den) ? "bg-blue-500/85" : "bg-slate-50"
                    }`}
                  />
                ))}
              </div>
              <div className="flex justify-between font-mono text-[10px] text-slate-500">
                <span>0</span>
                <span>0,5 (50%)</span>
                <span>1 (100%)</span>
              </div>
            </div>

            {/* Simultaneous Conversion Cards */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Pecahan</div>
                <div className="mt-1 text-sm font-bold text-blue-700" dangerouslySetInnerHTML={{ __html: renderLatex(`${frac.latex} = ${frac.simplifiedLatex}`) }} />
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Desimal</div>
                <div className="mt-1 font-mono text-base font-bold text-slate-900">{Number(frac.decimal.toFixed(4)).toString().replace(".", ",")}</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Persen</div>
                <div className="mt-1 font-mono text-base font-bold text-emerald-700">{Number(frac.percent.toFixed(2)).toString().replace(".", ",")}%</div>
              </div>
            </div>
          </>
        )}

        {tab === "proportion" && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1 font-semibold">a: <input type="number" min={1} max={12} value={propA} onChange={(e) => setPropA(Math.max(1, Number(e.target.value) || 1))} className="w-12 rounded border px-1.5 py-0.5 text-center font-mono" /></label>
              <label className="flex items-center gap-1 font-semibold">b: <input type="number" min={1} max={12} value={propB} onChange={(e) => setPropB(Math.max(1, Number(e.target.value) || 1))} className="w-12 rounded border px-1.5 py-0.5 text-center font-mono" /></label>
              <label className="flex items-center gap-1 font-semibold">Faktor k: <input type="number" min={1} max={10} value={propScale} onChange={(e) => setPropScale(Math.max(1, Number(e.target.value) || 1))} className="w-12 rounded border px-1.5 py-0.5 text-center font-mono" /></label>
            </div>
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
              <div className="flex items-center gap-2">
                <span className="w-12 font-bold text-blue-700">A ({propA * propScale})</span>
                <div className="flex flex-1 gap-1">
                  {Array.from({ length: Math.min(12, propA) }).map((_, i) => (
                    <div key={i} className="flex h-7 flex-1 items-center justify-center rounded bg-blue-600 font-mono text-[10px] font-bold text-white">
                      {propScale}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-12 font-bold text-rose-600">B ({propB * propScale})</span>
                <div className="flex flex-1 gap-1">
                  {Array.from({ length: Math.min(12, propB) }).map((_, i) => (
                    <div key={i} className="flex h-7 flex-1 items-center justify-center rounded bg-rose-500 font-mono text-[10px] font-bold text-white">
                      {propScale}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-center text-sm" dangerouslySetInnerHTML={{ __html: renderLatex(`${propA} : ${propB} = ${propA * propScale} : ${propB * propScale} \\iff \\frac{${propA}}{${propB}} = \\frac{${propA * propScale}}{${propB * propScale}}`) }} />
          </div>
        )}

        {tab === "rounding" && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 font-semibold">
                Bilangan:
                <input type="number" value={roundVal} onChange={(e) => setRoundVal(Number(e.target.value) || 0)} className="w-20 rounded border border-slate-200 px-2 py-1 font-mono font-bold" />
              </label>
              <label className="flex items-center gap-1.5 font-semibold">
                Ke terdekat:
                <select value={roundPlace} onChange={(e) => setRoundPlace(Number(e.target.value) as 1 | 10 | 100 | 1000)} className="rounded border border-slate-200 bg-white px-2 py-1 font-semibold">
                  <option value={1}>Satuan (1)</option>
                  <option value={10}>Puluhan (10)</option>
                  <option value={100}>Ratusan (100)</option>
                  <option value={1000}>Ribuan (1000)</option>
                </select>
              </label>
            </div>

            {/* Rounding Number Line SVG */}
            <svg viewBox="0 0 380 95" className="w-full rounded-lg border border-slate-200 bg-slate-50/50">
              <line x1="35" y1="50" x2="345" y2="50" stroke="#0F172A" strokeWidth="2" />
              {/* Lower, Midpoint (.5), Upper */}
              <line x1="35" y1="40" x2="35" y2="60" stroke="#0F172A" strokeWidth="2" />
              <line x1="190" y1="42" x2="190" y2="58" stroke="#E11D48" strokeWidth="1.5" strokeDasharray="3 2" />
              <line x1="345" y1="40" x2="345" y2="60" stroke="#0F172A" strokeWidth="2" />
              <text x="35" y="76" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">{roundRes.lowerBound}</text>
              <text x="190" y="76" textAnchor="middle" fontSize="10" fontWeight="700" fill="#E11D48">{roundRes.midpoint} (tengah)</text>
              <text x="345" y="76" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">{roundRes.upperBound}</text>
              {(() => {
                const fracPos = Math.max(0, Math.min(1, (roundRes.value - roundRes.lowerBound) / Math.max(1e-6, roundPlace)));
                const px = 35 + fracPos * 310;
                const targetX = roundRes.direction === "up" ? 345 : 35;
                return (
                  <g>
                    <line x1={px} y1="28" x2={targetX} y2="28" stroke="#16A34A" strokeWidth="1.8" strokeDasharray="4 3" />
                    <circle cx={px} cy="50" r="6" fill="#2563EB" stroke="#fff" strokeWidth="1.5" />
                    <text x={px} y="20" textAnchor="middle" fontSize="11" fontWeight="800" fill="#2563EB">{roundRes.value}</text>
                  </g>
                );
              })()}
            </svg>

            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-center font-bold text-emerald-800">
              {roundRes.value} dibulatkan {roundRes.direction === "up" ? "ke atas" : "ke bawah"} → <span className="font-mono text-base">{roundRes.rounded}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
