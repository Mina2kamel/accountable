import {
  COLORS,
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

  it("use the brand colors from Decision 8", () => {
    expect(STAGES.map((s) => s.color)).toEqual([
      COLORS.cerulean,
      COLORS.marigold,
      COLORS.coral,
      COLORS.midnight,
      COLORS.green,
      COLORS.raspberry,
    ]);
    expect(COLORS.cerulean).toBe("#118AB2");
    expect(COLORS.raspberry).toBe("#EF476F");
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
      ["Lead", COLORS.cerulean],
      ["Qualified", COLORS.marigold],
      ["Customer", COLORS.green],
    ]);
  });
});
