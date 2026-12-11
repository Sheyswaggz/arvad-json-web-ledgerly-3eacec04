import { describe, expect, it } from "vitest";
import { shownForRead } from "./extension-sections";

describe("shownForRead", () => {
  it("leaves an empty section out, heading and all, once its read answers with nothing", () => {
    expect(shownForRead("ready", 0)).toBe(false);
  });

  it("shows a section with rows, or with an action the reader may take there", () => {
    expect(shownForRead("ready", 3)).toBe(true);
    expect(shownForRead("ready", 0, true)).toBe(true);
  });

  it("waits while the read loads and shows a failed read, so its retry is in reach", () => {
    expect(shownForRead("loading", 0, true)).toBe(false);
    expect(shownForRead("error", 0)).toBe(true);
  });
});
