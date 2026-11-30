/**
 * AngleTransversalWidget.tsx — V13 Clean Lines, Angles, Virtual Protractor, Clock Angle & Transversal Lab
 *
 * Covers LKPD_Pengukuran_dan_Jenis_Sudut.pdf, MATERI-MATEMATIKA-KELAS-3-BAB-8.pdf,
 * and MODUL_MATEMATIKA_MEITRIA-LAILY.pdf:
 * 1. Tab "Busur & Sudut": Transparent interactive Virtual Protractor (0°-180°/360°) + 7 Angle Classifications
 * 2. Tab "Sudut Jam": Minimalist interactive analog clock (HH:MM) + exact θ_pendek, θ_panjang, Δθ KaTeX steps
 * 3. Tab "Sejajar & Transversal": Parallel lines a ∥ b + transversal (A1..A4, B1..B4), 7 one-click relation highlights
 *    + live algebraic angle equation solver ((5x+20)+(8x+30)=180 -> x=10°).
 */
import React, { useMemo, useRef, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import {
  classifyAngleDeg,
  solveClockAngle,
  computeTransversalAngles,
  solveLinearAngleEquation,
  TRANSVERSAL_RELATIONS,
  type TransversalRelationId,
} from "@ai-classroom/math-core";

export interface AngleTransversalWidgetProps {
  id: string;
  initialTab?: "protractor" | "clock" | "transversal";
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

export const AngleTransversalWidget: React.FC<AngleTransversalWidgetProps> = ({
  id,
  initialTab = "protractor",
  selected = false,
  onSelect,
  onMovePosition,
  onDelete,
  onSendToMathBlock,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"protractor" | "clock" | "transversal">(initialTab);

  // Tab 1: Protractor
  const [rayDeg, setRayDeg] = useState(55);
  const [showProtractor, setShowProtractor] = useState(true);
  const angleInfo = useMemo(() => classifyAngleDeg(rayDeg), [rayDeg]);

  // Tab 2: Analog Clock
  const [hours, setHours] = useState(3);
  const [minutes, setMinutes] = useState(25);
  const clockRes = useMemo(() => solveClockAngle(hours, minutes), [hours, minutes]);

  // Tab 3: Parallel & Transversal
  const [transDeg, setTransDeg] = useState(60);
  const [activeRel, setActiveRel] = useState<TransversalRelationId>("sehadap");
  const [eqA1, setEqA1] = useState(5);
  const [eqB1, setEqB1] = useState(20);
  const [eqA2, setEqA2] = useState(8);
  const [eqB2, setEqB2] = useState(30);
  const [eqRel, setEqRel] = useState<"supplementary" | "complementary" | "equal">("supplementary");

  const transAngles = useMemo(() => computeTransversalAngles(transDeg), [transDeg]);
  const relSpec = useMemo(
    () => TRANSVERSAL_RELATIONS.find((r) => r.id === activeRel) ?? TRANSVERSAL_RELATIONS[0],
    [activeRel],
  );
  const eqSol = useMemo(
    () => solveLinearAngleEquation(eqA1, eqB1, eqA2, eqB2, eqRel),
    [eqA1, eqB1, eqA2, eqB2, eqRel],
  );

  const handleDrag = (e: React.PointerEvent) => {
    if (!onMovePosition) return;
    e.stopPropagation();
    e.preventDefault();
    onSelect?.(e);
    const sx = e.clientX;
    const sy = e.clientY;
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

  // Helper for highlighted transversal pair
  const highlightedPair = relSpec.pairs[0] ?? ["A1", "B1"];

  return (
    <div
      ref={rootRef}
      data-testid={`angle-lab-widget-${id}`}
      onPointerDown={(e) => { e.stopPropagation(); onSelect?.(e); }}
      className={`flex h-full w-full flex-col overflow-hidden rounded-[10px] border bg-white text-slate-900 select-none ${
        selected ? "border-blue-500 ring-1 ring-blue-300" : "border-slate-200"
      }`}
    >
      {/* Header */}
      <div
        onPointerDown={handleDrag}
        className="flex cursor-grab items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-3 py-1.5 active:cursor-grabbing"
      >
        <div className="flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
          {(
            [
              ["protractor", "Busur & Sudut"],
              ["clock", "Sudut Jam"],
              ["transversal", "Sejajar & Transversal"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              data-testid={`angle-tab-${k}`}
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
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onDelete}
            className="flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          >
            ×
          </button>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3" onPointerDown={(e) => e.stopPropagation()}>
        {tab === "protractor" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="rounded-md px-2 py-0.5 text-xs font-bold text-white"
                  style={{ backgroundColor: angleInfo.color }}
                >
                  {angleInfo.label} ({rayDeg}°)
                </span>
                <span className="text-[11px] text-slate-500">{angleInfo.rangeText}</span>
              </div>
              <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={showProtractor}
                  onChange={(e) => setShowProtractor(e.target.checked)}
                />
                Tampilkan Busur
              </label>
            </div>

            <svg viewBox="0 0 360 210" className="w-full max-h-[210px] rounded-lg border border-slate-100 bg-slate-50/40">
              {/* Transparent Virtual Protractor 0°–180° */}
              {showProtractor && (
                <g transform="translate(180, 170)">
                  <path
                    d="M -135 0 A 135 135 0 0 1 135 0 Z"
                    fill="rgba(37, 99, 235, 0.06)"
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M -95 0 A 95 95 0 0 1 95 0"
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth="0.8"
                    strokeDasharray="3 3"
                  />
                  {Array.from({ length: 19 }, (_, idx) => {
                    const deg = idx * 10;
                    const rad = (deg * Math.PI) / 180;
                    const r1 = deg % 30 === 0 ? 118 : 126;
                    const r2 = 135;
                    const x1 = r1 * Math.cos(rad);
                    const y1 = -r1 * Math.sin(rad);
                    const x2 = r2 * Math.cos(rad);
                    const y2 = -r2 * Math.sin(rad);
                    const tx = 107 * Math.cos(rad);
                    const ty = -107 * Math.sin(rad);
                    return (
                      <g key={deg}>
                        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#64748B" strokeWidth={deg % 30 === 0 ? 1.2 : 0.7} />
                        {deg % 30 === 0 && (
                          <text x={tx} y={ty + 3} textAnchor="middle" fontSize="8.5" fill="#475569">
                            {deg}°
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Angle Rays (Base Ray OA + Rotating Ray OB) */}
              {(() => {
                const cx = 180, cy = 170, len = 142;
                const rad = (rayDeg * Math.PI) / 180;
                const bx = cx + len * Math.cos(rad);
                const by = cy - len * Math.sin(rad);
                const arcR = 40;
                const ax = cx + arcR * Math.cos(rad);
                const ay = cy - arcR * Math.sin(rad);
                const largeArc = rayDeg > 180 ? 1 : 0;
                return (
                  <g>
                    {/* Base ray O -> A */}
                    <line x1={cx} y1={cy} x2={cx + len} y2={cy} stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
                    {/* Rotating ray O -> B */}
                    <line x1={cx} y1={cy} x2={bx} y2={by} stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round" />
                    {/* Angle Arc */}
                    {rayDeg > 0 && rayDeg < 360 && (
                      <path
                        d={`M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 ${largeArc} 0 ${ax.toFixed(1)} ${ay.toFixed(1)}`}
                        fill="none"
                        stroke="#16A34A"
                        strokeWidth="2"
                      />
                    )}
                    {/* Right-angle square marker at 90° */}
                    {rayDeg === 90 && (
                      <rect x={cx} y={cy - 16} width={16} height={16} fill="rgba(37,99,235,0.15)" stroke="#2563EB" strokeWidth="1.5" />
                    )}
                    <circle cx={cx} cy={cy} r="4" fill="#0F172A" />
                    <text x={cx - 10} y={cy + 14} fontSize="11" fontWeight="700" fill="#0F172A">O</text>
                    <text x={cx + len - 6} y={cy + 15} fontSize="11" fontWeight="700" fill="#0F172A">A</text>
                    <text x={bx + 6} y={by - 4} fontSize="11" fontWeight="700" fill="#2563EB">B</text>
                  </g>
                );
              })()}
            </svg>

            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={rayDeg}
                onChange={(e) => setRayDeg(Number(e.target.value))}
                className="flex-1 accent-blue-600"
              />
              <div className="flex gap-1">
                {[0, 30, 45, 60, 90, 120, 180, 240, 360].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setRayDeg(d)}
                    className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] hover:bg-blue-50 hover:text-blue-700"
                  >
                    {d}°
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "clock" && (
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 200 200" className="h-44 w-44 shrink-0">
              <circle cx="100" cy="100" r="88" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
              {Array.from({ length: 12 }, (_, i) => {
                const n = i === 0 ? 12 : i;
                const a = (i * 30 - 90) * (Math.PI / 180);
                return (
                  <text key={n} x={100 + 70 * Math.cos(a)} y={104 + 70 * Math.sin(a)} textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
                    {n}
                  </text>
                );
              })}
              {/* Hour Hand (Blue) */}
              {(() => {
                const a = (clockRes.hourHandDeg - 90) * (Math.PI / 180);
                return <line x1="100" y1="100" x2={100 + 44 * Math.cos(a)} y2={100 + 44 * Math.sin(a)} stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />;
              })()}
              {/* Minute Hand (Rose-Red) */}
              {(() => {
                const a = (clockRes.minuteHandDeg - 90) * (Math.PI / 180);
                return <line x1="100" y1="100" x2={100 + 64 * Math.cos(a)} y2={100 + 64 * Math.sin(a)} stroke="#E11D48" strokeWidth="2.5" strokeLinecap="round" />;
              })()}
              <circle cx="100" cy="100" r="4.5" fill="#0F172A" />
            </svg>

            <div className="flex-1 space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 font-semibold">
                  Jam:
                  <input type="number" min={0} max={23} value={hours} onChange={(e) => setHours(Number(e.target.value) || 0)} className="w-12 rounded border border-slate-200 px-1.5 py-0.5 text-center font-mono" />
                </label>
                <label className="flex items-center gap-1 font-semibold">
                  Menit:
                  <input type="number" min={0} max={59} value={minutes} onChange={(e) => setMinutes(Number(e.target.value) || 0)} className="w-12 rounded border border-slate-200 px-1.5 py-0.5 text-center font-mono" />
                </label>
                <button type="button" onClick={() => { setHours(2); setMinutes(0); }} className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px]">02:00</button>
                <button type="button" onClick={() => { setHours(3); setMinutes(25); }} className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px]">03:25</button>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-700">Sudut Terkecil = {clockRes.smallerAngleDeg}°</span>
                  <span className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: clockRes.classification.color }}>
                    {clockRes.classification.label}
                  </span>
                </div>
                {clockRes.stepsLatex.map((tex, i) => (
                  <div key={i} className="overflow-x-auto text-[11px]" dangerouslySetInnerHTML={{ __html: renderLatex(tex) }} />
                ))}
              </div>
              {onSendToMathBlock && (
                <button
                  type="button"
                  onClick={() => onSendToMathBlock(clockRes.stepsLatex.join(" \\\\ "))}
                  className="rounded-md bg-blue-600 px-2.5 py-1 text-[10.5px] font-bold text-white hover:bg-blue-700"
                >
                  + Kirim ke Papan
                </button>
              )}
            </div>
          </div>
        )}

        {tab === "transversal" && (
          <div className="space-y-2">
            {/* Relation Pills */}
            <div className="flex flex-wrap gap-1">
              {TRANSVERSAL_RELATIONS.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => setActiveRel(rel.id)}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                    activeRel === rel.id
                      ? "bg-blue-600 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {rel.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {/* Parallel Lines a || b + Transversal SVG */}
              <svg viewBox="0 0 260 155" className="h-36 w-60 shrink-0 rounded-lg border border-slate-100 bg-slate-50/40">
                <line x1="16" y1="45" x2="244" y2="45" stroke="#0F172A" strokeWidth="2" />
                <line x1="16" y1="110" x2="244" y2="110" stroke="#0F172A" strokeWidth="2" />
                <text x="246" y="48" fontSize="10" fontWeight="700" fill="#0F172A">a</text>
                <text x="246" y="113" fontSize="10" fontWeight="700" fill="#0F172A">b</text>
                {(() => {
                  const dx = 65 / Math.tan((transDeg * Math.PI) / 180);
                  const ax = 135 + dx * 0.5;
                  const bx = 135 - dx * 0.5;
                  const topX = ax + dx * 0.5;
                  const botX = bx - dx * 0.5;
                  const labels: Array<{ id: string; x: number; y: number }> = [
                    { id: "A1", x: ax - 18, y: 36 },
                    { id: "A2", x: ax + 16, y: 36 },
                    { id: "A3", x: ax + 14, y: 58 },
                    { id: "A4", x: ax - 20, y: 58 },
                    { id: "B1", x: bx - 18, y: 101 },
                    { id: "B2", x: bx + 16, y: 101 },
                    { id: "B3", x: bx + 14, y: 123 },
                    { id: "B4", x: bx - 20, y: 123 },
                  ];
                  return (
                    <g>
                      <line x1={topX} y1="12" x2={botX} y2="143" stroke="#2563EB" strokeWidth="2" />
                      {labels.map((l) => {
                        const isHi = highlightedPair.includes(l.id);
                        return (
                          <g key={l.id}>
                            {isHi && <circle cx={l.x + 5} cy={l.y - 3} r="10" fill="rgba(225,29,72,0.18)" stroke="#E11D48" strokeWidth="1.2" />}
                            <text x={l.x} y={l.y} fontSize="9.5" fontWeight="700" fill={isHi ? "#E11D48" : "#334155"}>
                              {l.id}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })()}
              </svg>

              <div className="flex-1 space-y-1.5 text-[11px]">
                <div className="font-bold text-slate-800">{relSpec.label}: <span className="text-rose-600">{relSpec.propertyText}</span></div>
                <div className="text-slate-600">
                  Pasangan: <strong className="font-mono text-slate-900">{relSpec.pairs.map(([u, v]) => `(${u}, ${v})`).join(", ")}</strong>
                </div>
                <div className="font-mono text-[10.5px] text-slate-700">
                  ∠{highlightedPair[0]} = {transAngles[highlightedPair[0]]}° · ∠{highlightedPair[1]} = {transAngles[highlightedPair[1]]}°
                </div>
                <label className="flex items-center gap-1.5 text-[10px] text-slate-500">
                  Kemiringan:
                  <input type="range" min={30} max={150} value={transDeg} onChange={(e) => setTransDeg(Number(e.target.value))} className="w-24 accent-blue-600" />
                  <span className="font-mono">{transDeg}°</span>
                </label>
              </div>
            </div>

            {/* Algebraic Angle Equation Solver */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-[11px] space-y-1">
              <div className="flex flex-wrap items-center gap-1">
                <span className="font-bold text-slate-700">Solver Aljabar Sudut:</span>
                (<input type="number" value={eqA1} onChange={(e) => setEqA1(Number(e.target.value) || 0)} className="w-9 rounded border px-1 text-center font-mono" />x +
                <input type="number" value={eqB1} onChange={(e) => setEqB1(Number(e.target.value) || 0)} className="w-10 rounded border px-1 text-center font-mono" />)°
                <select value={eqRel} onChange={(e) => setEqRel(e.target.value as typeof eqRel)} className="rounded border bg-white px-1 py-0.5 text-[10px]">
                  <option value="supplementary">+ ... = 180°</option>
                  <option value="complementary">+ ... = 90°</option>
                  <option value="equal">= (Sama besar)</option>
                </select>
                (<input type="number" value={eqA2} onChange={(e) => setEqA2(Number(e.target.value) || 0)} className="w-9 rounded border px-1 text-center font-mono" />x +
                <input type="number" value={eqB2} onChange={(e) => setEqB2(Number(e.target.value) || 0)} className="w-10 rounded border px-1 text-center font-mono" />)°
              </div>
              {eqSol && (
                <div className="space-y-0.5 pt-1">
                  {eqSol.stepsLatex.map((tex, i) => (
                    <div key={i} className="overflow-x-auto" dangerouslySetInnerHTML={{ __html: renderLatex(tex) }} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
