// Colors live in one place (spec: Color tokens): no .ts or .tsx file holds a color literal.
import fs from "node:fs";
import path from "node:path";

const SRC = path.resolve(__dirname, "../..");
// These tests check the color values themselves, so they're allowed to spell them out.
const ALLOWED = new Set(["shared/styles/contrast.test.ts", "shared/styles/tokens.test.ts"]);
const COLOR_LITERAL = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\brgba?\(|\bhsla?\(/gi;

function sourceFiles(): string[] {
  return fs
    .readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .map((file) => file.split(path.sep).join("/"))
    .filter((file) => /\.tsx?$/.test(file) && !ALLOWED.has(file));
}

describe("color tokens", () => {
  it("finds the source files", () => {
    expect(sourceFiles()).toContain("shared/lib/stages.ts");
  });

  it("keeps every color out of .ts and .tsx files", () => {
    const offenders = sourceFiles().flatMap((file) => {
      const text = fs.readFileSync(path.join(SRC, file), "utf8");
      return (text.match(COLOR_LITERAL) ?? []).map((hit) => `${file}: ${hit}`);
    });
    expect(offenders).toEqual([]);
  });

  it("catches a color literal", () => {
    expect('fill="#fff"'.match(COLOR_LITERAL)).toEqual(["#fff"]);
    expect("rgba(0, 0, 0, 0.5)".match(COLOR_LITERAL)).toEqual(["rgba("]);
  });
});
