import type { OnboardingDef } from "../api/registry-types";

/** The onboarding items an action completes: those whose `done` names it. */
export function itemsDoneBy(items: readonly OnboardingDef[], action: string): string[] {
  return items.filter((o) => "action" in o.done && o.done.action === action).map((o) => o.id);
}
