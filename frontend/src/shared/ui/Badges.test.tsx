import { render, screen } from "@testing-library/react";

import { LateBadge, StageBadge, StatusBadge } from "./Badges";

describe("badges", () => {
  it("fill stage badges with the stage color and ink tokens", () => {
    render(<StageBadge stage="lost" />);
    const badge = screen.getByText("Lost");
    expect(badge.style.background).toBe("var(--stage-lost)");
    expect(badge.style.color).toBe("var(--stage-lost-ink)");
  });

  it("use the Won tokens for Won", () => {
    render(<StageBadge stage="won" />);
    const badge = screen.getByText("Won");
    expect(badge.style.background).toBe("var(--stage-won)");
    expect(badge.style.color).toBe("var(--stage-won-ink)");
  });

  it("color contact statuses", () => {
    render(<StatusBadge status="lead" />);
    expect(screen.getByText("Lead").style.background).toBe("var(--cerulean-fill)");
  });

  it("show Late only when the flag is set (E2)", () => {
    const { rerender } = render(<LateBadge late={false} />);
    expect(screen.queryByText("Late")).not.toBeInTheDocument();
    rerender(<LateBadge late />);
    expect(screen.getByText("Late")).toHaveClass("late-badge");
  });
});
