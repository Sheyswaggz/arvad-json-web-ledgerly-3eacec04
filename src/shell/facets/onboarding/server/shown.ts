import type { ShellContext } from "../../../server/orpc";

/** The onboarding facet is off: there is no checklist. */
export async function checklistShown(_context: ShellContext): Promise<boolean> {
  return false;
}
