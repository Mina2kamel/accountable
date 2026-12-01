import {
  KIND_COLORS,
  KIND_INKS,
  OPEN_STAGES,
  STAGES,
  STATUSES,
  isOpen,
  stageName,
  usualProbability,
} from "./stages";

describe("stages", () => {
  it("are in pipeline order", () => {
    expect(STAGES.map((s) => s.key)).toEqual([
      "new",
      "qualified",
      "proposal",
      "negotiation",
      "won",
      "lost",
    ]);
    expect(STAGES.map((s) => s.name)).toEqual([
      "New",
      "Qualified",
      "Proposal",
      "Negotiation",
      "Won",
      "Lost",
    ]);
    expect(OPEN_STAGES).toEqual(["new", "qualified", "proposal", "negotiation"]);
    expect(stageName("negotiation")).toBe("Negotiation");
  });

  it("point to the stage color tokens (Decision 8)", () => {
    expect(STAGES.map((s) => [s.color, s.ink])).toEqual([
      ["var(--stage-new)", "var(--stage-new-ink)"],
      ["var(--stage-qualified)", "var(--stage-qualified-ink)"],
      ["var(--stage-proposal)", "var(--stage-proposal-ink)"],
      ["var(--stage-negotiation)", "var(--stage-negotiation-ink)"],
      ["var(--stage-won)", "var(--stage-won-ink)"],
      ["var(--stage-lost)", "var(--stage-lost-ink)"],
    ]);
  });

  it("have the usual probabilities (E4)", () => {
    expect(STAGES.map((s) => usualProbability(s.key))).toEqual([10, 25, 50, 75, 100, 0]);
  });

  it("know which are open", () => {
    expect(isOpen("proposal")).toBe(true);
    expect(isOpen("won")).toBe(false);
    expect(isOpen("lost")).toBe(false);
  });

  it("color contact statuses", () => {
    expect(STATUSES.map((s) => [s.name, s.color])).toEqual([
      ["Lead", "var(--cerulean-fill)"],
      ["Qualified", "var(--marigold)"],
      ["Customer", "var(--green)"],
    ]);
  });

  it("color activity kinds with their tokens", () => {
    expect(KIND_COLORS.stage_change).toBe("var(--kind-stage)");
    expect(KIND_INKS.stage_change).toBe("var(--kind-stage-ink)");
    expect(KIND_COLORS.call).toBe("var(--kind-call)");
  });
});
