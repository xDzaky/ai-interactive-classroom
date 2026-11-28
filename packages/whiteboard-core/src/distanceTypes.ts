/**
 * distanceTypes.ts — V11 Canonical schemas for Interactive Distance Derivation Card
 * & All About Cube Studio (Whiteboard + Notes).
 */
import { z } from "zod";

export const DistanceCardQueryItemSchema = z.object({
  id: z.string(),
  mode: z.enum(["point_to_point", "point_to_line", "point_to_plane"]),
  p1Label: z.string(),
  p2Label: z.string().optional(),
  lineStartLabel: z.string().optional(),
  lineEndLabel: z.string().optional(),
  planeName: z.string().optional(),
});
export type DistanceCardQueryItem = z.infer<typeof DistanceCardQueryItemSchema>;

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
  cardTab: z.enum(["distance", "cube_16"]).default("distance"),
  cleanMode: z.boolean().default(false),
  contentScale: z.number().positive().default(1),
  activeCubeTopic: z.string().default("vol_from_edge"),
  queries: z.array(DistanceCardQueryItemSchema).default([]),
});
export type DistanceCardProps = z.infer<typeof DistanceCardPropsSchema>;

export function createDefaultDistanceCardProps(
  opts?: Partial<DistanceCardProps>,
): DistanceCardProps {
  const x = opts?.x ?? 520;
  const y = opts?.y ?? 100;
  const width = opts?.width ?? 420;
  const height = opts?.height ?? 380;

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
  };
}
