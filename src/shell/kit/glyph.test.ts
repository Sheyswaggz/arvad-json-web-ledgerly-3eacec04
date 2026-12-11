import { describe, expect, it } from "vitest";
import { GLYPH_TONES, glyphInitial, glyphTone } from "./glyph";

describe("glyphTone", () => {
  it("draws the same seed on the same tint every time", () => {
    expect(glyphTone("it-0001")).toBe(glyphTone("it-0001"));
  });

  it("spreads seeds over the categorical tones", () => {
    const tones = new Set(Array.from({ length: 50 }, (_, i) => glyphTone(`record-${i}`)));
    expect(tones.size).toBeGreaterThan(3);
    for (const tone of tones) expect(GLYPH_TONES).toContain(tone);
  });
});

describe("glyphInitial", () => {
  it("is the first letter or digit, upper-cased", () => {
    expect(glyphInitial("write the brief")).toBe("W");
    expect(glyphInitial("  ★ 2026 plan")).toBe("2");
    expect(glyphInitial("élan")).toBe("É");
  });

  it("is empty for a name without one", () => {
    expect(glyphInitial("")).toBe("");
    expect(glyphInitial("—")).toBe("");
  });
});
