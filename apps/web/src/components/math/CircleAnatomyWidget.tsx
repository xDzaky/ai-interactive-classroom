/**
 * CircleAnatomyWidget.tsx — V13 Clean 8-Elements Circle Anatomy Studio
 *
 * Interactive circle with center O and 3 rim points A, B, C:
 * Click-to-highlight all 8 Indonesian curriculum circle elements:
 * 1. Titik Pusat (O)        5. Tali Busur (BC)
 * 2. Jari-jari (OA=OB=OC)   6. Busur (AC)
 * 3. Diameter (AC = 2r)     7. Juring (AOB)
 * 4. Apotema (OD ⊥ BC, 90°) 8. Tembereng (BC)
 */
import React, { useRef, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

export interface CircleAnatomyWidgetProps {
  id: string;
  selected?: boolean;
  onSelect?: (e?: React.PointerEvent) => void;
  onMovePosition?: (dx: number, dy: number) => void;
  onDelete?: () => void;
  onSendToMathBlock?: (latex: string) => void;
}

type CircleElementId =
  | "all"
  | "pusat"
  | "jari_jari"
  | "diameter"
  | "apotema"
  | "tali_busur"
  | "busur"
  | "juring"
  | "tembereng";

const ELEMENTS: Array<{ id: CircleElementId; num: string; label: string; desc: string }> = [
  { id: "pusat", num: "1", label: "Titik Pusat (O)", desc: "Titik tengah yang berjarak sama ke semua titik pada tepi lingkaran." },
  { id: "jari_jari", num: "2", label: "Jari-jari (r)", desc: "Ruas garis dari pusat O ke tepi lingkaran (OA = OB = OC = r)." },
  { id: "diameter", num: "3", label: "Diameter (d = 2r)", desc: "Tali busur terpanjang yang melalui titik pusat O (AC = 2r)." },
  { id: "apotema", num: "4", label: "Apotema (OD ⊥ BC)", desc: "Ruas garis tegak lurus dari pusat O ke tali busur BC (membentuk sudut 90°)." },
  { id: "tali_busur", num: "5", label: "Tali Busur (BC)", desc: "Ruas garis lurus yang menghubungkan dua titik pada lingkaran." },
  { id: "busur", num: "6", label: "Busur (⌢AB)", desc: "Garis lengkung pada keliling lingkaran yang menghubungkan dua titik." },
  { id: "juring", num: "7", label: "Juring (AOB)", desc: "Daerah dalam lingkaran yang dibatasi dua jari-jari dan satu busur." },
  { id: "tembereng", num: "8", label: "Tembereng (BC)", desc: "Daerah yang dibatasi oleh tali busur BC dan busur BC." },
];

function renderLatex(tex: string): string {
  try {
    return katex.renderToString(tex, { throwOnError: false, displayMode: false, strict: false });
  } catch {
    return tex;
  }
}

export const CircleAnatomyWidget: React.FC<CircleAnatomyWidgetProps> = ({
  id,
  selected = false,
  onSelect,
  onMovePosition,
  onDelete,
  onSendToMathBlock,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<CircleElementId>("all");
  const [radiusCm, setRadiusCm] = useState(7);

  const cx = 135;
  const cy = 125;
  const R = 86;

  // Canonical points: A (left-bottom 205°), C (opposite A -> 25° so AC is diameter!), B (bottom-right 310°)
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const A = { x: cx + R * Math.cos(rad(200)), y: cy + R * Math.sin(rad(200)) };
  const C = { x: cx + R * Math.cos(rad(20)), y: cy + R * Math.sin(rad(20)) };
  const B = { x: cx + R * Math.cos(rad(100)), y: cy + R * Math.sin(rad(100)) };
  // Midpoint D of chord BC -> OD ⊥ BC (Apotema!)
  const D = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };

  const isOn = (el: CircleElementId) => active === "all" || active === el;
  const d = radiusCm * 2;
  const keliling = (2 * Math.PI * radiusCm).toFixed(2);
  const luas = (Math.PI * radiusCm * radiusCm).toFixed(2);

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

  const activeInfo = ELEMENTS.find((el) => el.id === active);

  return (
    <div
      ref={rootRef}
      data-testid={`circle-anatomy-widget-${id}`}
      onPointerDown={(e) => { e.stopPropagation(); onSelect?.(e); }}
      className={`flex h-full w-full flex-col overflow-hidden rounded-[10px] border bg-white text-slate-900 select-none ${
        selected ? "border-blue-500 ring-1 ring-blue-300" : "border-slate-200"
      }`}
    >
      <div
        onPointerDown={handleDrag}
        className="flex cursor-grab items-center justify-between border-b border-slate-200 bg-slate-50/70 px-3 py-1.5 active:cursor-grabbing"
      >
        <span className="text-xs font-bold">⭕ Anatomi 8 Unsur Lingkaran</span>
        <div className="flex items-center gap-2" onPointerDown={(e) => e.stopPropagation()}>
          <label className="flex items-center gap-1 text-[10.5px] font-semibold text-slate-600">
            r =
            <input type="number" min={1} max={100} value={radiusCm} onChange={(e) => setRadiusCm(Math.max(1, Number(e.target.value) || 7))} className="w-11 rounded border border-slate-200 px-1 py-0.5 text-center font-mono" />
            cm
          </label>
          <button
            type="button"
            onClick={() => setActive("all")}
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${active === "all" ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-600"}`}
          >
            Semua
          </button>
          {onDelete && (
            <button type="button" onClick={onDelete} className="flex h-6 w-6 items-center justify-center rounded text-xs font-bold text-slate-400 hover:bg-rose-50 hover:text-rose-600">×</button>
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 overflow-hidden p-2.5 gap-3" onPointerDown={(e) => e.stopPropagation()}>
        {/* Interactive 8-Element Circle SVG */}
        <div className="flex flex-col items-center justify-between">
          <svg viewBox="0 0 270 250" className="h-56 w-60">
            {/* 7. Juring AOB (Green) */}
            {isOn("juring") && (
              <path
                d={`M ${cx} ${cy} L ${A.x} ${A.y} A ${R} ${R} 0 0 0 ${B.x} ${B.y} Z`}
                fill="rgba(22, 163, 74, 0.22)"
                stroke="#16A34A"
                strokeWidth="1.2"
              />
            )}

            {/* 8. Tembereng BC (Amber/Yellow) */}
            {isOn("tembereng") && (
              <path
                d={`M ${B.x} ${B.y} A ${R} ${R} 0 0 0 ${C.x} ${C.y} Z`}
                fill="rgba(245, 158, 11, 0.28)"
                stroke="#D97706"
                strokeWidth="1.2"
              />
            )}

            {/* Main Circle Outline */}
            <circle cx={cx} cy={cy} r={R} fill="none" stroke="#0F172A" strokeWidth="2" />

            {/* 6. Busur AB (Red Arc) */}
            {isOn("busur") && (
              <path
                d={`M ${A.x} ${A.y} A ${R} ${R} 0 0 0 ${B.x} ${B.y}`}
                fill="none"
                stroke="#E11D48"
                strokeWidth="3.2"
              />
            )}

            {/* 3. Diameter AC */}
            {isOn("diameter") && (
              <line x1={A.x} y1={A.y} x2={C.x} y2={C.y} stroke="#2563EB" strokeWidth="2.4" />
            )}

            {/* 2. Jari-jari OB */}
            {isOn("jari_jari") && (
              <>
                <line x1={cx} y1={cy} x2={B.x} y2={B.y} stroke="#2563EB" strokeWidth="2" strokeDasharray={active === "jari_jari" ? undefined : "4 2"} />
                <line x1={cx} y1={cy} x2={A.x} y2={A.y} stroke="#2563EB" strokeWidth="2" />
              </>
            )}

            {/* 5. Tali Busur BC */}
            {isOn("tali_busur") && (
              <line x1={B.x} y1={B.y} x2={C.x} y2={C.y} stroke="#0F172A" strokeWidth="2.2" />
            )}

            {/* 4. Apotema OD ⊥ BC + 90° marker */}
            {isOn("apotema") && (
              <g>
                <line x1={cx} y1={cy} x2={D.x} y2={D.y} stroke="#16A34A" strokeWidth="2.2" strokeDasharray="4 3" />
                <circle cx={D.x} cy={D.y} r="3" fill="#16A34A" />
                <text x={D.x + 6} y={D.y + 11} fontSize="10" fontWeight="700" fill="#16A34A">D (90°)</text>
              </g>
            )}

            {/* 1. Titik Pusat O + Labels A, B, C */}
            <circle cx={cx} cy={cy} r={isOn("pusat") ? 5 : 3.5} fill={active === "pusat" ? "#E11D48" : "#0F172A"} />
            <text x={cx - 12} y={cy - 8} fontSize="11" fontWeight="700" fill="#0F172A">O</text>
            <circle cx={A.x} cy={A.y} r="3.5" fill="#2563EB" />
            <text x={A.x - 14} y={A.y - 4} fontSize="11" fontWeight="700" fill="#0F172A">A</text>
            <circle cx={B.x} cy={B.y} r="3.5" fill="#2563EB" />
            <text x={B.x - 4} y={B.y + 15} fontSize="11" fontWeight="700" fill="#0F172A">B</text>
            <circle cx={C.x} cy={C.y} r="3.5" fill="#2563EB" />
            <text x={C.x + 7} y={C.y + 4} fontSize="11" fontWeight="700" fill="#0F172A">C</text>
          </svg>

          <div className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[10.5px] space-y-0.5">
            <div dangerouslySetInnerHTML={{ __html: renderLatex(`r = ${radiusCm}\\text{ cm},\\; d = 2r = ${d}\\text{ cm}`) }} />
            <div dangerouslySetInnerHTML={{ __html: renderLatex(`K = 2\\pi r = ${keliling}\\text{ cm},\\; L = \\pi r^2 = ${luas}\\text{ cm}^2`) }} />
          </div>
        </div>

        {/* Right Click-to-Highlight 8 Elements List */}
        <div className="flex flex-1 flex-col gap-1 overflow-y-auto pr-0.5">
          {ELEMENTS.map((el) => (
            <button
              key={el.id}
              type="button"
              data-testid={`circle-el-${el.id}`}
              onClick={() => setActive(el.id)}
              className={`flex items-center gap-2 rounded-lg border px-2 py-1 text-left text-[11px] transition ${
                active === el.id
                  ? "border-blue-500 bg-blue-50 font-bold text-blue-800"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[9.5px] font-bold text-slate-700">
                {el.num}
              </span>
              <span className="truncate">{el.label}</span>
            </button>
          ))}
          {activeInfo && (
            <div className="mt-1 rounded-lg border border-blue-100 bg-blue-50/60 p-2 text-[10.5px] text-slate-700">
              {activeInfo.desc}
            </div>
          )}
          {onSendToMathBlock && (
            <button
              type="button"
              onClick={() =>
                onSendToMathBlock(
                  `r = ${radiusCm},\\; d = 2r = ${d} \\\\ K = 2\\pi r = ${keliling}\\text{ cm} \\\\ L = \\pi r^2 = ${luas}\\text{ cm}^2`,
                )
              }
              className="mt-auto rounded-md bg-blue-600 px-2 py-1 text-[10.5px] font-bold text-white hover:bg-blue-700"
            >
              + Kirim Rumus ke Papan
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
