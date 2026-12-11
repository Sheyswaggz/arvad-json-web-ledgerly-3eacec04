import { describe, expect, it } from "vitest";
import type { OnboardingDef } from "../api/registry-types";
import { itemsDoneBy } from "./onboarding-marks";

const items: OnboardingDef[] = [
  {
    id: "m.first",
    label: "m.first",
    to: "/items",
    done: { source: ["m", "sources", "items", "count"] },
  },
  { id: "m.invite", label: "m.invite", to: "/members", done: { action: "m.invite" } },
  { id: "m.tour", label: "m.tour", to: "/items", done: { action: "m.open" } },
  { id: "m.again", label: "m.again", to: "/items", done: { action: "m.open" } },
];

describe("itemsDoneBy", () => {
  it("names every item the action completes", () => {
    expect(itemsDoneBy(items, "m.open")).toEqual(["m.tour", "m.again"]);
    expect(itemsDoneBy(items, "m.invite")).toEqual(["m.invite"]);
  });

  it("names none for an action no item waits on, and never an item done by a count", () => {
    expect(itemsDoneBy(items, "m.new")).toEqual([]);
    expect(itemsDoneBy(items, "m.first")).toEqual([]);
  });
});
