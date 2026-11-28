/**
 * CubeStudyPanel.tsx — V11 "All About Cube" 16-Topic Interactive Studio Panel
 * Reference: https://mamatematika.wordpress.com/2016/12/01/semua-tentang-bangun-ruang-kubus-all-about-cube/
 *
 * Features:
 * - Reverse Calculator: edit ANY of r, L_s, L_p, V, or K_total -> all other values sync live!
 * - All 16 Topics selector grouped cleanly by category (Volume, Rusuk, Luas Sisi, Luas Permukaan, Sifat)
 * - KaTeX step-by-step symbolic & numeric derivation with Hide/Reveal teaching mode
 * - Prime Factorization Cube Root breakdown + unit-digit trick table (Topics #5 & #6)
 * - Interactive Cube Properties Checklist (Topic #16) with live 3D highlight callback
 */
import React, { useMemo, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import {
  CUBE_TOPICS_CATALOG,
  solveCubeFromAnyInput,
  solveCubeTopic,
  type CubeHighlightKind,
  type CubeTopicId,
} from "@ai-classroom/math-core";

export interface CubeStudyPanelProps {
  edgeLength: number;
  activeTopicId: CubeTopicId;
  onChangeTopic: (topicId: CubeTopicId) => void;
  onChangeEdgeLength: (nextEdge: number) => void;
  onHighlight3D?: (highlight: CubeHighlightKind) => void;
  onSendToMathBlock?: (latex: string) => void;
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

export const CubeStudyPanel: React.FC<CubeStudyPanelProps> = ({
  edgeLength,
  activeTopicId,
  onChangeTopic,
  onChangeEdgeLength,
  onHighlight3D,
  onSendToMathBlock,
}) => {
  const [revealCount, setRevealCount] = useState<number>(-1);
  const [activeCategory, setActiveCategory] = useState<string>("Semua");

  const solution = useMemo(
    () => solveCubeTopic(activeTopicId, { r: Math.max(0.5, edgeLength) }),
    [activeTopicId, edgeLength],
  );

  const handleReverseInput = (field: "r" | "Ls" | "Lp" | "V" | "Ktotal", raw: string) => {
    const val = Number(raw.replace(",", "."));
    if (!Number.isFinite(val) || val <= 0) return;
    const solved = solveCubeFromAnyInput({ [field]: val });
    onChangeEdgeLength(Number(solved.r.toFixed(3)));
  };

  const categories = ["Semua", "Volume", "Panjang Rusuk", "Luas Sisi", "Luas Permukaan", "Sifat Kubus"];
  const filteredTopics =
    activeCategory === "Semua"
      ? CUBE_TOPICS_CATALOG
      : CUBE_TOPICS_CATALOG.filter((t) => t.category === activeCategory);

  const allSteps = [...solution.symbolicStepsLatex, ...solution.numericStepsLatex];
  const shownSteps = revealCount < 0 ? allSteps : allSteps.slice(0, revealCount);

  return (
    <div className="space-y-2.5 text-xs text-slate-800">
      {/* Reverse Calculator Bar: edit ANY value -> all 5 sync immediately */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Kalkulator Terbalik Kubus (isi salah satu)
          </span>
          <span className="text-[10px] font-semibold text-indigo-600">Sinkron otomatis</span>
        </div>
        <div className="grid grid-cols-5 gap-1">
          {(
            [
              ["r", "Rusuk (r)", solution.computed.r],
              ["Ls", "L. Sisi", solution.computed.Ls],
              ["Lp", "L. Perm", solution.computed.Lp],
              ["V", "Volume", solution.computed.V],
              ["Ktotal", "12r", solution.computed.Ktotal],
            ] as const
          ).map(([key, label, val]) => (
            <label key={key} className="flex flex-col gap-0.5">
              <span className="text-[9px] font-semibold text-slate-500 text-center">{label}</span>
              <input
                type="number"
                step="any"
                min="0.1"
                value={Number(val.toFixed(2))}
                onChange={(e) => handleReverseInput(key, e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-1 py-0.5 text-center font-mono text-[11px] font-bold outline-none focus:border-indigo-500"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
              activeCategory === cat
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 16-Topic Selector Dropdown + Quick List */}
      <select
        aria-label="Pilih Topik Kubus (16 Topik)"
        value={activeTopicId}
        onChange={(e) => {
          const next = e.target.value as CubeTopicId;
          onChangeTopic(next);
          setRevealCount(-1);
          const meta = CUBE_TOPICS_CATALOG.find((t) => t.id === next);
          if (meta) onHighlight3D?.(meta.highlight);
        }}
        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
      >
        {filteredTopics.map((t) => (
          <option key={t.id} value={t.id}>
            {t.number}. {t.title} ({t.knownLabel})
          </option>
        ))}
      </select>

      {/* Step-by-Step KaTeX Derivation Box */}
      <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/35 p-2.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-indigo-900">
            #{solution.topic.number} {solution.topic.title}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setRevealCount((prev) =>
                  prev < 0 ? 1 : prev >= allSteps.length ? -1 : prev + 1,
                )
              }
              className="rounded-md border border-indigo-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-50"
            >
              {revealCount < 0 ? "Step-by-Step" : `Langkah ${revealCount}/${allSteps.length}`}
            </button>
            {onSendToMathBlock && (
              <button
                type="button"
                onClick={() => onSendToMathBlock(allSteps.join(" \\\\ "))}
                className="rounded-md bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-indigo-700"
              >
                Ke Blok Rumus
              </button>
            )}
          </div>
        </div>

        <div className="space-y-1 rounded-lg bg-white/95 p-2 border border-indigo-100">
          {shownSteps.map((tex, idx) => (
            <div
              key={idx}
              className="overflow-x-auto py-0.5 text-slate-900"
              dangerouslySetInnerHTML={{ __html: renderLatex(tex) }}
            />
          ))}
        </div>

        {/* Prime Factorization & Unit-Digit Trick Callout (Topics #5 & #6) */}
        {solution.primeFactorResult && (
          <div className="rounded-lg border border-amber-200 bg-amber-50/90 px-2.5 py-1.5 text-[10px] text-amber-950">
            <div className="font-bold mb-0.5">Trik Akar Pangkat Tiga & Faktorisasi Prima:</div>
            <div>{solution.primeFactorResult.unitDigitTrickNote}</div>
          </div>
        )}

        {/* Interactive 6-Property Checklist (Topic #16) */}
        {solution.propertiesChecklist && (
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {solution.propertiesChecklist.map((prop) => (
              <button
                key={prop.id}
                type="button"
                onClick={() => onHighlight3D?.(prop.highlight)}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40"
              >
                <div className="text-[10px] font-bold text-slate-800">{prop.label}</div>
                <div className="text-[9px] text-slate-500 truncate">{prop.detail}</div>
                <div
                  className="mt-0.5 text-[10px] text-indigo-700"
                  dangerouslySetInnerHTML={{ __html: renderLatex(prop.formulaLatex) }}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
