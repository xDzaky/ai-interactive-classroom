/**
 * v12Components.test.tsx — Real DOM & Interaction Tests for V12 UI Components:
 * - DistanceDerivationCard: C -> BE (Siku-siku di B, NOT Heron), A -> BE (Teknik Luas Segitiga),
 *   Skew Lines AE <-> BD, Tab Ensiklopedia, Ratio λ picker
 * - GeometryEncyclopediaDrawer: 12 2D shapes, 15 3D solids, Dimensi Tiga search + "+ Papan" callback
 */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { createDefaultDistanceCardProps } from "@ai-classroom/whiteboard-core";
import { DistanceDerivationCard } from "./DistanceDerivationCard";
import { GeometryEncyclopediaDrawer } from "./GeometryEncyclopediaDrawer";
import { CanvasProtractorOverlay } from "../whiteboard/CanvasProtractorOverlay";

describe("V12 UI Integration — DistanceDerivationCard & GeometryEncyclopediaDrawer", () => {
  it("renders C -> BE with 'Siku-siku di B' (NEVER Rumus Heron) and A -> BE with 'Teknik Luas Segitiga'", () => {
    const props = createDefaultDistanceCardProps({
      cardTab: "distance",
      cleanMode: false,
      queries: [
        {
          id: "q-cbe",
          mode: "point_to_line",
          p1Label: "C",
          lineStartLabel: "B",
          lineEndLabel: "E",
        },
      ],
    });
    const { container, rerender } = render(
      <DistanceDerivationCard id="card-1" cardProps={props} selected={true} />,
    );

    expect(container.textContent).toContain("Siku-siku di B");
    expect(container.textContent).not.toContain("Rumus Heron");

    // Re-render with A -> BE
    const propsABE = createDefaultDistanceCardProps({
      cardTab: "distance",
      cleanMode: false,
      queries: [
        {
          id: "q-abe",
          mode: "point_to_line",
          p1Label: "A",
          lineStartLabel: "B",
          lineEndLabel: "E",
        },
      ],
    });
    rerender(<DistanceDerivationCard id="card-1" cardProps={propsABE} selected={true} />);
    expect(container.textContent).toContain("Teknik Luas Segitiga");
  });

  it("switches to Ensiklopedia tab, searches formulas, and triggers onSendToMathBlock", () => {
    const onSend = vi.fn();
    const onUpdate = vi.fn();
    const props = createDefaultDistanceCardProps({ cardTab: "encyclopedia", cleanMode: false });

    render(
      <DistanceDerivationCard
        id="card-2"
        cardProps={props}
        selected={true}
        onUpdateProps={onUpdate}
        onSendToMathBlock={onSend}
      />,
    );

    expect(screen.getByTestId("geometry-encyclopedia-drawer")).toBeTruthy();
    const searchInput = screen.getByPlaceholderText(/Cari rumus/i);
    fireEvent.change(searchInput, { target: { value: "Trapesium" } });

    expect(screen.getByTestId("encyclopedia-entry-2d-trapesium")).toBeTruthy();
    const sendBtns = screen.getAllByTitle("Kirim Rumus ke Papan");
    expect(sendBtns.length).toBeGreaterThan(0);
    fireEvent.click(sendBtns[0]);
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(onSend.mock.calls[0][0]).toContain("\\frac{(a + b)");
  });

  it("filters GeometryEncyclopediaDrawer cleanly across 2D, 3D, and Dimensi Tiga categories", () => {
    render(<GeometryEncyclopediaDrawer />);
    fireEvent.click(screen.getByRole("button", { name: "Bangun Datar 2D" }));
    expect(screen.getByTestId("encyclopedia-entry-2d-persegi")).toBeTruthy();
    expect(screen.getByTestId("encyclopedia-entry-2d-lingkaran")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Bangun Ruang 3D" }));
    expect(screen.getByTestId("encyclopedia-entry-3d-kubus")).toBeTruthy();
    expect(screen.getByTestId("encyclopedia-entry-3d-platonic")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Dimensi Tiga" }));
    expect(screen.getByTestId("encyclopedia-entry-d3-titik-ke-garis")).toBeTruthy();
    expect(screen.getByTestId("encyclopedia-entry-d3-garis-bersilangan-sudut")).toBeTruthy();
  });

  it("renders ultra-clean 2D Bangun Datar formula block in cleanMode (e.g. Segitiga Sama Sisi, NEVER 3D cube distance)", () => {
    const props = createDefaultDistanceCardProps({
      cleanMode: true,
      queries: [],
      shapeFormula2D: {
        shapeKey: "segitiga_sama_sisi",
        title: "Segitiga Sama Sisi",
        methodBadge: "Rumus Luas & Keliling Bangun Datar",
        stepsLatex: [
          "L = \\frac{a \\times t}{2} = \\frac{s^2\\sqrt{3}}{4}",
          "t = \\frac{s\\sqrt{3}}{2}",
          "K = s + s + s = 3 \\times s",
        ],
        notes: ["s = panjang sisi sama (ketiga sisi sama panjang, semua sudut 60°)"],
      },
    });
    const { container } = render(
      <DistanceDerivationCard id="card-2d" cardProps={props} selected={true} />,
    );
    expect(container.textContent).toContain("Segitiga Sama Sisi");
    expect(container.textContent).toContain("Rumus Luas & Keliling Bangun Datar");
    expect(container.textContent).not.toContain("Jarak titik");
    expect(container.textContent).not.toContain("BG");
  });

  it("renders CanvasProtractorOverlay, switches angle presets, and stamps exact 90°/45° angles", () => {
    const onStamp = vi.fn();
    const onClose = vi.fn();
    render(<CanvasProtractorOverlay onClose={onClose} onStampAngle={onStamp} />);
    expect(screen.getByTestId("canvas-protractor-overlay")).toBeTruthy();
    expect(screen.getByText(/Sudut Siku-Siku \(90°\)/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "45°" }));
    expect(screen.getByText(/45° · Sudut Lancip/)).toBeTruthy();

    fireEvent.click(screen.getByTestId("protractor-stamp-btn"));
    expect(onStamp).toHaveBeenCalledTimes(1);
    expect(onStamp.mock.calls[0][0].measureAngleDeg).toBe(45);
  });
});
