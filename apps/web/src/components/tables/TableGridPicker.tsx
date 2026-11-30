/**
 * TableGridPicker.tsx — Instant R×C Hover Grid Picker + Subject Presets (V9)
 * Used inside TemplateDrawer ("Tabel & Alat Bantu" tab) and Notes quick-insert popover.
 */
import React, { useState } from "react";
import type { IntegerOpsMode, SubjectHelperKind, TablePresetMode, V13WidgetKind } from "@ai-classroom/whiteboard-core";

export interface TableGridPickerProps {
  onInsertTable: (preset: TablePresetMode, opts?: { rows?: number; cols?: number }) => void;
  onInsertHelper: (helperKind: SubjectHelperKind) => void;
  onInsertIntegerOps?: (mode: IntegerOpsMode) => void;
  onInsertInequalityGraph?: () => void;
  onInsertDistanceCard?: (tab: "distance" | "cube_16") => void;
  onInsertCartesian?: () => void;
  onInsertV13Widget?: (kind: V13WidgetKind) => void;
}

const TABLE_PRESETS: Array<{
  mode: TablePresetMode;
  icon: string;
  label: string;
  desc: string;
  badge: string;
}> = [
  {
    mode: "stat_grouped",
    icon: "📊",
    label: "Statistika Data Kelompok",
    desc: "Interval + f → Mean, Median, Modus, xᵢ, f·x, fk & Histogram",
    badge: "Populer",
  },
  {
    mode: "stat_ungrouped",
    icon: "🧮",
    label: "Statistika Data Tunggal",
    desc: "Nilai xᵢ + fᵢ → Mean, Median (ganjil/genap), Modus & Q₁–Q₃",
    badge: "Statistika",
  },
  {
    mode: "function_values",
    icon: "📈",
    label: "Tabel Nilai Fungsi f(x)",
    desc: "Ketik rumus f(x) → isi otomatis (x, y) & 1-klik plot kurva",
    badge: "Aljabar",
  },
  {
    mode: "truth_table",
    icon: "⊤",
    label: "Tabel Kebenaran Logika",
    desc: "Evaluasi ekspresi p, q, r + deteksi Tautologi / Kontradiksi",
    badge: "Logika",
  },
  {
    mode: "trig_special_angles",
    icon: "📐",
    label: "Tabel Sudut Istimewa",
    desc: "sin, cos, tan (0°–90°) lengkap siap edit",
    badge: "Trigonometri",
  },
  {
    mode: "chem_mrs",
    icon: "⚗️",
    label: "Tabel MRS Stoikiometri",
    desc: "Mula-mula, Reaksi, Setimbang siap edit untuk Kimia",
    badge: "Kimia",
  },
];

const SUBJECT_HELPERS: Array<{
  kind: SubjectHelperKind;
  icon: string;
  label: string;
  desc: string;
}> = [
  { kind: "horner_scheme", icon: "➗", label: "Skema Horner", desc: "Pembagian polinomial, Hasil Bagi H(x) & Sisa S" },
  { kind: "matrix_grid", icon: "▦", label: "Grid Matriks", desc: "Ordo 2×2 / 3×3, Determinan Sarrus, Transpose & Invers" },
  { kind: "factor_tree", icon: "🌳", label: "Pohon Faktor & Sengkedan", desc: "Faktorisasi prima, FPB & KPK otomatis" },
  { kind: "number_line", icon: "↔️", label: "Garis Bilangan & Interval", desc: "Titik penuh/kosong & arsiran pertidaksamaan" },
  { kind: "venn_diagram", icon: "⭕", label: "Diagram Venn Himpunan", desc: "Klik irisan A∩B, A∪B, komplemen + jumlah anggota" },
  { kind: "sample_space_tree", icon: "🎲", label: "Ruang Sampel & Pascal", desc: "Tabel 2 Dadu (6×6), Pohon Peluang & Segitiga Pascal" },
  { kind: "unit_stairs", icon: "🪜", label: "Tangga Konversi Satuan", desc: "km↔mm & kg↔mg dengan loncatan ×10 / ÷10" },
];

export const TableGridPicker: React.FC<TableGridPickerProps> = ({
  onInsertTable,
  onInsertHelper,
  onInsertIntegerOps,
  onInsertInequalityGraph,
  onInsertDistanceCard,
  onInsertCartesian,
  onInsertV13Widget,
}) => {
  const [hoverR, setHoverR] = useState(4);
  const [hoverC, setHoverC] = useState(4);

  return (
    <div className="space-y-4">
      {/* 1. Hover Grid Picker for Custom Table */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-700">Tabel Custom Cepat</span>
          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
            {hoverR} Baris × {hoverC} Kolom
          </span>
        </div>
        <div
          className="grid grid-cols-8 gap-1 w-fit mx-auto"
          onMouseLeave={() => {
            setHoverR(4);
            setHoverC(4);
          }}
        >
          {Array.from({ length: 6 }, (_, r) =>
            Array.from({ length: 8 }, (_, c) => {
              const active = r < hoverR && c < hoverC;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onMouseEnter={() => {
                    setHoverR(r + 1);
                    setHoverC(c + 1);
                  }}
                  onClick={() => onInsertTable("custom", { rows: r + 1, cols: c + 1 })}
                  title={`Buat tabel ${r + 1} × ${c + 1}`}
                  className={`h-5 w-5 rounded-[4px] border transition ${
                    active
                      ? "border-indigo-500 bg-indigo-500/80 shadow-xs"
                      : "border-slate-300 bg-white hover:border-indigo-400"
                  }`}
                />
              );
            }),
          )}
        </div>
        <p className="mt-2 text-center text-[10px] text-slate-500">
          Klik kotak ukuran untuk menyisipkan tabel bebas (bisa tambah/hapus baris & paste Excel)
        </p>
      </div>

      {/* 2. Smart Table Presets (clean typographic list, no emoji icons) */}
      <div>
        <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Preset Tabel Pintar
        </div>
        <div className="space-y-1">
          {TABLE_PRESETS.map((p) => (
            <button
              key={p.mode}
              type="button"
              data-testid={`insert-table-${p.mode}`}
              onClick={() => onInsertTable(p.mode)}
              className="flex w-full items-start justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40 active:scale-[0.99]"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-800 truncate">{p.label}</div>
                <p className="mt-0.5 text-[10px] leading-snug text-slate-500">{p.desc}</p>
              </div>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600 shrink-0">
                {p.badge}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 3. V10 Bilangan Bulat & Pertidaksamaan (SPtLDV) */}
      {(onInsertIntegerOps || onInsertInequalityGraph) && (
        <div>
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Bilangan Bulat & Pertidaksamaan (SPtLDV)
          </div>
          <div className="space-y-1">
            {onInsertIntegerOps && (
              <>
                <button
                  type="button"
                  data-testid="insert-integer-concept"
                  onClick={() => onInsertIntegerOps("concept_map")}
                  className="flex w-full items-start justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40 active:scale-[0.99]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-800">Peta Konsep Bilangan Bulat</div>
                    <p className="mt-0.5 text-[10px] leading-snug text-slate-500">
                      Garis bilangan negatif (hijau) ← Nol → positif (biru) & notasi himpunan
                    </p>
                  </div>
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700 shrink-0">
                    Baru
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="insert-integer-ops"
                  onClick={() => onInsertIntegerOps("operations")}
                  className="flex w-full items-start justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40 active:scale-[0.99]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-800">Simulator Operasi Bilangan Bulat</div>
                    <p className="mt-0.5 text-[10px] leading-snug text-slate-500">
                      Animasi lompatan busur step-by-step (+ kanan, − kiri) & keping muatan ±
                    </p>
                  </div>
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-semibold text-indigo-700 shrink-0">
                    Interaktif
                  </span>
                </button>
              </>
            )}
            {onInsertInequalityGraph && (
              <button
                type="button"
                data-testid="insert-inequality-graph"
                onClick={onInsertInequalityGraph}
                className="flex w-full items-start justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40 active:scale-[0.99]"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-800">Grafik SPtLDV & Program Linear (DP)</div>
                  <p className="mt-0.5 text-[10px] leading-snug text-slate-500">
                    Daerah Penyelesaian (DP Bersih / Diarsir), tabel titik potong & uji Z
                  </p>
                </div>
                <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800 shrink-0">
                  SPtLDV
                </span>
              </button>
            )}
            {onInsertDistanceCard && (
              <>
                <button
                  type="button"
                  data-testid="insert-cube-16-studio"
                  onClick={() => onInsertDistanceCard("cube_16")}
                  className="flex w-full items-start justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40 active:scale-[0.99]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-800">Materi Kubus Lengkap (16 Topik)</div>
                    <p className="mt-0.5 text-[10px] leading-snug text-slate-500">
                      Kalkulator terbalik r/Ls/Lp/V/12r, akar pangkat 3 faktorisasi prima & sifat kubus
                    </p>
                  </div>
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-semibold text-indigo-700 shrink-0">
                    V11
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="insert-distance-3d-solver"
                  onClick={() => onInsertDistanceCard("distance")}
                  className="flex w-full items-start justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40 active:scale-[0.99]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-800">Jarak Dimensi Tiga (Titik / Garis / Bidang)</div>
                    <p className="mt-0.5 text-[10px] leading-snug text-slate-500">
                      Pythagoras, Teknik Luas Segitiga (coret ½), proyeksi ortogonal + diagram 90°
                    </p>
                  </div>
                  <span className="rounded bg-red-50 px-1.5 py-0.5 text-[9px] font-semibold text-red-700 shrink-0">
                    Dimensi 3
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* 4. V13 Studio Kartesius, Geometri Dasar, Bilangan & Aljabar */}
      {(onInsertCartesian || onInsertV13Widget) && (
        <div>
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Kartesius, Geometri, Bilangan & Aljabar (V13)
          </div>
          <div className="space-y-1">
            {onInsertCartesian && (
              <button
                type="button"
                data-testid="insert-v13-cartesian"
                onClick={onInsertCartesian}
                className="flex w-full items-start justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 text-left transition hover:border-blue-400 hover:bg-blue-50/40 active:scale-[0.99]"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-800">Studio Kartesius & Transformasi</div>
                  <p className="mt-0.5 text-[10px] leading-snug text-slate-500">
                    Translasi, 7 Refleksi, Rotasi & Komposisi, Dilatasi + tabel & matriks eksak
                  </p>
                </div>
                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold text-blue-700 shrink-0">
                  Kartesius
                </span>
              </button>
            )}
            {onInsertV13Widget && (
              <>
                {(
                  [
                    ["viz_angle_lab", "Lab Sudut, Busur, Jam & Sejajar", "Busur derajat 0°–360°, sudut jarum jam & transversal A1..B4", "Sudut"],
                    ["viz_circle_anatomy", "Anatomi 8 Unsur Lingkaran", "Sorot interaktif pusat, jari-jari, diameter, apotema, tali busur, juring, tembereng", "Lingkaran"],
                    ["viz_symmetry_lab", "Simulator Simetri Lipat & Putar", "Animasi lipat & putar 0°–360° untuk 11 bangun datar + tabel ringkasan", "Simetri"],
                    ["viz_pemdas", "Urutan Operasi (PEMDAS / KABATAKU)", "Step-by-step highlight prioritas kurung, pangkat, kali/bagi, tambah/kurang", "Bilangan"],
                    ["viz_fraction_ratio", "Pecahan, Persen, Rasio & Pembulatan", "Batang pecahan, pita proporsi a:b=c:d & garis bilangan pembulatan", "Pecahan"],
                    ["viz_algebra_studio", "Studio Aljabar (Suku, PLSV & Pola)", "Suku sejenis, substitusi, timbangan PLSV ax+b=c & pola titik bilangan", "Aljabar"],
                  ] as const
                ).map(([kind, lbl, desc, badge]) => (
                  <button
                    key={kind}
                    type="button"
                    data-testid={`insert-v13-${kind}`}
                    onClick={() => onInsertV13Widget(kind)}
                    className="flex w-full items-start justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 text-left transition hover:border-blue-400 hover:bg-blue-50/40 active:scale-[0.99]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-800">{lbl}</div>
                      <p className="mt-0.5 text-[10px] leading-snug text-slate-500">{desc}</p>
                    </div>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600 shrink-0">
                      {badge}
                    </span>
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      )}

      {/* 4. Smart Subject Helpers (clean typographic list, no emoji icons) */}
      <div>
        <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Alat Bantu Terstruktur Lintas Materi
        </div>
        <div className="space-y-1">
          {SUBJECT_HELPERS.map((h) => (
            <button
              key={h.kind}
              type="button"
              data-testid={`insert-helper-${h.kind}`}
              onClick={() => onInsertHelper(h.kind)}
              className="block w-full rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 text-left transition hover:border-emerald-400 hover:bg-emerald-50/40 active:scale-[0.99]"
            >
              <div className="text-xs font-semibold text-slate-800">{h.label}</div>
              <p className="mt-0.5 text-[10px] leading-snug text-slate-500">{h.desc}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
