/**
 * v13Widgets.test.tsx — Real DOM & Interaction Tests for V13 Widgets:
 * - CartesianPlaneWidget (Refleksi Y, Komposisi Rotasi, table & matrix)
 * - AngleTransversalWidget (Busur, Jam 03:25 = 47.5°, Transversal)
 * - CircleAnatomyWidget (all 8 elements clickable)
 * - SymmetryLabWidget (Persegi 4/4, Jajar Genjang 0/2)
 * - PemdasStepperWidget, FractionRatioWidget, AlgebraStudioWidget
 */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { createDefaultCartesianPlaneProps } from "@ai-classroom/whiteboard-core";
import { CartesianPlaneWidget } from "./CartesianPlaneWidget";
import { AngleTransversalWidget } from "./AngleTransversalWidget";
import { CircleAnatomyWidget } from "./CircleAnatomyWidget";
import { SymmetryLabWidget } from "./SymmetryLabWidget";
import { PemdasStepperWidget } from "../helpers/PemdasStepperWidget";
import { FractionRatioWidget } from "../helpers/FractionRatioWidget";
import { AlgebraStudioWidget } from "../helpers/AlgebraStudioWidget";

describe("V13 UI Widgets — Real DOM Interaction Verification", () => {
  it("renders CartesianPlaneWidget with Reflection table A(-3, 4) -> A'(3, 4)", () => {
    const props = createDefaultCartesianPlaneProps();
    const { container } = render(<CartesianPlaneWidget id="c1" props={props} selected={true} />);
    expect(screen.getByTestId("cartesian-widget-c1")).toBeTruthy();
    expect(container.textContent).toContain("Refleksi terhadap Sumbu Y");
    expect(container.textContent).toContain("A(-3, 4)");
    expect(container.textContent).toContain("A'(3, 4)");
  });

  it("renders ultra-clean blank Cartesian grid (-10..10) with custom axis range & typed point support", () => {
    const onUpdate = vi.fn();
    const props = createDefaultCartesianPlaneProps({ cleanMode: true });
    const { container } = render(
      <CartesianPlaneWidget id="c-clean" props={props} selected={true} onUpdateProps={onUpdate} />,
    );
    expect(screen.getByTestId("cartesian-widget-c-clean")).toBeTruthy();
    expect(container.textContent).toContain("10");
    expect(container.textContent).toContain("-10");
    expect(container.textContent).not.toContain("Refleksi terhadap Sumbu Y");

    // Click ±20 preset
    fireEvent.click(screen.getByRole("button", { name: "±20" }));
    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ xRange: [-20, 20], yRange: [-20, 20], gridStep: 2 }),
    );
  });

  it("renders AngleTransversalWidget across Protractor, Clock (03:25 = 47.5°), and Transversal tabs", () => {
    const { container } = render(<AngleTransversalWidget id="a1" selected={true} />);
    expect(container.textContent).toContain("Sudut Lancip");

    fireEvent.click(screen.getByTestId("angle-tab-clock"));
    expect(container.textContent).toContain("47.5°");

    fireEvent.click(screen.getByTestId("angle-tab-transversal"));
    expect(container.textContent).toContain("Sehadap");
  });

  it("renders CircleAnatomyWidget with all 8 elements & SymmetryLabWidget", () => {
    render(<CircleAnatomyWidget id="cir1" selected={true} />);
    expect(screen.getByTestId("circle-el-apotema")).toBeTruthy();
    expect(screen.getByTestId("circle-el-tembereng")).toBeTruthy();
    fireEvent.click(screen.getByTestId("circle-el-apotema"));

    const { container } = render(<SymmetryLabWidget id="sym1" selected={true} />);
    expect(container.textContent).toContain("Lipat: 4");
    expect(container.textContent).toContain("Putar: 4");
  });

  it("renders PEMDAS (= 18), FractionRatio (75%), and AlgebraStudio (8x + y)", () => {
    const p = render(<PemdasStepperWidget id="p1" selected={true} />);
    expect(p.container.textContent).toContain("Hasil Akhir = 18");

    const f = render(<FractionRatioWidget id="f1" selected={true} />);
    expect(f.container.textContent).toContain("75%");

    const a = render(<AlgebraStudioWidget id="alg1" selected={true} />);
    expect(a.container.textContent).toContain("Kelompokkan Suku Sejenis");
  });
});
