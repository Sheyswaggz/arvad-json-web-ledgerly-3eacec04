import { useRouteContext } from "@tanstack/react-router";
import { API_ACCESS } from "../../generated/registry";

export type Access = "ok" | "no-access" | "upgrade";

/** Whether this person may call an API (by its path, `probe.items.complete`): its permission, then the plan. */
export function useApiAccess(api: string): Access {
  const { me } = useRouteContext({ from: "/_app" });
  const need = API_ACCESS[api];
  if (!need) return "ok";
  if (need.permission && !me.permissions.includes(need.permission)) return "no-access";
  if (need.entitlement && !me.entitlements.includes(need.entitlement)) return "upgrade";
  return "ok";
}

/** For each API of a list (the entries of an extension point), whether this person may call it. */
export function useApisAllowed(apis: readonly string[]): boolean[] {
  const { me } = useRouteContext({ from: "/_app" });
  return apis.map((api) => {
    const need = API_ACCESS[api];
    return (
      !need ||
      ((!need.permission || me.permissions.includes(need.permission)) &&
        (!need.entitlement || me.entitlements.includes(need.entitlement)))
    );
  });
}
