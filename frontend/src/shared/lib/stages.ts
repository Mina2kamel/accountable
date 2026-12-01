// Pipeline stages: order, names, colors (Decision 8) and usual probabilities (E4).

// Colors are CSS custom properties from tokens.css, so they follow light and dark mode.
export const COLORS = {
  green: "var(--green)",
  greenInk: "var(--green-ink)",
  marigold: "var(--marigold)",
  marigoldInk: "var(--marigold-ink)",
  coral: "var(--coral)",
  cerulean: "var(--cerulean)",
  raspberry: "var(--raspberry)",
  raspberryInk: "var(--raspberry-ink)",
  midnight: "var(--midnight)",
  mist: "var(--mist)",
  /** Body text: Midnight in light mode, Sea Mist in dark mode. */
  text: "var(--text)",
} as const;

export type Stage = "new" | "qualified" | "proposal" | "negotiation" | "won" | "lost";

export interface StageInfo {
  key: Stage;
  name: string;
  /** Fill color for badges, swatches and chart marks. */
  color: string;
  /** Text color on that fill. */
  ink: string;
  probability: number;
}

const stage = (key: Stage, name: string, probability: number): StageInfo => ({
  key,
  name,
  color: `var(--stage-${key})`,
  ink: `var(--stage-${key}-ink)`,
  probability,
});

export const STAGES: StageInfo[] = [
  stage("new", "New", 10),
  stage("qualified", "Qualified", 25),
  stage("proposal", "Proposal", 50),
  stage("negotiation", "Negotiation", 75),
  stage("won", "Won", 100),
  stage("lost", "Lost", 0),
];

export const STAGE_KEYS: Stage[] = STAGES.map((s) => s.key);
export const OPEN_STAGES: Stage[] = ["new", "qualified", "proposal", "negotiation"];

const byKey = Object.fromEntries(STAGES.map((s) => [s.key, s])) as Record<Stage, StageInfo>;

export function stageInfo(stage: Stage): StageInfo {
  return byKey[stage];
}

export function stageName(stage: Stage): string {
  return byKey[stage].name;
}

export function usualProbability(stage: Stage): number {
  return byKey[stage].probability;
}

export function isOpen(stage: Stage): boolean {
  return OPEN_STAGES.includes(stage);
}

// Contact statuses: Lead in Cerulean, Qualified in Marigold, Customer in Sea Green.
export type Status = "lead" | "qualified" | "customer";

export const STATUSES: { key: Status; name: string; color: string; ink: string }[] = [
  { key: "lead", name: "Lead", color: "var(--cerulean-fill)", ink: "var(--on-fill)" },
  { key: "qualified", name: "Qualified", color: COLORS.marigold, ink: COLORS.midnight },
  { key: "customer", name: "Customer", color: COLORS.green, ink: COLORS.midnight },
];

export function statusInfo(status: Status) {
  return STATUSES.find((s) => s.key === status)!;
}

// Activity kinds: call Sea Green, note Marigold, email Cerulean, stage change Midnight.
export type Kind = "note" | "call" | "email" | "stage_change";

export const KIND_COLORS: Record<Kind, string> = {
  call: "var(--kind-call)",
  note: "var(--kind-note)",
  email: "var(--kind-email)",
  stage_change: "var(--kind-stage)",
};

/** The icon color on each kind's fill. */
export const KIND_INKS: Record<Kind, string> = {
  call: "var(--kind-call-ink)",
  note: "var(--kind-note-ink)",
  email: "var(--kind-email-ink)",
  stage_change: "var(--kind-stage-ink)",
};

export const KIND_NAMES: Record<Kind, string> = {
  note: "Note",
  call: "Call",
  email: "Email",
  stage_change: "Stage change",
};
