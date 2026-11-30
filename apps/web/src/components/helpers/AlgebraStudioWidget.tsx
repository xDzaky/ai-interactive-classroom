/**
 * AlgebraStudioWidget.tsx — V13 Clean Basic Algebra Studio (B.1–B.10)
 *
 * - Tab 1: Anatomi Ekspresi, Suku Sejenis & Substitusi (3x + 2y + 5x - y -> 8x + y)
 * - Tab 2: Timbangan PLSV Interaktif (ax + b = c -> klik -b / ÷a di kedua ruas!)
 * - Tab 3: Pola Bilangan & Susunan Titik (Aritmetika, Geometri, Persegi n², Segitiga n(n+1)/2, Fibonacci)
 */
import React, { useMemo, useRef, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import {
  analyzeAlgebraExpression,
  solveLinearBalance,
  generateNumberPattern,
  type NumberPatternKind,
} from "@ai-classroom/math-core";

export interface AlgebraStudioWidgetProps {
  id: string;
  selected?: boolean;
  onSelect?: (e?: React.PointerEvent) => void;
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

export const AlgebraStudioWidget: React.FC<AlgebraStudioWidgetProps> = ({
  id,
  selected = false,
  onSelect,
  onMovePosition,
  onDelete,
  onSendToMathBlock,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"anatomy" | "balance" | "pattern">("anatomy");

  // Tab 1: Anatomy & Like Terms
  const [expr, setExpr] = useState("3x + 2y + 5x - y + 4");
  const [subX, setSubX] = useState(4);
  const [subY, setSubY] = useState(3);
  const algRes = useMemo(
    () => analyzeAlgebraExpression(expr, { x: subX, y: subY }),
    [expr, subX, subY],
  );

  // Tab 2: Linear Equation Balance Scale (ax + b = c)
  const [balA, setBalA] = useState(2);
  const [balB, setBalB] = useState(3);
  const [balC, setBalC] = useState(11);
  const [history, setHistory] = useState<string[]>([]);
  const balState = useMemo(() => solveLinearBalance(balA, balB, balC), [balA, balB, balC]);

  // Tab 3: Number Patterns
  const [patKind, setPatKind] = useState<NumberPatternKind>("triangular");
  const [patCount, setPatCount] = useState(5);
  const patRes = useMemo(() => generateNumberPattern(patKind, patCount), [patKind, patCount]);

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
      data-testid={`algebra-studio-widget-${id}`}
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
              ["anatomy", "Suku & Substitusi"],
              ["balance", "Timbangan PLSV"],
              ["pattern", "Pola Bilangan"],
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

      <div className="flex-1 space-y-2.5 overflow-y-auto p-3 text-xs" onPointerDown={(e) => e.stopPropagation()}>
        {tab === "anatomy" && (
          <>
            <input
              type="text"
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs font-semibold focus:border-blue-500 focus:outline-none"
            />
            {/* Term Anatomy Badges */}
            <div className="flex flex-wrap gap-1.5">
              {algRes.terms.map((t, i) => (
                <div key={i} className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono">
                  {t.isConstant ? (
                    <span className="font-bold text-emerald-700" title="Konstanta">{t.coefficient} <em className="font-sans text-[9px] font-normal">(konstanta)</em></span>
                  ) : (
                    <>
                      <span className="font-bold text-blue-700" title="Koefisien">{t.coefficient}</span>
                      <span className="font-bold text-rose-600" title="Variabel">{t.variable}</span>
                    </>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1.5">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase">Kelompokkan Suku Sejenis:</span>
                <div className="mt-0.5 text-sm" dangerouslySetInnerHTML={{ __html: renderLatex(algRes.groupedLatex) }} />
              </div>
              <div className="border-t border-slate-200 pt-1.5">
                <span className="text-[10px] font-bold text-blue-700 uppercase">Hasil Sederhana:</span>
                <div className="mt-0.5 text-base font-bold text-slate-900" dangerouslySetInnerHTML={{ __html: renderLatex(algRes.simplifiedLatex) }} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-2.5 py-2">
              <span className="font-bold text-emerald-800">Substitusi:</span>
              <label className="flex items-center gap-1">x=<input type="number" value={subX} onChange={(e) => setSubX(Number(e.target.value) || 0)} className="w-11 rounded border bg-white px-1 py-0.5 text-center font-mono" /></label>
              <label className="flex items-center gap-1">y=<input type="number" value={subY} onChange={(e) => setSubY(Number(e.target.value) || 0)} className="w-11 rounded border bg-white px-1 py-0.5 text-center font-mono" /></label>
              {algRes.substitutionLatex && (
                <div className="ml-auto font-bold text-emerald-900" dangerouslySetInnerHTML={{ __html: renderLatex(algRes.substitutionLatex) }} />
              )}
            </div>
          </>
        )}

        {tab === "balance" && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <input type="number" value={balA} onChange={(e) => { setBalA(Number(e.target.value) || 1); setHistory([]); }} className="w-11 rounded border px-1 py-0.5 text-center font-mono font-bold" />
              <span className="font-mono font-bold">x +</span>
              <input type="number" value={balB} onChange={(e) => { setBalB(Number(e.target.value) || 0); setHistory([]); }} className="w-11 rounded border px-1 py-0.5 text-center font-mono font-bold" />
              <span className="font-mono font-bold">=</span>
              <input type="number" value={balC} onChange={(e) => { setBalC(Number(e.target.value) || 0); setHistory([]); }} className="w-12 rounded border px-1 py-0.5 text-center font-mono font-bold" />
              <button
                type="button"
                onClick={() => { setBalA(2); setBalB(3); setBalC(11); setHistory([]); }}
                className="ml-auto rounded border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
              >
                Reset (2x+3=11)
              </button>
            </div>

            {/* Clean Balance Scale SVG */}
            <svg viewBox="0 0 360 115" className="w-full rounded-lg border border-slate-200 bg-slate-50/40">
              {/* Fulcrum triangle */}
              <polygon points="180,68 164,102 196,102" fill="#0F172A" />
              {/* Balanced beam */}
              <line x1="48" y1="68" x2="312" y2="68" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
              {/* Left Pan (ax + b) */}
              <rect x="44" y="28" width="110" height="36" rx="6" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.5" />
              <text x="99" y="51" textAnchor="middle" fontSize="14" fontWeight="800" fill="#1D4ED8">
                {balA === 1 ? "x" : `${balA}x`}{balB === 0 ? "" : balB > 0 ? ` + ${balB}` : ` - ${Math.abs(balB)}`}
              </text>
              {/* Right Pan (c) */}
              <rect x="206" y="28" width="110" height="36" rx="6" fill="#FFF1F2" stroke="#E11D48" strokeWidth="1.5" />
              <text x="261" y="51" textAnchor="middle" fontSize="14" fontWeight="800" fill="#BE123C">
                {balC}
              </text>
              <text x="180" y="52" textAnchor="middle" fontSize="16" fontWeight="800" fill="#16A34A">=</text>
            </svg>

            {/* Interactive Both-Sides Operations */}
            <div className="flex flex-wrap gap-1.5">
              {balB !== 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const delta = balB;
                    setHistory((h) => [...h, `Kedua ruas ${delta > 0 ? `- ${delta}` : `+ ${Math.abs(delta)}`}`]);
                    setBalC(balC - delta);
                    setBalB(0);
                  }}
                  className="rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700"
                >
                  {balB > 0 ? `Kurangi ${balB} di kedua ruas` : `Tambah ${Math.abs(balB)} di kedua ruas`}
                </button>
              )}
              {balB === 0 && balA !== 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setHistory((h) => [...h, `Kedua ruas ÷ ${balA}`]);
                    setBalC(balC / balA);
                    setBalA(1);
                  }}
                  className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                >
                  Bagi {balA} di kedua ruas
                </button>
              )}
              {balB === 0 && balA === 1 && (
                <span className="rounded-lg bg-emerald-100 px-2.5 py-1 font-bold text-emerald-800">
                  ✓ Selesai! x = {balC}
                </span>
              )}
            </div>

            {history.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-white p-2 text-[10.5px] text-slate-600">
                Langkah: {history.join(" → ")}
              </div>
            )}
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2 space-y-0.5">
              {balState.stepsLatex.map((tex, i) => (
                <div key={i} dangerouslySetInnerHTML={{ __html: renderLatex(tex) }} />
              ))}
            </div>
          </div>
        )}

        {tab === "pattern" && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["triangular", "Segitiga"],
                  ["square", "Persegi"],
                  ["arithmetic", "Aritmetika"],
                  ["geometric", "Geometri"],
                  ["fibonacci", "Fibonacci"],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setPatKind(k)}
                  className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${
                    patKind === k ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {lbl}
                </button>
              ))}
              <label className="ml-auto flex items-center gap-1 text-[10.5px]">
                n:
                <input type="number" min={3} max={7} value={patCount} onChange={(e) => setPatCount(Math.max(3, Math.min(7, Number(e.target.value) || 5)))} className="w-10 rounded border px-1 text-center font-mono" />
              </label>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
              <div>
                <div className="font-bold text-slate-800">{patRes.name}</div>
                <div className="mt-0.5 text-sm" dangerouslySetInnerHTML={{ __html: renderLatex(patRes.formulaLatex) }} />
              </div>
              {onSendToMathBlock && (
                <button
                  type="button"
                  onClick={() => onSendToMathBlock(`${patRes.formulaLatex} \\\\ ${patRes.terms.join(",\\; ")}`)}
                  className="rounded bg-blue-600 px-2 py-1 text-[10px] font-bold text-white"
                >
                  + Papan
                </button>
              )}
            </div>

            {/* Dot Pattern Visual Cards */}
            <div className="grid grid-cols-5 gap-2">
              {patRes.terms.slice(0, 5).map((val, idx) => {
                const n = idx + 1;
                return (
                  <div key={n} className="flex flex-col items-center justify-between rounded-lg border border-slate-200 bg-white p-2">
                    <span className="text-[10px] font-bold text-slate-500">U{n}</span>
                    <div className="my-1.5 flex max-w-[60px] flex-wrap justify-center gap-1">
                      {Array.from({ length: Math.min(25, val) }).map((_, di) => (
                        <span key={di} className="h-2 w-2 rounded-full bg-blue-600" />
                      ))}
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-900">{val}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
