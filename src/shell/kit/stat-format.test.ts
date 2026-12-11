import { describe, expect, it } from "vitest";
import { durationFormat, statFormat } from "./stat-format";

describe("statFormat", () => {
  it("prints a duration stat as a length of time in its field's unit, never raw seconds", () => {
    const seconds = statFormat({ show: "duration", unit: "seconds" });
    expect(seconds(42)).toBe("42 sec");
    expect(seconds(1500)).toBe("25 min");
    expect(seconds(12_030)).toBe("3 hr, 21 min");
    expect(seconds(7200)).toBe("2 hr");
    expect(statFormat({ show: "duration", unit: "minutes" })(95)).toBe("1 hr, 35 min");
    expect(statFormat({ show: "duration" })(45)).toBe("45 min");
  });

  it("prints a money stat in its currency and a percentage stat as a percentage", () => {
    expect(statFormat({ money: { currency: "USD", minorDigits: 2 } })(1_240_000)).toBe("$12,400");
    expect(statFormat({ show: "percent" })(42.5)).toBe("42.5%");
  });

  it("prints any other stat as a number", () => {
    expect(statFormat({})(12_400)).toBe("12,400");
  });

  it("formats a change below zero with its sign", () => {
    expect(durationFormat("seconds")(-90)).toBe("-2 min");
  });
});
