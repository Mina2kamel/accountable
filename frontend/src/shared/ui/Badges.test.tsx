import { render, screen } from "@testing-library/react";

import { LateBadge, StageBadge, StatusBadge } from "./Badges";

describe("badges", () => {
  it("fill stage badges with the stage color and ink", () => {
    render(<StageBadge stage="lost" />);
    const badge = screen.getByText("Lost");
    expect(badge).toHaveStyle({ background: "#EF476F", color: "#FFFFFF" });
  });

  it("use Midnight text on Sea Green for Won", () => {
    render(<StageBadge stage="won" />);
    expect(screen.getByText("Won")).toHaveStyle({ background: "#06D6A0", color: "#073B4C" });
  });

  it("color contact statuses", () => {
    render(<StatusBadge status="lead" />);
    expect(screen.getByText("Lead")).toHaveStyle({ background: "#118AB2" });
  });

  it("show Late only when the flag is set (E2)", () => {
    const { rerender } = render(<LateBadge late={false} />);
    expect(screen.queryByText("Late")).not.toBeInTheDocument();
    rerender(<LateBadge late />);
    expect(screen.getByText("Late")).toHaveClass("late-badge");
  });
});
