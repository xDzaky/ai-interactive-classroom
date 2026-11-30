/**
 * GeometryEncyclopediaDrawer.tsx — V12 Complete 2D, 3D & Dimensi Tiga Formula Encyclopedia UI
 *
 * Renders all 12 2D Shapes, all 15 3D Solids (incl. Kubus 16 Topik, Balok, Prisma, Limas,
 * Frustum, Tabung, Kerucut, Bola, Torus, Elipsoid, Platonic Solids), and all Dimensi Tiga
 * distance & angle rules with crisp KaTeX rendering, instant search, and 1-click "Ke Papan".
 */
import React, { useMemo, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import {
  searchGeometryEncyclopedia,
  type EncyclopediaCategory,
  type GeometryEncyclopediaEntry,
} from "@ai-classroom/math-core";

export interface GeometryEncyclopediaDrawerProps {
  initialCategory?: EncyclopediaCategory | "all";
  initialQuery?: string;
  compact?: boolean;
  onSendToMathBlock?: (latex: string) => void;
  onClose?: () => void;
}

function renderLatex(tex: string): string {
  try {
    return katex.renderToString(tex, {
      throwOnError: false,
      displayMode: false,
      strict: false,
    });
  } catch {
    return tex;
  }
}

const CATEGORY_TABS: Array<{ id: EncyclopediaCategory | "all"; label: string }> = [
  { id: "all", label: "Semua (28)" },
  { id: "2d", label: "Bangun Datar 2D" },
  { id: "3d", label: "Bangun Ruang 3D" },
  { id: "dimensi3", label: "Dimensi Tiga" },
];

export const GeometryEncyclopediaDrawer: React.FC<GeometryEncyclopediaDrawerProps> = ({
  initialCategory = "all",
  initialQuery = "",
  compact = false,
  onSendToMathBlock,
  onClose,
}) => {
  const [category, setCategory] = useState<EncyclopediaCategory | "all">(initialCategory);
  const [query, setQuery] = useState(initialQuery);
  const [expandedId, setExpandedId] = useState<string | null>("3d-kubus");

  const results: GeometryEncyclopediaEntry[] = useMemo(
    () => searchGeometryEncyclopedia(query, category),
    [query, category],
  );

  return (
    <div
      data-testid="geometry-encyclopedia-drawer"
      className={`flex flex-col text-slate-800 ${
        compact ? "space-y-2" : "w-[460px] max-w-[95vw] rounded-2xl border border-slate-200 bg-white/98 p-3 shadow-2xl space-y-2.5"
      }`}
    >
      {!compact && (
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">📚 Ensiklopedia Rumus Geometri 2D & 3D</h3>
            <p className="text-[10px] text-slate-500">12 Bangun Datar · 15 Bangun Ruang · Jarak & Sudut Dimensi Tiga</p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Ensiklopedia"
              className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              ×
            </button>
          )}
        </div>
      )}

      {/* Search + Category Pills */}
      <div className="space-y-1.5">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari rumus (kubus, trapesium, heron, bola, bersilangan...)"
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none"
        />
        <div className="flex flex-wrap gap-1">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                category === tab.id
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results List */}
      <div className={`${compact ? "max-h-72" : "max-h-[420px]"} space-y-1.5 overflow-y-auto pr-0.5`}>
        {results.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
            Tidak ada rumus yang cocok dengan "{query}".
          </div>
        )}

        {results.map((entry) => {
          const isOpen = expandedId === entry.id || results.length <= 2;
          const badgeColor =
            entry.category === "2d"
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : entry.category === "3d"
              ? "bg-indigo-50 text-indigo-700 border-indigo-200"
              : "bg-rose-50 text-rose-700 border-rose-200";

          return (
            <div
              key={entry.id}
              data-testid={`encyclopedia-entry-${entry.id}`}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : entry.id)}
                className="flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left hover:bg-slate-50/80 transition"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`rounded-full border px-1.5 py-0.2 text-[9px] font-bold uppercase ${badgeColor}`}>
                      {entry.category === "dimensi3" ? "3D Jarak" : entry.category}
                    </span>
                    <span className="truncate text-[11px] font-bold text-slate-900">{entry.name}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[10px] text-slate-500">
                    Label: <span className="font-mono font-semibold text-slate-700">{entry.canonicalLabels}</span>
                  </div>
                </div>
                <span className="text-xs font-bold text-slate-400">{isOpen ? "▾" : "▸"}</span>
              </button>

              {isOpen && (
                <div className="border-t border-slate-100 bg-slate-50/50 px-2.5 py-2 space-y-2">
                  <p className="text-[10.5px] leading-relaxed text-slate-600">{entry.summary}</p>

                  {entry.properties.length > 0 && (
                    <ul className="space-y-0.5 pl-3 text-[10px] text-slate-600 list-disc">
                      {entry.properties.map((prop, pi) => (
                        <li key={pi}>{prop}</li>
                      ))}
                    </ul>
                  )}

                  <div className="space-y-1">
                    {entry.formulas.map((f, fi) => (
                      <div
                        key={fi}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-white px-2 py-1.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-[9.5px] font-bold text-slate-500">
                            {f.label}
                            {f.note ? <span className="ml-1 font-normal text-amber-700">({f.note})</span> : null}
                          </div>
                          <div
                            className="mt-0.5 overflow-x-auto text-[11.5px] text-slate-900"
                            dangerouslySetInnerHTML={{ __html: renderLatex(f.latex) }}
                          />
                        </div>
                        {onSendToMathBlock && (
                          <button
                            type="button"
                            onClick={() => onSendToMathBlock(f.latex)}
                            title="Kirim Rumus ke Papan"
                            className="shrink-0 rounded-md bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold text-indigo-700 hover:bg-indigo-600 hover:text-white transition"
                          >
                            + Papan
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
