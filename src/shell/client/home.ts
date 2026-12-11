import { GUEST_HOME, HOME, HOME_SEARCH } from "../../generated/config";

/** Where opening the app leads a person of this role in their workspace: a guest's own home when a module names one. */
export function homeFor(role: string): { to: string; search: Record<string, unknown> } {
  return role === "guest" && GUEST_HOME
    ? { to: GUEST_HOME.path, search: GUEST_HOME.search }
    : { to: HOME, search: HOME_SEARCH };
}
