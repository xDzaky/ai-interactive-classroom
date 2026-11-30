/**
 * cartesianTypes.ts — V13 Canonical Schemas for:
 * 1. Interactive Cartesian Plane & Geometric Transformation Studio (`viz_cartesian`)
 * 2. Clean Core Math Visual Builders (`viz_angle_lab`, `viz_circle_anatomy`, `viz_symmetry_lab`,
 *    `viz_pemdas`, `viz_fraction_ratio`, `viz_algebra_studio`)
 */
import { z } from "zod";

export const TransformOpSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("translate"),
    dx: z.number(),
    dy: z.number(),
  }),
  z.object({
    kind: z.literal("reflect"),
    axis: z.enum(["x", "y", "origin", "y=x", "y=-x", "x=k", "y=h"]),
    k: z.number().optional(),
  }),
  z.object({
    kind: z.literal("rotate"),
    center: z.tuple([z.number(), z.number()]),
    angleDeg: z.number(),
  }),
  z.object({
    kind: z.literal("dilate"),
    center: z.tuple([z.number(), z.number()]),
    scale: z.number(),
  }),
]);
export type TransformOp = z.infer<typeof TransformOpSchema>;

export const CartesianEntitySchema = z.object({
  id: z.string(),
  type: z.enum(["point", "segment", "polygon", "vector"]),
  label: z.string(),
  coords: z.array(z.tuple([z.number(), z.number()])),
  color: z.string().default("#2563EB"),
});
export type CartesianEntity = z.infer<typeof CartesianEntitySchema>;

export const CartesianPlanePropsSchema = z.object({
  x: z.number().optional(),
  y: z.number().optional(),
  cx: z.number(),
  cy: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  w: z.number().positive().optional(),
  h: z.number().positive().optional(),
  rotation: z.number().default(0),
  xRange: z.tuple([z.number(), z.number()]).default([-6, 6]),
  yRange: z.tuple([z.number(), z.number()]).default([-5, 5]),
  gridStep: z.number().positive().default(1),
  snapToGrid: z.boolean().default(true),
  entities: z.array(CartesianEntitySchema).default([]),
  transforms: z.array(TransformOpSchema).default([]),
  animationT: z.number().min(0).max(1).default(1),
  showProjections: z.boolean().default(true),
  showConnectorGuides: z.boolean().default(true),
  showSideTable: z.boolean().default(true),
  showMatrixCard: z.boolean().default(true),
  cleanMode: z.boolean().default(false),
});
export type CartesianPlaneProps = z.infer<typeof CartesianPlanePropsSchema>;

export function createDefaultCartesianPlaneProps(
  opts?: Partial<CartesianPlaneProps>,
): CartesianPlaneProps {
  const isClean = opts?.cleanMode ?? false;
  const x = opts?.x ?? 180;
  const y = opts?.y ?? 90;
  const width = opts?.width ?? (isClean ? 460 : 740);
  const height = opts?.height ?? (isClean ? 460 : 470);
  return {
    x,
    y,
    cx: opts?.cx ?? x + width / 2,
    cy: opts?.cy ?? y + height / 2,
    width,
    height,
    w: opts?.w ?? width,
    h: opts?.h ?? height,
    rotation: opts?.rotation ?? 0,
    xRange: opts?.xRange ?? (isClean ? [-10, 10] : [-6, 6]),
    yRange: opts?.yRange ?? (isClean ? [-10, 10] : [-5, 5]),
    gridStep: opts?.gridStep ?? 1,
    snapToGrid: opts?.snapToGrid ?? true,
    entities: opts?.entities ?? (isClean ? [] : [
      { id: "pt-A", type: "point", label: "A", coords: [[-3, 4]], color: "#2563EB" },
      { id: "pt-B", type: "point", label: "B", coords: [[-1, 1]], color: "#2563EB" },
      { id: "pt-C", type: "point", label: "C", coords: [[-4, 1]], color: "#2563EB" },
    ]),
    transforms: opts?.transforms ?? (isClean ? [] : [{ kind: "reflect", axis: "y" }]),
    animationT: opts?.animationT ?? 1,
    showProjections: opts?.showProjections ?? true,
    showConnectorGuides: opts?.showConnectorGuides ?? true,
    showSideTable: opts?.showSideTable ?? true,
    showMatrixCard: opts?.showMatrixCard ?? true,
    cleanMode: isClean,
  };
}

export type V13WidgetKind =
  | "viz_angle_lab"
  | "viz_circle_anatomy"
  | "viz_symmetry_lab"
  | "viz_pemdas"
  | "viz_fraction_ratio"
  | "viz_algebra_studio";

export interface V13WidgetBoxProps {
  x: number;
  y: number;
  cx: number;
  cy: number;
  width: number;
  height: number;
  w: number;
  h: number;
  rotation: number;
  title?: string;
  initialTab?: string;
  config?: Record<string, unknown>;
}

const DEFAULT_V13_SIZES: Record<V13WidgetKind, { w: number; h: number; title: string }> = {
  viz_angle_lab: { w: 560, h: 440, title: "Lab Sudut, Busur, Jam & Garis Sejajar" },
  viz_circle_anatomy: { w: 540, h: 420, title: "Anatomi 8 Unsur Lingkaran" },
  viz_symmetry_lab: { w: 540, h: 440, title: "Simulator Simetri Lipat & Putar" },
  viz_pemdas: { w: 460, h: 380, title: "Urutan Operasi (PEMDAS / KABATAKU)" },
  viz_fraction_ratio: { w: 520, h: 420, title: "Pecahan, Desimal, Persen, Rasio & Pembulatan" },
  viz_algebra_studio: { w: 560, h: 450, title: "Studio Aljabar Dasar (Suku, PLSV & Pola)" },
};

export function createDefaultV13WidgetProps(
  kind: V13WidgetKind,
  opts?: Partial<V13WidgetBoxProps>,
): V13WidgetBoxProps {
  const def = DEFAULT_V13_SIZES[kind];
  const x = opts?.x ?? 220;
  const y = opts?.y ?? 100;
  const w = opts?.w ?? opts?.width ?? def.w;
  const h = opts?.h ?? opts?.height ?? def.h;
  return {
    x,
    y,
    cx: opts?.cx ?? x + w / 2,
    cy: opts?.cy ?? y + h / 2,
    width: w,
    height: h,
    w,
    h,
    rotation: opts?.rotation ?? 0,
    title: opts?.title ?? def.title,
    initialTab: opts?.initialTab,
    config: opts?.config ?? {},
  };
}
