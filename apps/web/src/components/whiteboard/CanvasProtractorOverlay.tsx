/**
 * CanvasProtractorOverlay.tsx — Transparent Interactive Virtual Protractor (Busur Derajat 0°–180°)
 * directly overlaid on the Whiteboard canvas, matching LKPD Pengukuran dan Jenis-Jenis Sudut:
 * 1. Drag protractor body to place center crosshair (⊕) onto any angle vertex on the canvas.
 * 2. Drag the Rotate handle (↻) to align the baseline with one ray of the angle.
 * 3. Drag the Measurement Arm (blue pointer) to read the exact angle (0°–180°) & angle type live.
 * 4. Click "+ Gambar Sudut" to stamp a razor-sharp angle (2 rays + exact ∟ / ⌒ θ° marker) onto the canvas!
 */
import React, { useMemo, useRef, useState } from "react";

export interface ProtractorStampPayload {
  /** Screen coordinates relative to canvas container */
  screenVertexX: number;
  screenVertexY: number;
  baseRotationDeg: number;
  measureAngleDeg: number;
  rayLengthPx: number;
  angleTypeLabel: string;
}

export interface CanvasProtractorOverlayProps {
  onClose: () => void;
  onStampAngle?: (payload: ProtractorStampPayload) => void;
}

function classifyAngleBadge(deg: number): { label: string; color: string } {
  const d = Math.round(deg * 10) / 10;
  if (d === 0) return { label: "Sudut Nol (0°)", color: "text-slate-700 bg-slate-100" };
  if (d === 90) return { label: "Sudut Siku-Siku (90°)", color: "text-emerald-800 bg-emerald-100" };
  if (d === 180) return { label: "Sudut Lurus (180°)", color: "text-violet-800 bg-violet-100" };
  if (d < 90) return { label: "Sudut Lancip", color: "text-blue-800 bg-blue-100" };
  return { label: "Sudut Tumpul", color: "text-amber-800 bg-amber-100" };
}

export const CanvasProtractorOverlay: React.FC<CanvasProtractorOverlayProps> = ({
  onClose,
  onStampAngle,
}) => {
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 460, y: 360 });
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [measureDeg, setMeasureDeg] = useState<number>(90);
  const [snap5, setSnap5] = useState<boolean>(true);
  const rootRef = useRef<HTMLDivElement>(null);

  const R = 170; // Outer radius of protractor in px
  const SVG_W = R * 2 + 64;
  const SVG_H = R + 64;
  const CX = SVG_W / 2;
  const CY = R + 28;

  const badge = useMemo(() => classifyAngleBadge(measureDeg), [measureDeg]);

  // Drag entire protractor by body/crosshair
  const handleDragBody = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { ...pos };
    const onMove = (ev: PointerEvent) => {
      setPos({
        x: orig.x + (ev.clientX - startX),
        y: orig.y + (ev.clientY - startY),
      });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Drag rotate handle to align baseline with any ray
  const handleRotateDrag = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const onMove = (ev: PointerEvent) => {
      const rect = rootRef.current?.parentElement?.getBoundingClientRect();
      const vx = (rect?.left ?? 0) + pos.x;
      const vy = (rect?.top ?? 0) + pos.y;
      let ang = (Math.atan2(ev.clientY - vy, ev.clientX - vx) * 180) / Math.PI;
      if (ev.shiftKey) ang = Math.round(ang / 15) * 15;
      else if (Math.abs(ang) < 2) ang = 0;
      else if (Math.abs(Math.abs(ang) - 90) < 2) ang = ang > 0 ? 90 : -90;
      setRotationDeg(Math.round(ang * 10) / 10);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Drag measurement arm to read 0°–180°
  const handleMeasureDrag = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const onMove = (ev: PointerEvent) => {
      const rect = rootRef.current?.parentElement?.getBoundingClientRect();
      const vx = (rect?.left ?? 0) + pos.x;
      const vy = (rect?.top ?? 0) + pos.y;
      const worldAng = (Math.atan2(ev.clientY - vy, ev.clientX - vx) * 180) / Math.PI;
      // Convert to local protractor coordinates where 0° is right (+X) and 90° is straight up (-Y)
      let localCCW = -(worldAng - rotationDeg);
      localCCW = ((localCCW % 360) + 360) % 360;
      if (localCCW > 270) localCCW = 0;
      else if (localCCW > 180) localCCW = 180;
      const val = snap5 ? Math.round(localCCW / 5) * 5 : Math.round(localCCW);
      setMeasureDeg(Math.max(0, Math.min(180, val)));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Tick marks 0..180
  const ticks = useMemo(() => {
    const arr: Array<{ deg: number; major: boolean; mid: boolean }> = [];
    for (let d = 0; d <= 180; d++) {
      arr.push({ deg: d, major: d % 10 === 0, mid: d % 5 === 0 && d % 10 !== 0 });
    }
    return arr;
  }, []);

  const armRad = (-measureDeg * Math.PI) / 180;
  const armEndX = CX + Math.cos(armRad) * (R + 18);
  const armEndY = CY + Math.sin(armRad) * (R + 18);

  // Sector path for 0..measureDeg
  const secR = 54;
  const secX = CX + Math.cos(armRad) * secR;
  const secY = CY + Math.sin(armRad) * secR;
  const sectorPath =
    measureDeg === 90
      ? `M ${CX} ${CY} L ${CX + 26} ${CY} L ${CX + 26} ${CY - 26} L ${CX} ${CY - 26} Z`
      : measureDeg > 0 && measureDeg < 180
        ? `M ${CX} ${CY} L ${CX + secR} ${CY} A ${secR} ${secR} 0 0 0 ${secX} ${secY} Z`
        : measureDeg === 180
          ? `M ${CX} ${CY} L ${CX + secR} ${CY} A ${secR} ${secR} 0 1 0 ${CX - secR} ${CY} Z`
          : "";

  return (
    <div
      ref={rootRef}
      data-testid="canvas-protractor-overlay"
      style={{
        position: "absolute",
        left: pos.x - CX,
        top: pos.y - CY,
        width: SVG_W,
        height: SVG_H + 44,
        zIndex: 45,
        pointerEvents: "none",
      }}
      className="select-none"
    >
      {/* Rotatable Transparent Protractor SVG */}
      <div
        style={{
          width: SVG_W,
          height: SVG_H,
          transform: `rotate(${rotationDeg}deg)`,
          transformOrigin: `${CX}px ${CY}px`,
          pointerEvents: "none",
        }}
      >
        <svg width={SVG_W} height={SVG_H} className="overflow-visible">
          {/* Translucent glass semicircle body — draggable! */}
          <path
            d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY} L ${CX + R} ${CY + 16} L ${CX - R} ${CY + 16} Z`}
            fill="rgba(255, 255, 255, 0.72)"
            stroke="#334155"
            strokeWidth={1.6}
            style={{ pointerEvents: "auto", cursor: "grab" }}
            onPointerDown={handleDragBody}
          />
          {/* Inner cutout window for clear view of underlying canvas lines */}
          <path
            d={`M ${CX - R * 0.52} ${CY} A ${R * 0.52} ${R * 0.52} 0 0 1 ${CX + R * 0.52} ${CY} Z`}
            fill="rgba(241, 245, 249, 0.25)"
            stroke="#94a3b8"
            strokeWidth={0.9}
            strokeDasharray="3 3"
            style={{ pointerEvents: "none" }}
          />

          {/* Highlighted measured angle sector (or 90° square!) */}
          {sectorPath && (
            <path
              d={sectorPath}
              fill="rgba(37, 99, 235, 0.16)"
              stroke="#2563eb"
              strokeWidth={1.6}
              style={{ pointerEvents: "none" }}
            />
          )}

          {/* Baseline 0°–180° */}
          <line
            x1={CX - R}
            y1={CY}
            x2={CX + R}
            y2={CY}
            stroke="#0f172a"
            strokeWidth={1.2}
            style={{ pointerEvents: "none" }}
          />
          {/* 90° vertical guide */}
          <line
            x1={CX}
            y1={CY}
            x2={CX}
            y2={CY - R}
            stroke="#64748b"
            strokeWidth={0.9}
            strokeDasharray="4 3"
            style={{ pointerEvents: "none" }}
          />

          {/* 0°..180° Ticks + Dual Scale Labels (Outer: right=0°, Inner: left=0°) */}
          {ticks.map(({ deg, major, mid }) => {
            const rad = (-deg * Math.PI) / 180;
            const rOuter = R;
            const rInner = major ? R - 16 : mid ? R - 11 : R - 6;
            const x1 = CX + Math.cos(rad) * rOuter;
            const y1 = CY + Math.sin(rad) * rOuter;
            const x2 = CX + Math.cos(rad) * rInner;
            const y2 = CY + Math.sin(rad) * rInner;
            const rLblOuter = R - 26;
            const rLblInner = R - 41;
            const lx1 = CX + Math.cos(rad) * rLblOuter;
            const ly1 = CY + Math.sin(rad) * rLblOuter;
            const lx2 = CX + Math.cos(rad) * rLblInner;
            const ly2 = CY + Math.sin(rad) * rLblInner;
            return (
              <g key={deg} style={{ pointerEvents: "none" }}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={major ? "#0f172a" : "#64748b"}
                  strokeWidth={major ? 1.3 : mid ? 0.9 : 0.6}
                />
                {major && (
                  <>
                    <text
                      x={lx1}
                      y={ly1}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={9.5}
                      fontWeight={deg === 90 ? 800 : 700}
                      fill={deg === 90 ? "#dc2626" : "#0f172a"}
                      transform={`rotate(${90 - deg}, ${lx1}, ${ly1})`}
                    >
                      {deg}
                    </text>
                    {deg > 0 && deg < 180 && deg !== 90 && (
                      <text
                        x={lx2}
                        y={ly2}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={8}
                        fontWeight={600}
                        fill="#64748b"
                        transform={`rotate(${90 - deg}, ${lx2}, ${ly2})`}
                      >
                        {180 - deg}
                      </text>
                    )}
                  </>
                )}
              </g>
            );
          })}

          {/* Center Vertex Crosshair (⊕) */}
          <g style={{ pointerEvents: "auto", cursor: "grab" }} onPointerDown={handleDragBody}>
            <circle cx={CX} cy={CY} r={8} fill="rgba(239,68,68,0.12)" stroke="#dc2626" strokeWidth={1.5} />
            <line x1={CX - 10} y1={CY} x2={CX + 10} y2={CY} stroke="#dc2626" strokeWidth={1.3} />
            <line x1={CX} y1={CY - 10} x2={CX} y2={CY + 10} stroke="#dc2626" strokeWidth={1.3} />
          </g>

          {/* Interactive Measurement Arm (Blue Ray) */}
          <line
            x1={CX}
            y1={CY}
            x2={armEndX}
            y2={armEndY}
            stroke="#2563eb"
            strokeWidth={2.2}
            style={{ pointerEvents: "none" }}
          />
          <g
            data-testid="protractor-measure-handle"
            style={{ pointerEvents: "auto", cursor: "ew-resize" }}
            onPointerDown={handleMeasureDrag}
          >
            <circle cx={armEndX} cy={armEndY} r={10} fill="#2563eb" stroke="#ffffff" strokeWidth={2} />
            <text
              x={armEndX}
              y={armEndY}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={9}
              fontWeight={800}
              fill="#ffffff"
            >
              °
            </text>
          </g>

          {/* Rotate Handle on right baseline edge */}
          <g
            data-testid="protractor-rotate-handle"
            style={{ pointerEvents: "auto", cursor: "grab" }}
            onPointerDown={handleRotateDrag}
          >
            <circle cx={CX + R + 18} cy={CY} r={10} fill="#0f172a" stroke="#ffffff" strokeWidth={2} />
            <text
              x={CX + R + 18}
              y={CY}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={11}
              fontWeight={800}
              fill="#ffffff"
            >
              ↻
            </text>
          </g>
        </svg>
      </div>

      {/* Compact Control Pill right below baseline */}
      <div
        style={{ pointerEvents: "auto" }}
        onPointerDown={(e) => e.stopPropagation()}
        className="mx-auto mt-1 flex w-max flex-wrap items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3 py-1 text-[11px] font-semibold text-slate-700 shadow-lg backdrop-blur-md"
      >
        <span className={`rounded-full px-2 py-0.5 font-bold ${badge.color}`}>
          {measureDeg}° · {badge.label}
        </span>

        {/* Quick presets */}
        {[30, 45, 60, 90, 120, 180].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setMeasureDeg(d)}
            className={`rounded-md px-1.5 py-0.5 text-[10px] transition ${
              measureDeg === d
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-blue-50"
            }`}
          >
            {d}°
          </button>
        ))}

        <button
          type="button"
          onClick={() => setSnap5((s) => !s)}
          title="Snap kelipatan 5°"
          className={`rounded-md px-1.5 py-0.5 text-[10px] ${
            snap5 ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-500"
          }`}
        >
          {snap5 ? "Snap 5°" : "Bebas 1°"}
        </button>

        {rotationDeg !== 0 && (
          <button
            type="button"
            onClick={() => setRotationDeg(0)}
            title="Reset Rotasi Busur"
            className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 hover:bg-slate-200"
          >
            0° Putar
          </button>
        )}

        {onStampAngle && (
          <button
            type="button"
            data-testid="protractor-stamp-btn"
            onClick={() =>
              onStampAngle({
                screenVertexX: pos.x,
                screenVertexY: pos.y,
                baseRotationDeg: rotationDeg,
                measureAngleDeg: measureDeg,
                rayLengthPx: 160,
                angleTypeLabel: badge.label,
              })
            }
            className="rounded-full bg-blue-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm hover:bg-blue-700"
          >
            + Gambar Sudut
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          title="Tutup Busur"
          className="ml-0.5 rounded-full px-1.5 py-0.5 font-bold text-slate-400 hover:bg-red-50 hover:text-red-600"
        >
          ×
        </button>
      </div>
    </div>
  );
};

export default CanvasProtractorOverlay;
