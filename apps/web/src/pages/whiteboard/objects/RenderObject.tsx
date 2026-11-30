/**
 * RenderObject.tsx — P10-T05
 *
 * Performance-optimized object renderer for Konva canvas:
 * - React.memo with reference equality check on obj
 * - perfectDrawEnabled={false} for fill+stroke shapes
 * - shadowForStrokeEnabled={false}
 * - hitStrokeWidth <= 12
 * - listening={false} by default
 */
import React from "react";
import { Group, Rect, Circle, Line, Text as KonvaText, Arrow, Arc } from "react-konva";
import type Konva from "konva";
import type { BoardObject } from "@ai-classroom/whiteboard-core";
import {
  generateSketchyRectPaths,
  generateSketchyDiamondPaths,
  generateSketchyEllipsePaths,
  generateHachureSegments,
  getStrokeDashArray,
  resolveFontFamilyCss,
  type FillStyleKind,
  type FontFamilyKind,
  type RoughnessLevel,
  type StrokeStyleKind,
} from "@/lib/excalidrawEngine";
import { getCachedPlanarRegions } from "@/lib/regionPartition";
import { generateCanonical2DLabels } from "@ai-classroom/geometry-core";

export interface BoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function generateEllipsePoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  points = 32,
): number[] {
  const pts: number[] = [];
  for (let i = 0; i < points; i++) {
    const angle = (i * 2 * Math.PI) / points;
    pts.push(cx + rx * Math.cos(angle), cy + ry * Math.sin(angle));
  }
  return pts;
}

export function generateRegularPolygonPoints(
  cx: number,
  cy: number,
  r: number,
  sides: number,
): number[] {
  const pts: number[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = (i * 2 * Math.PI) / sides - Math.PI / 2;
    pts.push(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
  }
  return pts;
}

export function generateRhombusPoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): number[] {
  return [cx, cy - ry, cx + rx, cy, cx, cy + ry, cx - rx, cy];
}

export function generateStarPoints(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5,
): number[] {
  const pts: number[] = [];
  const step = Math.PI / points;
  for (let i = 0; i < 2 * points; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = i * step - Math.PI / 2;
    pts.push(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
  }
  return pts;
}

const CANONICAL_LABEL_2D_TYPES = new Set([
  "rect",
  "circle",
  "ellipse",
  "triangle",
  "rhombus",
  "trapezoid",
  "parallelogram",
  "kite",
  "pentagon",
  "hexagon",
  "polygon",
]);

function renderCanonical2DLabelNodes(obj: BoardObject, bbox: BoundingBox) {
  const raw = obj.props as Record<string, unknown>;
  if (raw.showCanonicalLabels === false) return null;
  if (!CANONICAL_LABEL_2D_TYPES.has(obj.object_type)) return null;
  if (Math.max(bbox.w, bbox.h) < 36) return null;
  const labels = generateCanonical2DLabels(obj.object_type, raw, 14).filter((l) => l.layer === 1);
  if (labels.length === 0) return null;
  return labels.map((lbl, idx) => (
    <KonvaText
      key={`canon-${obj.id}-${idx}`}
      x={lbl.labelPos.x - 5}
      y={lbl.labelPos.y - 7}
      text={lbl.label}
      fontSize={13}
      fontStyle="bold"
      fill="#0f172a"
      listening={false}
    />
  ));
}

export function computeObjectBbox(obj: BoardObject): BoundingBox {
  const p = obj.props as Record<string, unknown>;
  if (Array.isArray(p.multiSegments) && p.multiSegments.length > 0) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const seg of p.multiSegments as number[][]) {
      if (!Array.isArray(seg)) continue;
      for (let i = 0; i < seg.length - 1; i += 2) {
        if (seg[i] < minX) minX = seg[i];
        if (seg[i] > maxX) maxX = seg[i];
        if (seg[i + 1] < minY) minY = seg[i + 1];
        if (seg[i + 1] > maxY) maxY = seg[i + 1];
      }
    }
    if (isFinite(minX)) {
      return { x: minX, y: minY, w: Math.max(10, maxX - minX), h: Math.max(10, maxY - minY) };
    }
  }
  if (Array.isArray(p.customPoints) && p.customPoints.length >= 6) {
    const pts = p.customPoints as number[];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < pts.length; i += 2) {
      if (pts[i] < minX) minX = pts[i];
      if (pts[i] > maxX) maxX = pts[i];
      if (pts[i + 1] < minY) minY = pts[i + 1];
      if (pts[i + 1] > maxY) maxY = pts[i + 1];
    }
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }
  const pn = obj.props as Record<string, number & string>;
  switch (obj.object_type) {
    case "frame":
    case "rect": {
      const x = Number(pn.x ?? 0);
      const y = Number(pn.y ?? 0);
      const w = Number(pn.w ?? pn.width ?? 100);
      const h = Number(pn.h ?? pn.height ?? 60);
      return { x, y, w, h };
    }
    case "circle": {
      const cx = Number(p.x ?? 0);
      const cy = Number(p.y ?? 0);
      const r = Number(p.r ?? p.radius ?? 40);
      return { x: cx - r, y: cy - r, w: r * 2, h: r * 2 };
    }
    case "ellipse": {
      const cx = Number(p.cx ?? p.x ?? 0);
      const cy = Number(p.cy ?? p.y ?? 0);
      const rx = Number(p.rx ?? (p.w ? Number(p.w) / 2 : 50));
      const ry = Number(p.ry ?? (p.h ? Number(p.h) / 2 : 30));
      return { x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2 };
    }
    case "rhombus": {
      const cx = Number(p.cx ?? p.x ?? 0);
      const cy = Number(p.cy ?? p.y ?? 0);
      const rx = Number(p.rx ?? (p.w ? Number(p.w) / 2 : 40));
      const ry = Number(p.ry ?? (p.h ? Number(p.h) / 2 : 50));
      return { x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2 };
    }
    case "pentagon":
    case "hexagon":
    case "polygon": {
      const cx = Number(p.cx ?? p.x ?? 0);
      const cy = Number(p.cy ?? p.y ?? 0);
      const r = Number(p.r ?? 40);
      return { x: cx - r, y: cy - r, w: r * 2, h: r * 2 };
    }
    case "star": {
      const cx = Number(p.cx ?? p.x ?? 0);
      const cy = Number(p.cy ?? p.y ?? 0);
      const outerR = Number(p.outerR ?? (p.r ?? 45));
      return { x: cx - outerR, y: cy - outerR, w: outerR * 2, h: outerR * 2 };
    }
    case "triangle": {
      const xs = [Number(p.x1 ?? 0), Number(p.x2 ?? 50), Number(p.x3 ?? 100)];
      const ys = [Number(p.y1 ?? 0), Number(p.y2 ?? 80), Number(p.y3 ?? 0)];
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    }
    case "arrow":
    case "line": {
      const x1 = Number(p.x1 ?? 0);
      const y1 = Number(p.y1 ?? 0);
      const x2 = Number(p.x2 ?? 100);
      const y2 = Number(p.y2 ?? 100);
      const minX = Math.min(x1, x2);
      const minY = Math.min(y1, y2);
      return { x: minX, y: minY, w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) };
    }
    case "right_angle_marker":
    case "angle_arc": {
      const vx = Number(p.vx ?? p.x ?? 0);
      const vy = Number(p.vy ?? p.y ?? 0);
      const r = Number(p.radius ?? p.size ?? 30) + 12;
      return { x: vx - r, y: vy - r, w: r * 2, h: r * 2 };
    }
    case "text":
    case "annotation": {
      const x = Number(p.x ?? 0);
      const y = Number(p.y ?? 0);
      const fontSize = Number(p.fontSize ?? 16);
      const text = String(p.text ?? "");
      const lines = text.split("\n");
      const maxChars = Math.max(1, ...lines.map((l) => l.length));
      return {
        x,
        y,
        w: Math.max(fontSize * 1.5, Math.ceil(maxChars * fontSize * 0.56 + 8)),
        h: Math.max(fontSize * 1.35, Math.ceil(lines.length * fontSize * 1.35)),
      };
    }
    default:
      return { x: 0, y: 0, w: 100, h: 100 };
  }
}

export interface RenderObjectProps {
  obj: BoardObject;
  onNodeRef?: (id: string, node: Konva.Node | null, bbox: BoundingBox) => void;
  listening?: boolean;
}

function RenderObjectComponent({ obj, onNodeRef, listening = false }: RenderObjectProps) {
  const p = obj.props as Record<string, number & string>;
  const rawEx = obj.props as Record<string, unknown>;
  const strokeW = Number(p.strokeWidth ?? 2);
  const hitW = Math.min(12, strokeW + 6);
  const rotRad = Number(p.rotation ?? 0);
  const rotDeg = Number.isFinite(rotRad) ? (rotRad * 180) / Math.PI : 0;
  const exOpacityRaw = typeof rawEx.opacity === "number" ? rawEx.opacity : 100;
  const exOpacity = exOpacityRaw <= 1 ? Math.max(0.05, exOpacityRaw) : Math.max(0.05, Math.min(1, exOpacityRaw / 100));
  const strokeStyle = (rawEx.strokeStyle as StrokeStyleKind) ?? "solid";
  const dashArr = getStrokeDashArray(strokeStyle, strokeW);
  const roughness = (typeof rawEx.roughness === "number" ? rawEx.roughness : 0) as RoughnessLevel;
  const fillStyle = (rawEx.fillStyle as FillStyleKind) ?? "solid";
  const roundness = (rawEx.roundness as "sharp" | "round") ?? "sharp";
  const fontFamily = resolveFontFamilyCss((rawEx.fontFamily as FontFamilyKind) ?? "sans");
  const shapeLabel = typeof rawEx.label === "string" && rawEx.label.trim().length > 0 ? rawEx.label : null;
  const bbox = computeObjectBbox(obj);
  const pivotX = bbox.x + bbox.w / 2;
  const pivotY = bbox.y + bbox.h / 2;
  const lineRotProps =
    Math.abs(rotDeg) > 1e-3
      ? { x: pivotX, y: pivotY, offsetX: pivotX, offsetY: pivotY, rotation: rotDeg }
      : {};

  const refCallback = (node: Konva.Node | null) => {
    if (onNodeRef) {
      onNodeRef(obj.id, node, bbox);
    }
  };

  // Custom editable polygon vertices (created when double-clicking corners/edges or dragging vertices)
  const rawProps = obj.props as Record<string, unknown>;
  if (Array.isArray(rawProps.multiSegments) && rawProps.multiSegments.length > 0) {
    const segs = rawProps.multiSegments as number[][];
    const regionFills =
      typeof rawProps.regionFills === "object" && rawProps.regionFills !== null
        ? (rawProps.regionFills as Record<string, string>)
        : null;
    const activeRegionIdx =
      typeof rawProps.activeRegionIndex === "number" ? rawProps.activeRegionIndex : -1;
    const activeSegmentIdx =
      typeof rawProps.activeSegmentIndex === "number" ? rawProps.activeSegmentIndex : -1;
    const groupedLabels = Array.isArray(rawProps.groupedLabels)
      ? (rawProps.groupedLabels as Array<{
          x: number;
          y: number;
          text: string;
          fontSize?: number;
          fontFamily?: string;
          fill?: string;
          stroke?: string;
        }>)
      : [];
    const regions =
      (regionFills && Object.keys(regionFills).length > 0) || activeRegionIdx >= 0
        ? getCachedPlanarRegions(segs)
        : [];
    return (
      <Group id={obj.id} ref={refCallback} opacity={exOpacity} listening={listening} {...lineRotProps}>
        {/* Per-region background fills (e.g. 1/2, 2/4, 4/8 fraction slices & cube faces!) */}
        {regions.map((reg) => {
          const fillCol = regionFills?.[String(reg.index)];
          const isActive = reg.index === activeRegionIdx;
          if (!fillCol && !isActive) return null;
          return (
            <Line
              key={`reg-${reg.index}`}
              points={reg.points}
              closed
              fill={fillCol && fillCol !== "transparent" ? fillCol : "rgba(79, 70, 229, 0.08)"}
              stroke={isActive ? "rgba(79, 70, 229, 0.55)" : undefined}
              strokeWidth={isActive ? 1.5 : 0}
              listening={false}
              perfectDrawEnabled={false}
              shadowForStrokeEnabled={false}
            />
          );
        })}
        {/* Highlight halo for individually selected edge inside the group */}
        {activeSegmentIdx >= 0 && segs[activeSegmentIdx] && (
          <Line
            points={segs[activeSegmentIdx]}
            closed={false}
            stroke="rgba(79, 70, 229, 0.45)"
            strokeWidth={strokeW + 6}
            lineCap="round"
            lineJoin="round"
            listening={false}
            perfectDrawEnabled={false}
            shadowForStrokeEnabled={false}
          />
        )}
        {/* Crisp vector outline & divider segments on top (preserving per-segment dashed/solid style & strokeWidth!) */}
        {segs.map((seg, idx) => {
          const segMeta = Array.isArray(rawProps.multiSegmentStyles)
            ? (rawProps.multiSegmentStyles[idx] as { strokeStyle?: string; stroke?: string; strokeWidth?: number } | undefined)
            : undefined;
          const segDash =
            segMeta?.strokeStyle === "dashed"
              ? [8, 6]
              : segMeta?.strokeStyle === "dotted"
                ? [2, 5]
                : segMeta?.strokeStyle === "solid"
                  ? undefined
                  : dashArr;
          const segWidth = typeof segMeta?.strokeWidth === "number" ? segMeta.strokeWidth : strokeW;
          const segStroke = segMeta?.stroke ?? p.stroke ?? "#0f172a";
          return (
            <Line
              key={idx}
              points={seg}
              closed={false}
              stroke={segStroke}
              strokeWidth={segWidth}
              dash={segDash}
              lineCap="round"
              lineJoin="round"
              listening={listening}
              perfectDrawEnabled={false}
              shadowForStrokeEnabled={false}
              hitStrokeWidth={hitW}
            />
          );
        })}
        {/* Grouped text labels (e.g. cube vertices A, B, C, D, E, F, G, H) */}
        {groupedLabels.map((lbl, li) => (
          <KonvaText
            key={`glbl-${li}`}
            x={lbl.x}
            y={lbl.y}
            text={lbl.text}
            fontSize={lbl.fontSize ?? 16}
            fontFamily={
              lbl.fontFamily === "mono"
                ? "ui-monospace, monospace"
                : lbl.fontFamily === "sans"
                  ? "Inter, system-ui, sans-serif"
                  : fontFamily
            }
            fill={lbl.stroke ?? lbl.fill ?? "#0f172a"}
            listening={false}
          />
        ))}
      </Group>
    );
  }
  if (Array.isArray(rawProps.customPoints) && rawProps.customPoints.length >= 6) {
    return (
      <Line
        id={obj.id}
        ref={refCallback}
        points={rawProps.customPoints as number[]}
        closed
        fill={p.fill ?? "transparent"}
        stroke={p.stroke ?? "#0f172a"}
        strokeWidth={strokeW}
        lineCap="round"
        lineJoin="round"
        listening={listening}
        perfectDrawEnabled={false}
        shadowForStrokeEnabled={false}
        hitStrokeWidth={hitW}
        {...lineRotProps}
      />
    );
  }

  switch (obj.object_type) {
    case "frame": {
      const fw = Number(p.w ?? p.width ?? 420);
      const fh = Number(p.h ?? p.height ?? 300);
      const fx = Number(p.x ?? 0);
      const fy = Number(p.y ?? 0);
      const title = shapeLabel ?? "Frame 1";
      return (
        <Group id={obj.id} ref={refCallback} opacity={exOpacity} listening={listening}>
          <KonvaText
            x={fx + 4}
            y={fy - 20}
            text={title}
            fontSize={12}
            fontStyle="bold"
            fill="#64748b"
            listening={false}
          />
          <Rect
            x={fx}
            y={fy}
            width={fw}
            height={fh}
            cornerRadius={12}
            fill={p.fill && p.fill !== "transparent" ? p.fill : "rgba(248, 250, 252, 0.45)"}
            stroke={p.stroke ?? "#94a3b8"}
            strokeWidth={1.8}
            dash={[8, 5]}
            perfectDrawEnabled={false}
            shadowForStrokeEnabled={false}
          />
        </Group>
      );
    }
    case "rect": {
      const rw = Number(p.w ?? p.width ?? 100);
      const rh = Number(p.h ?? p.height ?? 60);
      const rx = Number(p.x ?? 0);
      const ry = Number(p.y ?? 0);
      const fillVal = p.fill ?? "transparent";
      const useHachure = fillVal !== "transparent" && fillStyle !== "solid";
      const hachureSegs = useHachure ? generateHachureSegments(rx, ry, rw, rh, fillStyle, 11) : [];
      const roughPaths = roughness > 0 ? generateSketchyRectPaths(rx, ry, rw, rh, roughness, obj.id) : null;

      const canonLabels = renderCanonical2DLabelNodes(obj, { x: rx, y: ry, w: rw, h: rh });
      if (roughPaths || useHachure || shapeLabel || canonLabels) {
        return (
          <Group
            id={obj.id}
            ref={refCallback}
            x={rx + rw / 2}
            y={ry + rh / 2}
            offsetX={rx + rw / 2}
            offsetY={ry + rh / 2}
            rotation={rotDeg}
            opacity={exOpacity}
            listening={listening}
          >
            <Rect
              x={rx}
              y={ry}
              width={rw}
              height={rh}
              cornerRadius={roundness === "round" ? 10 : 0}
              fill={useHachure ? "transparent" : fillVal}
              stroke={roughPaths ? "transparent" : (p.stroke ?? "#6366f1")}
              strokeWidth={strokeW}
              dash={dashArr}
              perfectDrawEnabled={false}
              shadowForStrokeEnabled={false}
              hitStrokeWidth={hitW}
            />
            {hachureSegs.map((seg, i) => (
              <Line
                key={`h-${i}`}
                points={seg}
                stroke={fillVal}
                strokeWidth={2}
                lineCap="round"
                listening={false}
                perfectDrawEnabled={false}
              />
            ))}
            {roughPaths?.map((pts, i) => (
              <Line
                key={`r-${i}`}
                points={pts}
                stroke={p.stroke ?? "#1e1e1e"}
                strokeWidth={strokeW}
                dash={dashArr}
                tension={0.35}
                lineCap="round"
                lineJoin="round"
                listening={false}
                perfectDrawEnabled={false}
              />
            ))}
            {shapeLabel && (
              <KonvaText
                x={rx + 8}
                y={ry + rh / 2 - 9}
                width={Math.max(20, rw - 16)}
                align="center"
                text={shapeLabel}
                fontSize={14}
                fontFamily={fontFamily}
                fontStyle="bold"
                fill={p.stroke ?? "#1e1e1e"}
                listening={false}
              />
            )}
            {canonLabels}
          </Group>
        );
      }

      return (
        <Rect
          id={obj.id}
          ref={refCallback}
          x={rx + rw / 2}
          y={ry + rh / 2}
          offsetX={rw / 2}
          offsetY={rh / 2}
          width={rw}
          height={rh}
          cornerRadius={roundness === "round" ? 10 : 0}
          fill={fillVal}
          stroke={p.stroke ?? "#6366f1"}
          strokeWidth={strokeW}
          dash={dashArr}
          opacity={exOpacity}
          rotation={rotDeg}
          listening={listening}
          perfectDrawEnabled={false}
          shadowForStrokeEnabled={false}
          hitStrokeWidth={hitW}
        />
      );
    }
    case "circle": {
      const cx = Number(p.x ?? 0);
      const cy = Number(p.y ?? 0);
      const cr = Number(p.r ?? p.radius ?? 40);
      const canonLabels = renderCanonical2DLabelNodes(obj, { x: cx - cr, y: cy - cr, w: cr * 2, h: cr * 2 });
      return (
        <Group id={obj.id} ref={refCallback} opacity={exOpacity} listening={listening}>
          <Circle
            x={cx}
            y={cy}
            radius={cr}
            fill={p.fill ?? "transparent"}
            stroke={p.stroke ?? "#6366f1"}
            strokeWidth={strokeW}
            dash={dashArr}
            perfectDrawEnabled={false}
            shadowForStrokeEnabled={false}
            hitStrokeWidth={hitW}
          />
          {canonLabels}
        </Group>
      );
    }
    case "ellipse": {
      const cx = Number(p.cx ?? p.x ?? 0);
      const cy = Number(p.cy ?? p.y ?? 0);
      const rx = Number(p.rx ?? (p.w ? Number(p.w) / 2 : 50));
      const ry = Number(p.ry ?? (p.h ? Number(p.h) / 2 : 30));
      const roughPaths = roughness > 0 ? generateSketchyEllipsePaths(cx, cy, rx, ry, roughness, obj.id) : null;
      return (
        <Group id={obj.id} ref={refCallback} opacity={exOpacity} listening={listening} {...lineRotProps}>
          <Line
            points={generateEllipsePoints(cx, cy, rx, ry)}
            closed
            fill={p.fill ?? "transparent"}
            stroke={roughPaths ? "transparent" : (p.stroke ?? "#6366f1")}
            strokeWidth={strokeW}
            dash={dashArr}
            perfectDrawEnabled={false}
            shadowForStrokeEnabled={false}
            hitStrokeWidth={hitW}
          />
          {roughPaths?.map((pts, i) => (
            <Line
              key={`re-${i}`}
              points={pts}
              stroke={p.stroke ?? "#1e1e1e"}
              strokeWidth={strokeW}
              dash={dashArr}
              tension={0.35}
              lineCap="round"
              listening={false}
              perfectDrawEnabled={false}
            />
          ))}
          {shapeLabel && (
            <KonvaText
              x={cx - rx + 6}
              y={cy - 9}
              width={Math.max(20, rx * 2 - 12)}
              align="center"
              text={shapeLabel}
              fontSize={13}
              fontFamily={fontFamily}
              fontStyle="bold"
              fill={p.stroke ?? "#1e1e1e"}
              listening={false}
            />
          )}
          {renderCanonical2DLabelNodes(obj, { x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2 })}
        </Group>
      );
    }
    case "triangle": {
      const triPts = [p.x1 ?? 0, p.y1 ?? 0, p.x2 ?? 50, p.y2 ?? 80, p.x3 ?? 100, p.y3 ?? 0];
      const triBbox = computeObjectBbox(obj);
      const canonLabels = renderCanonical2DLabelNodes(obj, triBbox);
      return (
        <Group id={obj.id} ref={refCallback} opacity={exOpacity} listening={listening} {...lineRotProps}>
          <Line
            points={triPts}
            closed
            fill={p.fill ?? "transparent"}
            stroke={p.stroke ?? "#6366f1"}
            strokeWidth={strokeW}
            dash={dashArr}
            lineCap="round"
            lineJoin="round"
            perfectDrawEnabled={false}
            shadowForStrokeEnabled={false}
            hitStrokeWidth={hitW}
          />
          {canonLabels}
        </Group>
      );
    }
    case "rhombus": {
      const cx = Number(p.cx ?? p.x ?? 0);
      const cy = Number(p.cy ?? p.y ?? 0);
      const rx = Number(p.rx ?? (p.w ? Number(p.w) / 2 : 40));
      const ry = Number(p.ry ?? (p.h ? Number(p.h) / 2 : 50));
      const roughPaths = roughness > 0 ? generateSketchyDiamondPaths(cx, cy, rx, ry, roughness, obj.id) : null;
      return (
        <Group id={obj.id} ref={refCallback} opacity={exOpacity} listening={listening} {...lineRotProps}>
          <Line
            points={generateRhombusPoints(cx, cy, rx, ry)}
            closed
            fill={p.fill ?? "transparent"}
            stroke={roughPaths ? "transparent" : (p.stroke ?? "#6366f1")}
            strokeWidth={strokeW}
            dash={dashArr}
            lineCap="round"
            lineJoin="round"
            perfectDrawEnabled={false}
            shadowForStrokeEnabled={false}
            hitStrokeWidth={hitW}
          />
          {roughPaths?.map((pts, i) => (
            <Line
              key={`rd-${i}`}
              points={pts}
              stroke={p.stroke ?? "#1e1e1e"}
              strokeWidth={strokeW}
              dash={dashArr}
              tension={0.35}
              lineCap="round"
              listening={false}
              perfectDrawEnabled={false}
            />
          ))}
          {shapeLabel && (
            <KonvaText
              x={cx - rx + 8}
              y={cy - 8}
              width={Math.max(20, rx * 2 - 16)}
              align="center"
              text={shapeLabel}
              fontSize={12}
              fontFamily={fontFamily}
              fontStyle="bold"
              fill={p.stroke ?? "#1e1e1e"}
              listening={false}
            />
          )}
          {renderCanonical2DLabelNodes(obj, { x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2 })}
        </Group>
      );
    }
    case "trapezoid": {
      const cx = Number(p.cx ?? p.x ?? 0);
      const cy = Number(p.cy ?? p.y ?? 0);
      const bottomW = Number(p.bottomW ?? p.w ?? 120);
      const topW = Number(p.topW ?? bottomW * 0.6);
      const h = Number(p.h ?? 80);
      return (
        <Group id={obj.id} ref={refCallback} opacity={exOpacity} listening={listening} {...lineRotProps}>
          <Line
            points={[
              cx - topW / 2, cy - h / 2,
              cx + topW / 2, cy - h / 2,
              cx + bottomW / 2, cy + h / 2,
              cx - bottomW / 2, cy + h / 2,
            ]}
            closed
            fill={p.fill ?? "transparent"}
            stroke={p.stroke ?? "#6366f1"}
            strokeWidth={strokeW}
            lineCap="round"
            lineJoin="round"
            perfectDrawEnabled={false}
            shadowForStrokeEnabled={false}
            hitStrokeWidth={hitW}
          />
          {renderCanonical2DLabelNodes(obj, { x: cx - bottomW / 2, y: cy - h / 2, w: bottomW, h })}
        </Group>
      );
    }
    case "parallelogram": {
      const cx = Number(p.cx ?? p.x ?? 0);
      const cy = Number(p.cy ?? p.y ?? 0);
      const w = Number(p.w ?? 120);
      const h = Number(p.h ?? 70);
      const skew = Number(p.skew ?? 24);
      return (
        <Group id={obj.id} ref={refCallback} opacity={exOpacity} listening={listening} {...lineRotProps}>
          <Line
            points={[
              cx - w / 2 + skew, cy - h / 2,
              cx + w / 2, cy - h / 2,
              cx + w / 2 - skew, cy + h / 2,
              cx - w / 2, cy + h / 2,
            ]}
            closed
            fill={p.fill ?? "transparent"}
            stroke={p.stroke ?? "#6366f1"}
            strokeWidth={strokeW}
            lineCap="round"
            lineJoin="round"
            perfectDrawEnabled={false}
            shadowForStrokeEnabled={false}
            hitStrokeWidth={hitW}
          />
          {renderCanonical2DLabelNodes(obj, { x: cx - w / 2, y: cy - h / 2, w, h })}
        </Group>
      );
    }
    case "kite": {
      const cx = Number(p.cx ?? p.x ?? 0);
      const cy = Number(p.cy ?? p.y ?? 0);
      const w = Number(p.w ?? 90);
      const h = Number(p.h ?? 120);
      return (
        <Group id={obj.id} ref={refCallback} opacity={exOpacity} listening={listening} {...lineRotProps}>
          <Line
            points={[
              cx, cy - h / 2,
              cx + w / 2, cy - h * 0.12,
              cx, cy + h / 2,
              cx - w / 2, cy - h * 0.12,
            ]}
            closed
            fill={p.fill ?? "transparent"}
            stroke={p.stroke ?? "#6366f1"}
            strokeWidth={strokeW}
            lineCap="round"
            lineJoin="round"
            perfectDrawEnabled={false}
            shadowForStrokeEnabled={false}
            hitStrokeWidth={hitW}
          />
          {renderCanonical2DLabelNodes(obj, { x: cx - w / 2, y: cy - h / 2, w, h })}
        </Group>
      );
    }
    case "pentagon": {
      const cx = Number(p.cx ?? p.x ?? 0);
      const cy = Number(p.cy ?? p.y ?? 0);
      const r = Number(p.r ?? 40);
      return (
        <Group id={obj.id} ref={refCallback} opacity={exOpacity} listening={listening}>
          <Line
            points={generateRegularPolygonPoints(cx, cy, r, 5)}
            closed
            fill={p.fill ?? "transparent"}
            stroke={p.stroke ?? "#6366f1"}
            strokeWidth={strokeW}
            lineCap="round"
            lineJoin="round"
            perfectDrawEnabled={false}
            shadowForStrokeEnabled={false}
            hitStrokeWidth={hitW}
          />
          {renderCanonical2DLabelNodes(obj, { x: cx - r, y: cy - r, w: r * 2, h: r * 2 })}
        </Group>
      );
    }
    case "hexagon": {
      const cx = Number(p.cx ?? p.x ?? 0);
      const cy = Number(p.cy ?? p.y ?? 0);
      const r = Number(p.r ?? 40);
      return (
        <Group id={obj.id} ref={refCallback} opacity={exOpacity} listening={listening}>
          <Line
            points={generateRegularPolygonPoints(cx, cy, r, 6)}
            closed
            fill={p.fill ?? "transparent"}
            stroke={p.stroke ?? "#6366f1"}
            strokeWidth={strokeW}
            lineCap="round"
            lineJoin="round"
            perfectDrawEnabled={false}
            shadowForStrokeEnabled={false}
            hitStrokeWidth={hitW}
          />
          {renderCanonical2DLabelNodes(obj, { x: cx - r, y: cy - r, w: r * 2, h: r * 2 })}
        </Group>
      );
    }
    case "star": {
      const cx = Number(p.cx ?? p.x ?? 0);
      const cy = Number(p.cy ?? p.y ?? 0);
      const outerR = Number(p.outerR ?? (p.r ?? 45));
      const innerR = Number(p.innerR ?? outerR / 2.2);
      return (
        <Line
          id={obj.id}
          ref={refCallback}
          points={generateStarPoints(cx, cy, outerR, innerR)}
          closed
          fill={p.fill ?? "transparent"}
          stroke={p.stroke ?? "#6366f1"}
          strokeWidth={strokeW}
          lineCap="round"
          lineJoin="round"
          listening={listening}
          perfectDrawEnabled={false}
          shadowForStrokeEnabled={false}
          hitStrokeWidth={hitW}
        />
      );
    }
    case "polygon": {
      const cx = Number(p.cx ?? p.x ?? 0);
      const cy = Number(p.cy ?? p.y ?? 0);
      const r = Number(p.r ?? 40);
      const sides = Number(p.sides ?? 5);
      return (
        <Line
          id={obj.id}
          ref={refCallback}
          points={generateRegularPolygonPoints(cx, cy, r, sides)}
          closed
          fill={p.fill ?? "transparent"}
          stroke={p.stroke ?? "#6366f1"}
          strokeWidth={strokeW}
          lineCap="round"
          lineJoin="round"
          listening={listening}
          perfectDrawEnabled={false}
          shadowForStrokeEnabled={false}
          hitStrokeWidth={hitW}
        />
      );
    }
    case "arrow":
      return (
        <Arrow
          id={obj.id}
          ref={refCallback}
          points={[p.x1 ?? 0, p.y1 ?? 0, p.x2 ?? 100, p.y2 ?? 100]}
          stroke={p.stroke ?? "#6366f1"}
          strokeWidth={strokeW}
          dash={dashArr}
          opacity={exOpacity}
          fill={p.stroke ?? "#6366f1"}
          pointerLength={10}
          pointerWidth={8}
          lineCap="round"
          listening={listening}
          perfectDrawEnabled={false}
          shadowForStrokeEnabled={false}
          hitStrokeWidth={hitW}
        />
      );
    case "line":
      return (
        <Line
          id={obj.id}
          ref={refCallback}
          points={[p.x1 ?? 0, p.y1 ?? 0, p.x2 ?? 100, p.y2 ?? 100]}
          stroke={p.stroke ?? "#6366f1"}
          strokeWidth={strokeW}
          dash={dashArr}
          opacity={exOpacity}
          lineCap="round"
          lineJoin="round"
          listening={listening}
          perfectDrawEnabled={false}
          shadowForStrokeEnabled={false}
          hitStrokeWidth={hitW}
        />
      );
    case "right_angle_marker": {
      const vx = Number(p.vx ?? p.x ?? 0);
      const vy = Number(p.vy ?? p.y ?? 0);
      const u1x = Number(p.u1x ?? 1);
      const u1y = Number(p.u1y ?? 0);
      const u2x = Number(p.u2x ?? 0);
      const u2y = Number(p.u2y ?? -1);
      const sz = Number(p.size ?? p.radius ?? 24);
      const p1x = vx + u1x * sz;
      const p1y = vy + u1y * sz;
      const cornerX = vx + (u1x + u2x) * sz;
      const cornerY = vy + (u1y + u2y) * sz;
      const p2x = vx + u2x * sz;
      const p2y = vy + u2y * sz;
      const label = String(p.label ?? "90°");
      const bisX = u1x + u2x;
      const bisY = u1y + u2y;
      const bisLen = Math.hypot(bisX, bisY) || 1;
      const pillW = Math.max(30, label.length * 8 + 10);
      const pillH = 18;
      const lcx = vx + (bisX / bisLen) * (sz * 1.75);
      const lcy = vy + (bisY / bisLen) * (sz * 1.75);
      const strokeColor = String(p.stroke ?? "#2563eb");
      return (
        <Group id={obj.id} ref={refCallback} listening={listening}>
          <Line
            points={[vx, vy, p1x, p1y, cornerX, cornerY, p2x, p2y]}
            closed
            fill="rgba(37, 99, 235, 0.14)"
            stroke="transparent"
            listening={false}
          />
          <Line
            points={[p1x, p1y, cornerX, cornerY, p2x, p2y]}
            stroke={strokeColor}
            strokeWidth={Math.max(2, strokeW)}
            lineCap="round"
            lineJoin="miter"
            listening={listening}
            perfectDrawEnabled={false}
            shadowForStrokeEnabled={false}
            hitStrokeWidth={hitW}
          />
          <Rect
            x={lcx - pillW / 2}
            y={lcy - pillH / 2}
            width={pillW}
            height={pillH}
            cornerRadius={5}
            fill="rgba(255, 255, 255, 0.94)"
            stroke="rgba(37, 99, 235, 0.25)"
            strokeWidth={1}
            listening={false}
          />
          <KonvaText
            x={lcx - pillW / 2}
            y={lcy - pillH / 2 + 2}
            width={pillW}
            align="center"
            text={label}
            fontSize={12}
            fontStyle="bold"
            fontFamily="Inter, system-ui, sans-serif"
            fill={strokeColor}
            listening={false}
          />
        </Group>
      );
    }
    case "angle_arc": {
      const vx = Number(p.vx ?? p.x ?? 0);
      const vy = Number(p.vy ?? p.y ?? 0);
      const rawRadius = Number(p.radius ?? 30);
      const startAngle = Number(p.startAngle ?? 0);
      const sweepAngle = Number(p.sweepAngle ?? 45);
      // For narrow acute angles (< 30°), expand arc radius & push label outward with crisp white pill!
      const isNarrow = sweepAngle < 30;
      const radius = isNarrow ? Math.max(rawRadius, 46) : rawRadius;
      const label = String(p.label ?? `${Math.round(sweepAngle)}°`);
      const strokeColor = String(p.stroke ?? "#2563eb");
      const midRad = ((startAngle + sweepAngle / 2) * Math.PI) / 180;
      const labelDist = isNarrow ? radius + 30 : radius + 20;
      const pillW = Math.max(32, label.length * 8 + 10);
      const pillH = 19;
      const lcx = vx + Math.cos(midRad) * labelDist;
      const lcy = vy + Math.sin(midRad) * labelDist;
      return (
        <Group id={obj.id} ref={refCallback} listening={listening}>
          <Arc
            x={vx}
            y={vy}
            innerRadius={0}
            outerRadius={radius}
            angle={sweepAngle}
            rotation={startAngle}
            fill="rgba(37, 99, 235, 0.14)"
            stroke="transparent"
            listening={false}
          />
          <Arc
            x={vx}
            y={vy}
            innerRadius={radius}
            outerRadius={radius}
            angle={sweepAngle}
            rotation={startAngle}
            stroke={strokeColor}
            strokeWidth={Math.max(2, strokeW)}
            listening={listening}
            perfectDrawEnabled={false}
            shadowForStrokeEnabled={false}
            hitStrokeWidth={hitW}
          />
          <Rect
            x={lcx - pillW / 2}
            y={lcy - pillH / 2}
            width={pillW}
            height={pillH}
            cornerRadius={5}
            fill="rgba(255, 255, 255, 0.95)"
            stroke="rgba(37, 99, 235, 0.28)"
            strokeWidth={1}
            listening={false}
          />
          <KonvaText
            x={lcx - pillW / 2}
            y={lcy - pillH / 2 + 3}
            width={pillW}
            align="center"
            text={label}
            fontSize={12}
            fontStyle="bold"
            fontFamily="Inter, system-ui, sans-serif"
            fill={strokeColor}
            listening={false}
          />
        </Group>
      );
    }
    case "text":
    case "annotation":
      return (
        <KonvaText
          id={obj.id}
          ref={refCallback}
          x={p.x ?? 0}
          y={p.y ?? 0}
          text={String(p.text ?? obj.props.text ?? "")}
          fontSize={Number(p.fontSize ?? 16)}
          fontFamily={fontFamily}
          opacity={exOpacity}
          fill={String(p.stroke ?? p.fill ?? "#0f172a")}
          listening={listening}
        />
      );
    default:
      return null;
  }
}

export const RenderObject = React.memo(
  RenderObjectComponent,
  (prev, next) => prev.obj === next.obj && prev.listening === next.listening,
);

export default RenderObject;
