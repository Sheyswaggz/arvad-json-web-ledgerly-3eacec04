import { describe, expect, it } from "vitest";
import { chordParts, chordText } from "./keys";

const names = { ctrl: "Ctrl", shift: "Shift" };

describe("chordParts", () => {
  it("splits a chord into its keys and a sequence into its chords", () => {
    expect(chordParts("mod+shift+k")).toEqual([["mod", "shift", "K"]]);
    expect(chordParts("g d")).toEqual([["G"], ["D"]]);
    expect(chordParts("?")).toEqual([["?"]]);
  });
});

describe("chordText", () => {
  it("uses the Command symbols on an Apple keyboard", () => {
    expect(chordText("mod+shift+k", true, names)).toBe("⌘⇧K");
  });

  it("names Ctrl and Shift elsewhere", () => {
    expect(chordText("mod+shift+k", false, names)).toBe("Ctrl+Shift+K");
  });

  it("separates a sequence's keys", () => {
    expect(chordText("g d", false, names)).toBe("G D");
    expect(chordText("c", true, names)).toBe("C");
  });
});
