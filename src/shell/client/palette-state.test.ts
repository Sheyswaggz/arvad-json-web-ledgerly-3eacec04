import { describe, expect, it } from "vitest";
import { paletteReducer, type PaletteState } from "./palette-state";

const closed: PaletteState = { open: false, query: "" };

describe("paletteReducer", () => {
  it("holds what is typed while the palette is open", () => {
    const open = paletteReducer(closed, { kind: "open-change", open: true });
    expect(paletteReducer(open, { kind: "type", query: "wri" })).toEqual({
      open: true,
      query: "wri",
    });
  });

  it("clears what was typed when the palette closes, so it opens on an empty field", () => {
    const typed: PaletteState = { open: true, query: "write" };
    const shut = paletteReducer(typed, { kind: "open-change", open: false });
    expect(shut).toEqual(closed);
    expect(paletteReducer(shut, { kind: "open-change", open: true })).toEqual({
      open: true,
      query: "",
    });
  });

  it("keeps the same state when nothing changes, so the frame does not render again", () => {
    const typed: PaletteState = { open: true, query: "write" };
    expect(paletteReducer(typed, { kind: "open-change", open: true })).toBe(typed);
    expect(paletteReducer(typed, { kind: "type", query: "write" })).toBe(typed);
  });
});
