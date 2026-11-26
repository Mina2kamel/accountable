import { render, screen } from "@testing-library/react";

import { Funnel, funnelGeometry } from "./Funnel";
import type { FunnelStep } from "./api";

const DATA: FunnelStep[] = [
  { stage: "new", value: 752500, count: 20 },
  { stage: "qualified", value: 686000, count: 16 },
  { stage: "proposal", value: 608000, count: 13 },
  { stage: "negotiation", value: 481000, count: 10 },
  { stage: "won", value: 312500, count: 7 },
];

describe("Funnel (H4)", () => {
  it("narrows each slice with its value", () => {
    const g = funnelGeometry(DATA);
    const widths = g.slices.map((s) => s.topWidth);
    expect(widths[0]).toBe(240);
    for (let i = 1; i < widths.length; i++) expect(widths[i]).toBeLessThan(widths[i - 1]);
    expect(widths[4]).toBeCloseTo((240 * 312500) / 752500, 5);
    expect(g.slices[0].bottomWidth).toBe(widths[1]);
  });

  it("labels each slice with the full USD value, deal count and share carried on", () => {
    render(<Funnel data={DATA} />);
    expect(screen.getByText("$752,500 USD")).toBeInTheDocument();
    expect(screen.getByText("$312,500 USD")).toBeInTheDocument();
    expect(screen.getByText("$752.5K")).toBeInTheDocument();
    expect(screen.getByText("20 deals · Every deal starts here")).toBeInTheDocument();
    expect(screen.getByText("16 deals · 91% carried on")).toBeInTheDocument();
    expect(screen.getByText("7 deals · 65% carried on")).toBeInTheDocument();
  });

  it("draws empty, single-stage and zero-value data without errors", () => {
    const error = vi.spyOn(console, "error");
    const { rerender, container } = render(<Funnel data={[]} />);
    expect(screen.getByText("No deals in the last 6 months.")).toBeInTheDocument();

    rerender(<Funnel data={[{ stage: "new", value: 1000, count: 1 }]} />);
    expect(screen.getByText("1 deal · Every deal starts here")).toBeInTheDocument();

    const zeros = DATA.map((d) => ({ ...d, value: 0, count: 0 }));
    rerender(<Funnel data={zeros} />);
    expect(screen.getAllByText("$0 USD")).toHaveLength(5);
    expect(screen.getAllByText(/0% carried on/)).toHaveLength(4);
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
