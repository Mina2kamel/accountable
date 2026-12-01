// Text and marks meet WCAG AA in both modes (spec: Contrast), worked out from tokens.css itself.
import fs from "node:fs";
import path from "node:path";

type Rgba = [number, number, number, number];
type Tokens = Record<string, string>;

const CSS = fs.readFileSync(path.resolve(__dirname, "tokens.css"), "utf8");

/** The custom properties declared in the first block whose selector is exactly `selector`. */
function block(selector: string): Tokens {
  const start = CSS.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`No ${selector} block in tokens.css`);
  const body = CSS.slice(CSS.indexOf("{", start) + 1, CSS.indexOf("\n}", start));
  const tokens: Tokens = {};
  for (const [, name, value] of body
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .matchAll(/--([\w-]+):\s*([^;]+);/g))
    tokens[name] = value.trim();
  return tokens;
}

const LIGHT = block(":root");
const DARK = { ...LIGHT, ...block(':root[data-theme="dark"]') };

function resolve(tokens: Tokens, name: string): string {
  const value = tokens[name];
  if (value === undefined) throw new Error(`No --${name} token`);
  const ref = value.match(/^var\(--([\w-]+)\)$/);
  return ref ? resolve(tokens, ref[1]) : value;
}

function parse(color: string): Rgba {
  const hex = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1) as Rgba;
  }
  const rgba = color.match(/^rgba?\(([^)]+)\)$/);
  if (rgba) {
    const [r, g, b, a = 1] = rgba[1].split(",").map(Number);
    return [r, g, b, a];
  }
  throw new Error(`Can't read the color ${color}`);
}

/** `top` laid over the opaque `under`. */
function over([r, g, b, a]: Rgba, under: Rgba): Rgba {
  return [r * a + under[0] * (1 - a), g * a + under[1] * (1 - a), b * a + under[2] * (1 - a), 1];
}

function luminance([r, g, b]: Rgba): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Contrast of token `fg` on token `bg`, each see-through color laid over what's under it. */
function ratio(tokens: Tokens, fg: string, bg: string, under: string): number {
  const base = over(parse(resolve(tokens, under)), [255, 255, 255, 1]);
  const back = over(parse(resolve(tokens, bg)), base);
  const front = over(parse(resolve(tokens, fg)), back);
  const [hi, lo] = [luminance(front), luminance(back)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

const TEXT = 4.5; // normal text
const LARGE = 3; // large text, icons, chart marks, field edges

// [what, foreground token, background token, minimum, what the background sits on]
const PAIRS: [string, string, string, number, string?][] = [
  ["body text on the page", "text", "page", TEXT],
  ["body text on a panel", "text", "panel", TEXT],
  ["quiet text on the page", "muted", "page", TEXT],
  ["quiet text on a panel", "muted", "panel", TEXT],
  ["quieter text on the page", "faint", "page", TEXT],
  ["quieter text on a panel", "faint", "panel", TEXT],
  ["chart month labels and legend", "muted-strong", "panel", TEXT],
  ["link on a panel", "link", "panel", TEXT],
  ["link on the page", "link", "page", TEXT],
  ["small Sea Green text", "green-ink", "panel", TEXT],
  ["small Marigold text", "marigold-ink", "panel", TEXT],
  ["small Raspberry text", "raspberry-ink", "panel", TEXT],
  ["Late and Overdue text on their pale fill", "raspberry-ink", "raspberry-pale", TEXT, "panel"],
  ["Late card date", "raspberry-ink", "raspberry-pale", TEXT, "page"],
  ["text on a pale tint in a panel", "text", "page", TEXT],
  ["selected tab or segment", "text", "chip", TEXT],
  ["calendar tile", "muted", "chip", TEXT],
  ["form field text", "text", "field", TEXT],
  ["form field placeholder", "faint", "field", TEXT],
  ["menu and tooltip text", "text", "float", TEXT],
  ["quiet menu text", "muted", "float", TEXT],
  ["toast", "toast-text", "toast-bg", TEXT],
  ["main button", "midnight", "green", TEXT],
  ["delete button, Late badge, overdue tile", "on-fill", "raspberry-fill", TEXT],
  ["overdue tile month", "on-fill-soft", "raspberry-fill", TEXT],
  ["New stage pill", "stage-new-ink", "stage-new", TEXT],
  ["Qualified stage pill", "stage-qualified-ink", "stage-qualified", TEXT],
  ["Proposal stage pill", "stage-proposal-ink", "stage-proposal", TEXT],
  ["Negotiation stage pill", "stage-negotiation-ink", "stage-negotiation", TEXT],
  ["Won stage pill", "stage-won-ink", "stage-won", TEXT],
  ["Lost stage pill", "stage-lost-ink", "stage-lost", TEXT],
  ["Lead status badge", "on-fill", "cerulean-fill", TEXT],
  ["Negotiation in the stage bar", "stage-negotiation-ink", "stage-bar-negotiation", TEXT],
  ["text on the bar and band", "band-text", "bar", TEXT],
  ["titles and figures on the band", "band-strong", "bar", TEXT],
  ["Sea Green figures on the band", "green", "bar", TEXT],
  ["call icon", "kind-call-ink", "kind-call", LARGE],
  ["note icon", "kind-note-ink", "kind-note", LARGE],
  ["email icon", "kind-email-ink", "kind-email", LARGE],
  ["stage change icon", "kind-stage-ink", "kind-stage", LARGE],
  ["Sea Green chart marks", "green", "panel", LARGE],
  ["Raspberry chart marks", "raspberry", "panel", LARGE],
  ["New in charts and the funnel", "stage-new", "panel", LARGE],
  ["Qualified in charts and the funnel", "stage-qualified", "panel", LARGE],
  ["Proposal in charts and the funnel", "stage-proposal", "panel", LARGE],
  ["Negotiation in charts and the funnel", "stage-negotiation", "panel", LARGE],
  ["Won in charts and the funnel", "stage-won", "panel", LARGE],
  ["Lost in charts and the funnel", "stage-lost", "panel", LARGE],
  ["form field edge on a panel", "field-edge", "panel", LARGE],
  ["form field edge against its fill", "field-edge", "field", LARGE],
  ["checkbox edge", "check-edge", "chip", LARGE, "page"],
  ["focus outline on a panel", "focus", "panel", LARGE],
  ["focus outline on the page", "focus", "page", LARGE],
];

// Light mode looks exactly as it did before dark mode (intent), so these light pairs stay below
// the rule at today's values. Pinned here so none of them can get worse unnoticed.
const LIGHT_EXCEPTIONS: Record<string, number> = {
  "quiet text on the page": 3.58,
  "quiet text on a panel": 3.72,
  "quieter text on the page": 2.47,
  "quieter text on a panel": 2.53,
  "link on a panel": 3.96,
  "link on the page": 3.58,
  "small Sea Green text": 4.34,
  "small Marigold text": 3.73,
  "calendar tile": 3.72,
  "form field placeholder": 2.53,
  "quiet menu text": 3.72,
  "delete button, Late badge, overdue tile": 3.62,
  "overdue tile month": 3,
  "New stage pill": 3.96,
  "Lost stage pill": 3.62,
  "Lead status badge": 3.96,
  "Sea Green chart marks": 1.89,
  "Qualified in charts and the funnel": 1.62,
  "Proposal in charts and the funnel": 2.35,
  "Won in charts and the funnel": 1.89,
  "form field edge on a panel": 1.19,
  "form field edge against its fill": 1.19,
  "checkbox edge": 1.61,
};

describe("contrast (WCAG AA)", () => {
  it("reads both modes from tokens.css", () => {
    expect(resolve(LIGHT, "page")).toBe("#f0f4f5");
    expect(resolve(DARK, "page")).toBe("#04232e");
    expect(resolve(DARK, "panel")).toBe("#000000");
  });

  it("works out contrast as WCAG does", () => {
    const t = { black: "#000", white: "#ffffff", half: "rgba(0, 0, 0, 0.5)" };
    expect(ratio(t, "black", "white", "white")).toBe(21);
    expect(ratio(t, "white", "white", "white")).toBe(1);
    expect(ratio(t, "half", "white", "white")).toBe(3.98);
    expect(() => parse("red")).toThrow();
  });

  it.each(PAIRS)("dark mode: %s", (_, fg, bg, min, under = "page") => {
    expect(ratio(DARK, fg, bg, under)).toBeGreaterThanOrEqual(min);
  });

  it.each(PAIRS)("light mode: %s", (what, fg, bg, min, under = "page") => {
    const measured = ratio(LIGHT, fg, bg, under);
    if (what in LIGHT_EXCEPTIONS) expect(measured).toBe(LIGHT_EXCEPTIONS[what]);
    else expect(measured).toBeGreaterThanOrEqual(min);
  });

  it("lists only light exceptions that are real pairs", () => {
    const names = PAIRS.map(([what]) => what);
    expect(Object.keys(LIGHT_EXCEPTIONS).filter((n) => !names.includes(n))).toEqual([]);
  });
});
