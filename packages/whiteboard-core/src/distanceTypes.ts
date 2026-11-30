/**
 * distanceTypes.ts — V11/V12 Canonical schemas for Interactive Distance Derivation Card,
 * All About Cube Studio, & Complete 2D/3D Geometry Encyclopedia (Whiteboard + Notes).
 */
import { z } from "zod";

export const RatioAnchorSpecSchema = z.object({
  u: z.string(),
  v: z.string(),
  m: z.number().positive(),
  n: z.number().positive(),
  label: z.string().optional(),
});
export type RatioAnchorSpec = z.infer<typeof RatioAnchorSpecSchema>;

export const DistanceCardQueryItemSchema = z.object({
  id: z.string(),
  mode: z.enum(["point_to_point", "point_to_line", "point_to_plane", "line_to_line", "angle_3d"]),
  p1Label: z.string(),
  p1Ratio: RatioAnchorSpecSchema.optional(),
  p2Label: z.string().optional(),
  p2Ratio: RatioAnchorSpecSchema.optional(),
  lineStartLabel: z.string().optional(),
  lineEndLabel: z.string().optional(),
  line2StartLabel: z.string().optional(),
  line2EndLabel: z.string().optional(),
  planeName: z.string().optional(),
  plane2Name: z.string().optional(),
  angleKind: z.enum(["line_line", "line_plane", "plane_plane"]).optional(),
});
export type DistanceCardQueryItem = z.infer<typeof DistanceCardQueryItemSchema>;

export const Shape2DFormulaSpecSchema = z.object({
  shapeKey: z.string(),
  title: z.string(),
  methodBadge: z.string().default("Rumus Luas & Keliling Bangun Datar"),
  stepsLatex: z.array(z.string()),
  notes: z.array(z.string()).optional(),
});
export type Shape2DFormulaSpec = z.infer<typeof Shape2DFormulaSpecSchema>;

export const DistanceCardPropsSchema = z.object({
  x: z.number().optional(),
  y: z.number().optional(),
  cx: z.number(),
  cy: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  w: z.number().positive().optional(),
  h: z.number().positive().optional(),
  rotation: z.number().default(0),
  title: z.string().optional(),
  linkedObjectId: z.string().optional(),
  edgeLength: z.number().positive().default(6),
  displayMode: z.enum(["symbolic", "numeric"]).default("symbolic"),
  cardTab: z.enum(["distance", "cube_16", "encyclopedia"]).default("distance"),
  cleanMode: z.boolean().default(false),
  contentScale: z.number().positive().default(1),
  activeCubeTopic: z.string().default("vol_from_edge"),
  queries: z.array(DistanceCardQueryItemSchema).default([]),
  shapeFormula2D: Shape2DFormulaSpecSchema.optional(),
});
export type DistanceCardProps = z.infer<typeof DistanceCardPropsSchema>;

export function createDefaultDistanceCardProps(
  opts?: Partial<DistanceCardProps>,
): DistanceCardProps {
  const x = opts?.x ?? 520;
  const y = opts?.y ?? 100;
  const width = opts?.width ?? 440;
  const height = opts?.height ?? 390;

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
    title: opts?.title ?? "Analisis Kubus & Jarak Dimensi Tiga",
    linkedObjectId: opts?.linkedObjectId,
    edgeLength: opts?.edgeLength ?? 6,
    displayMode: opts?.displayMode ?? "symbolic",
    cardTab: opts?.cardTab ?? "distance",
    cleanMode: opts?.cleanMode ?? false,
    contentScale: opts?.contentScale ?? 1,
    activeCubeTopic: opts?.activeCubeTopic ?? "vol_from_edge",
    queries:
      opts?.queries ?? [
        {
          id: `q-${Date.now()}`,
          mode: "point_to_point",
          p1Label: "A",
          p2Label: "G",
        },
      ],
    shapeFormula2D: opts?.shapeFormula2D,
  };
}
