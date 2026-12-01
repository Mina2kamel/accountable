// Pipeline stages: order, names, colors (Decision 8) and usual probabilities (E4).

export const COLORS = {
  green: "#06D6A0",
  greenInk: "#048A67",
  marigold: "#FFC145",
  marigoldInk: "#B07A00",
  coral: "#F78C6B",
  cerulean: "#118AB2",
  raspberry: "#EF476F",
  raspberryInk: "#C9264D",
  midnight: "#073B4C",
  mist: "#CDD8DB",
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

export const STAGES: StageInfo[] = [
  { key: "new", name: "New", color: COLORS.cerulean, ink: "#FFFFFF", probability: 10 },
  {
    key: "qualified",
    name: "Qualified",
    color: COLORS.marigold,
    ink: COLORS.midnight,
    probability: 25,
  },
  { key: "proposal", name: "Proposal", color: COLORS.coral, ink: COLORS.midnight, probability: 50 },
  {
    key: "negotiation",
    name: "Negotiation",
    color: COLORS.midnight,
    ink: "#FFFFFF",
    probability: 75,
  },
  { key: "won", name: "Won", color: COLORS.green, ink: COLORS.midnight, probability: 100 },
  { key: "lost", name: "Lost", color: COLORS.raspberry, ink: "#FFFFFF", probability: 0 },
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
  { key: "lead", name: "Lead", color: COLORS.cerulean, ink: "#FFFFFF" },
  { key: "qualified", name: "Qualified", color: COLORS.marigold, ink: COLORS.midnight },
  { key: "customer", name: "Customer", color: COLORS.green, ink: COLORS.midnight },
];

export function statusInfo(status: Status) {
  return STATUSES.find((s) => s.key === status)!;
}

// Activity kinds: call Sea Green, note Marigold, email Cerulean, stage change Midnight.
export type Kind = "note" | "call" | "email" | "stage_change";

export const KIND_COLORS: Record<Kind, string> = {
  call: COLORS.green,
  note: COLORS.marigold,
  email: COLORS.cerulean,
  stage_change: COLORS.midnight,
};

export const KIND_NAMES: Record<Kind, string> = {
  note: "Note",
  call: "Call",
  email: "Email",
  stage_change: "Stage change",
};
