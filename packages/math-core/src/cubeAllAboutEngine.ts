/**
 * cubeAllAboutEngine.ts — V11 "All About Cube" 16-Topic Deterministic Solver
 * Reference: https://mamatematika.wordpress.com/2016/12/01/semua-tentang-bangun-ruang-kubus-all-about-cube/
 *
 * Covers all 16 cube curriculum topics + Reverse Calculator + 3D highlight directives.
 */
import { cubeRootByPrimeFactorization, type CubeRootFactorResult } from "./radicalSimplify.js";

export type CubeTopicId =
  | "vol_from_edge"
  | "vol_from_face_area"
  | "vol_from_surface_area"
  | "vol_from_base_height"
  | "edge_from_cbrt"
  | "edge_from_prime_factor"
  | "edge_from_face_area"
  | "edge_from_surface_area"
  | "total_edge_length"
  | "face_area_from_edge"
  | "face_area_from_volume"
  | "face_area_from_surface_area"
  | "surface_area_from_edge"
  | "surface_area_from_face_area"
  | "surface_area_from_volume"
  | "cube_properties";

export type CubeHighlightKind =
  | "volume_fill"
  | "one_face_yellow"
  | "all_six_faces"
  | "base_and_height"
  | "one_edge"
  | "all_twelve_edges"
  | "face_diagonals"
  | "space_diagonals"
  | "diagonal_planes"
  | "vertices_right_angles";

export interface CubeTopicMeta {
  id: CubeTopicId;
  number: number;
  category: "Volume" | "Panjang Rusuk" | "Luas Sisi" | "Luas Permukaan" | "Sifat Kubus";
  title: string;
  knownLabel: string;
  primaryInput: "r" | "Ls" | "Lp" | "V" | "Ktotal";
  highlight: CubeHighlightKind;
}

export interface CubeSolvedValues {
  r: number;
  Ls: number;
  Lp: number;
  V: number;
  Ktotal: number;
  diagFace: number;
  diagSpace: number;
  diagPlaneArea: number;
}

export interface CubeTopicSolution {
  topic: CubeTopicMeta;
  computed: CubeSolvedValues;
  symbolicStepsLatex: string[];
  numericStepsLatex: string[];
  exactResultLatex: string;
  decimalValue: number;
  highlight3D: CubeHighlightKind;
  primeFactorResult?: CubeRootFactorResult;
  propertiesChecklist?: Array<{
    id: string;
    label: string;
    detail: string;
    formulaLatex: string;
    highlight: CubeHighlightKind;
  }>;
}

export const CUBE_TOPICS_CATALOG: CubeTopicMeta[] = [
  { id: "vol_from_edge", number: 1, category: "Volume", title: "Volume kubus dari panjang rusuk", knownLabel: "Diketahui rusuk (r)", primaryInput: "r", highlight: "volume_fill" },
  { id: "vol_from_face_area", number: 2, category: "Volume", title: "Volume kubus dari luas 1 sisi", knownLabel: "Diketahui luas sisi (L_s)", primaryInput: "Ls", highlight: "one_face_yellow" },
  { id: "vol_from_surface_area", number: 3, category: "Volume", title: "Volume kubus dari luas permukaan", knownLabel: "Diketahui luas permukaan (L_p)", primaryInput: "Lp", highlight: "all_six_faces" },
  { id: "vol_from_base_height", number: 4, category: "Volume", title: "Volume kubus dari luas alas & tinggi", knownLabel: "Diketahui L_alas & tinggi (t)", primaryInput: "Ls", highlight: "base_and_height" },
  { id: "edge_from_cbrt", number: 5, category: "Panjang Rusuk", title: "Panjang rusuk via akar pangkat tiga", knownLabel: "Diketahui volume (V)", primaryInput: "V", highlight: "one_edge" },
  { id: "edge_from_prime_factor", number: 6, category: "Panjang Rusuk", title: "Panjang rusuk via faktorisasi prima", knownLabel: "Diketahui volume (V)", primaryInput: "V", highlight: "one_edge" },
  { id: "edge_from_face_area", number: 7, category: "Panjang Rusuk", title: "Panjang rusuk dari luas 1 sisi", knownLabel: "Diketahui luas sisi (L_s)", primaryInput: "Ls", highlight: "one_face_yellow" },
  { id: "edge_from_surface_area", number: 8, category: "Panjang Rusuk", title: "Panjang rusuk dari luas permukaan", knownLabel: "Diketahui luas permukaan (L_p)", primaryInput: "Lp", highlight: "all_six_faces" },
  { id: "total_edge_length", number: 9, category: "Panjang Rusuk", title: "Total panjang semua rusuk (12r)", knownLabel: "Diketahui rusuk (r) / K_total", primaryInput: "r", highlight: "all_twelve_edges" },
  { id: "face_area_from_edge", number: 10, category: "Luas Sisi", title: "Luas 1 sisi dari panjang rusuk", knownLabel: "Diketahui rusuk (r)", primaryInput: "r", highlight: "one_face_yellow" },
  { id: "face_area_from_volume", number: 11, category: "Luas Sisi", title: "Luas 1 sisi dari volume", knownLabel: "Diketahui volume (V)", primaryInput: "V", highlight: "one_face_yellow" },
  { id: "face_area_from_surface_area", number: 12, category: "Luas Sisi", title: "Luas 1 sisi dari luas permukaan", knownLabel: "Diketahui luas permukaan (L_p)", primaryInput: "Lp", highlight: "all_six_faces" },
  { id: "surface_area_from_edge", number: 13, category: "Luas Permukaan", title: "Luas permukaan dari panjang rusuk", knownLabel: "Diketahui rusuk (r)", primaryInput: "r", highlight: "all_six_faces" },
  { id: "surface_area_from_face_area", number: 14, category: "Luas Permukaan", title: "Luas permukaan dari luas 1 sisi", knownLabel: "Diketahui luas sisi (L_s)", primaryInput: "Ls", highlight: "all_six_faces" },
  { id: "surface_area_from_volume", number: 15, category: "Luas Permukaan", title: "Luas permukaan dari volume", knownLabel: "Diketahui volume (V)", primaryInput: "V", highlight: "all_six_faces" },
  { id: "cube_properties", number: 16, category: "Sifat Kubus", title: "Sifat-sifat bangun ruang kubus", knownLabel: "Eksplorasi interaktif 3D", primaryInput: "r", highlight: "all_twelve_edges" },
];

function fmt(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const rounded = Math.round(n);
  if (Math.abs(n - rounded) < 1e-6) return String(rounded);
  return String(Number(n.toFixed(2)));
}

/** Reverse calculator: compute ALL cube properties from ANY single known value */
export function solveCubeFromAnyInput(partial: {
  r?: number;
  Ls?: number;
  Lp?: number;
  V?: number;
  Ktotal?: number;
}): CubeSolvedValues {
  let r = 6;
  if (partial.r !== undefined && partial.r > 0) {
    r = partial.r;
  } else if (partial.V !== undefined && partial.V > 0) {
    r = Math.cbrt(partial.V);
  } else if (partial.Ls !== undefined && partial.Ls > 0) {
    r = Math.sqrt(partial.Ls);
  } else if (partial.Lp !== undefined && partial.Lp > 0) {
    r = Math.sqrt(partial.Lp / 6);
  } else if (partial.Ktotal !== undefined && partial.Ktotal > 0) {
    r = partial.Ktotal / 12;
  }

  const Ls = r * r;
  const Lp = 6 * Ls;
  const V = r * r * r;
  const Ktotal = 12 * r;
  return {
    r: Number(r.toFixed(6)),
    Ls: Number(Ls.toFixed(6)),
    Lp: Number(Lp.toFixed(6)),
    V: Number(V.toFixed(6)),
    Ktotal: Number(Ktotal.toFixed(6)),
    diagFace: Number((r * Math.SQRT2).toFixed(6)),
    diagSpace: Number((r * Math.sqrt(3)).toFixed(6)),
    diagPlaneArea: Number((r * r * Math.SQRT2).toFixed(6)),
  };
}

export function solveCubeTopic(
  topicId: CubeTopicId,
  inputs: { r?: number; Ls?: number; Lp?: number; V?: number; Ktotal?: number },
): CubeTopicSolution {
  const topic = CUBE_TOPICS_CATALOG.find((t) => t.id === topicId) ?? CUBE_TOPICS_CATALOG[0];
  const computed = solveCubeFromAnyInput(inputs);
  const r = computed.r;
  const Ls = computed.Ls;
  const Lp = computed.Lp;
  const V = computed.V;
  const Ktotal = computed.Ktotal;

  switch (topicId) {
    case "vol_from_edge":
      return {
        topic,
        computed,
        symbolicStepsLatex: ["V = r \\times r \\times r = r^3"],
        numericStepsLatex: [`V = ${fmt(r)} \\times ${fmt(r)} \\times ${fmt(r)} = ${fmt(V)}\\text{ cm}^3`],
        exactResultLatex: `V = ${fmt(V)}\\text{ cm}^3`,
        decimalValue: V,
        highlight3D: "volume_fill",
      };

    case "vol_from_face_area":
      return {
        topic,
        computed,
        symbolicStepsLatex: ["r = \\sqrt{L_s}", "V = r^3"],
        numericStepsLatex: [
          `r = \\sqrt{${fmt(Ls)}} = ${fmt(r)}\\text{ cm}`,
          `V = ${fmt(r)}^3 = ${fmt(V)}\\text{ cm}^3`,
        ],
        exactResultLatex: `V = ${fmt(V)}\\text{ cm}^3`,
        decimalValue: V,
        highlight3D: "one_face_yellow",
      };

    case "vol_from_surface_area":
      return {
        topic,
        computed,
        symbolicStepsLatex: ["L_s = \\frac{L_p}{6}", "r = \\sqrt{L_s}", "V = r^3"],
        numericStepsLatex: [
          `L_s = \\frac{${fmt(Lp)}}{6} = ${fmt(Ls)}\\text{ cm}^2`,
          `r = \\sqrt{${fmt(Ls)}} = ${fmt(r)}\\text{ cm}`,
          `V = ${fmt(r)}^3 = ${fmt(V)}\\text{ cm}^3`,
        ],
        exactResultLatex: `V = ${fmt(V)}\\text{ cm}^3`,
        decimalValue: V,
        highlight3D: "all_six_faces",
      };

    case "vol_from_base_height":
      return {
        topic,
        computed,
        symbolicStepsLatex: ["V = L_{\\text{alas}} \\times t"],
        numericStepsLatex: [`V = ${fmt(Ls)} \\times ${fmt(r)} = ${fmt(V)}\\text{ cm}^3`],
        exactResultLatex: `V = ${fmt(V)}\\text{ cm}^3`,
        decimalValue: V,
        highlight3D: "base_and_height",
      };

    case "edge_from_cbrt": {
      const pf = cubeRootByPrimeFactorization(V);
      return {
        topic,
        computed,
        symbolicStepsLatex: ["r = \\sqrt[3]{V}"],
        numericStepsLatex: [`r = \\sqrt[3]{${fmt(V)}} = ${fmt(r)}\\text{ cm}`],
        exactResultLatex: `r = ${fmt(r)}\\text{ cm}`,
        decimalValue: r,
        highlight3D: "one_edge",
        primeFactorResult: pf,
      };
    }

    case "edge_from_prime_factor": {
      const pf = cubeRootByPrimeFactorization(V);
      return {
        topic,
        computed,
        symbolicStepsLatex: ["V = p_1^{3a} \\cdot p_2^{3b} \\implies r = p_1^a \\cdot p_2^b"],
        numericStepsLatex: [
          `${fmt(V)} = ${pf.factorizationLatex} = ${pf.groupedLatex}`,
          `r = \\sqrt[3]{${fmt(V)}} = ${pf.resultLatex}\\text{ cm}`,
        ],
        exactResultLatex: `r = ${fmt(r)}\\text{ cm}`,
        decimalValue: r,
        highlight3D: "one_edge",
        primeFactorResult: pf,
      };
    }

    case "edge_from_face_area":
      return {
        topic,
        computed,
        symbolicStepsLatex: ["r = \\sqrt{L_s}"],
        numericStepsLatex: [`r = \\sqrt{${fmt(Ls)}} = ${fmt(r)}\\text{ cm}`],
        exactResultLatex: `r = ${fmt(r)}\\text{ cm}`,
        decimalValue: r,
        highlight3D: "one_face_yellow",
      };

    case "edge_from_surface_area":
      return {
        topic,
        computed,
        symbolicStepsLatex: ["L_s = \\frac{L_p}{6}", "r = \\sqrt{L_s}"],
        numericStepsLatex: [
          `L_s = \\frac{${fmt(Lp)}}{6} = ${fmt(Ls)}\\text{ cm}^2`,
          `r = \\sqrt{${fmt(Ls)}} = ${fmt(r)}\\text{ cm}`,
        ],
        exactResultLatex: `r = ${fmt(r)}\\text{ cm}`,
        decimalValue: r,
        highlight3D: "all_six_faces",
      };

    case "total_edge_length":
      return {
        topic,
        computed,
        symbolicStepsLatex: ["K_{\\text{total}} = 12 \\times r", "r = \\frac{K_{\\text{total}}}{12}"],
        numericStepsLatex: [
          `K_{\\text{total}} = 12 \\times ${fmt(r)} = ${fmt(Ktotal)}\\text{ cm}`,
          `r = \\frac{${fmt(Ktotal)}}{12} = ${fmt(r)}\\text{ cm}`,
        ],
        exactResultLatex: `K_{\\text{total}} = ${fmt(Ktotal)}\\text{ cm} \\;(r = ${fmt(r)})`,
        decimalValue: Ktotal,
        highlight3D: "all_twelve_edges",
      };

    case "face_area_from_edge":
      return {
        topic,
        computed,
        symbolicStepsLatex: ["L_s = r \\times r = r^2"],
        numericStepsLatex: [`L_s = ${fmt(r)} \\times ${fmt(r)} = ${fmt(Ls)}\\text{ cm}^2`],
        exactResultLatex: `L_s = ${fmt(Ls)}\\text{ cm}^2`,
        decimalValue: Ls,
        highlight3D: "one_face_yellow",
      };

    case "face_area_from_volume":
      return {
        topic,
        computed,
        symbolicStepsLatex: ["r = \\sqrt[3]{V}", "L_s = r^2"],
        numericStepsLatex: [
          `r = \\sqrt[3]{${fmt(V)}} = ${fmt(r)}\\text{ cm}`,
          `L_s = ${fmt(r)}^2 = ${fmt(Ls)}\\text{ cm}^2`,
        ],
        exactResultLatex: `L_s = ${fmt(Ls)}\\text{ cm}^2`,
        decimalValue: Ls,
        highlight3D: "one_face_yellow",
      };

    case "face_area_from_surface_area":
      return {
        topic,
        computed,
        symbolicStepsLatex: ["L_s = \\frac{L_p}{6}"],
        numericStepsLatex: [`L_s = \\frac{${fmt(Lp)}}{6} = ${fmt(Ls)}\\text{ cm}^2`],
        exactResultLatex: `L_s = ${fmt(Ls)}\\text{ cm}^2`,
        decimalValue: Ls,
        highlight3D: "all_six_faces",
      };

    case "surface_area_from_edge":
      return {
        topic,
        computed,
        symbolicStepsLatex: ["L_p = 6 \\times r^2"],
        numericStepsLatex: [`L_p = 6 \\times ${fmt(r)}^2 = 6 \\times ${fmt(Ls)} = ${fmt(Lp)}\\text{ cm}^2`],
        exactResultLatex: `L_p = ${fmt(Lp)}\\text{ cm}^2`,
        decimalValue: Lp,
        highlight3D: "all_six_faces",
      };

    case "surface_area_from_face_area":
      return {
        topic,
        computed,
        symbolicStepsLatex: ["L_p = 6 \\times L_s"],
        numericStepsLatex: [`L_p = 6 \\times ${fmt(Ls)} = ${fmt(Lp)}\\text{ cm}^2`],
        exactResultLatex: `L_p = ${fmt(Lp)}\\text{ cm}^2`,
        decimalValue: Lp,
        highlight3D: "all_six_faces",
      };

    case "surface_area_from_volume":
      return {
        topic,
        computed,
        symbolicStepsLatex: ["r = \\sqrt[3]{V}", "L_p = 6 \\times r^2"],
        numericStepsLatex: [
          `r = \\sqrt[3]{${fmt(V)}} = ${fmt(r)}\\text{ cm}`,
          `L_p = 6 \\times ${fmt(r)}^2 = ${fmt(Lp)}\\text{ cm}^2`,
        ],
        exactResultLatex: `L_p = ${fmt(Lp)}\\text{ cm}^2`,
        decimalValue: Lp,
        highlight3D: "all_six_faces",
      };

    case "cube_properties":
    default:
      return {
        topic,
        computed,
        symbolicStepsLatex: [
          "\\text{6 Sisi persegi kongruen, 12 Rusuk sama panjang, 8 Titik sudut } 90^\\circ",
          "d_{\\text{sisi}} = r\\sqrt{2}, \\quad d_{\\text{ruang}} = r\\sqrt{3}, \\quad L_{\\text{bid. diag}} = r^2\\sqrt{2}",
        ],
        numericStepsLatex: [
          `d_{\\text{sisi}} = ${fmt(r)}\\sqrt{2} \\approx ${fmt(computed.diagFace)}\\text{ cm}`,
          `d_{\\text{ruang}} = ${fmt(r)}\\sqrt{3} \\approx ${fmt(computed.diagSpace)}\\text{ cm}`,
        ],
        exactResultLatex: `r = ${fmt(r)}\\text{ cm}`,
        decimalValue: r,
        highlight3D: "all_twelve_edges",
        propertiesChecklist: [
          { id: "faces", label: "6 Sisi Persegi Kongruen", detail: "ABCD, EFGH, ABFE, DCGH, ADHE, BCGF", formulaLatex: `L_s = r^2 = ${fmt(Ls)}`, highlight: "all_six_faces" },
          { id: "edges", label: "12 Rusuk Sama Panjang", detail: "AB, BC, CD, DA, EF, FG, GH, HE, AE, BF, CG, DH", formulaLatex: `K = 12r = ${fmt(Ktotal)}`, highlight: "all_twelve_edges" },
          { id: "vertices", label: "8 Titik Sudut Siku-Siku (90°)", detail: "A, B, C, D, E, F, G, H", formulaLatex: "\\angle = 90^\\circ", highlight: "vertices_right_angles" },
          { id: "diag_face", label: "12 Diagonal Sisi (Bidang)", detail: "AC, BD, EG, FH, AF, BE, BG, CF, CH, DG, AH, DE", formulaLatex: `d_s = r\\sqrt{2} = ${fmt(r)}\\sqrt{2}`, highlight: "face_diagonals" },
          { id: "diag_space", label: "4 Diagonal Ruang", detail: "AG, BH, CE, DF (berpotongan di titik pusat)", formulaLatex: `d_r = r\\sqrt{3} = ${fmt(r)}\\sqrt{3}`, highlight: "space_diagonals" },
          { id: "diag_plane", label: "6 Bidang Diagonal", detail: "ACGE, BDHF, ABGH, CDEF, ADGF, BCHE", formulaLatex: `L_{bd} = r^2\\sqrt{2} = ${fmt(Ls)}\\sqrt{2}`, highlight: "diagonal_planes" },
        ],
      };
  }
}
