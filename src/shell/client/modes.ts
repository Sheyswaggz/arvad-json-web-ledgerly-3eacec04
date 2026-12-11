import { useRouteContext } from "@tanstack/react-router";
import { DEMO_ONLY_PATHS } from "../../generated/registry";

/** Whether a path leads somewhere in the current mode: a demo-only feature's pages do not exist in production. */
export function useExists(): (to: string) => boolean {
  const { runtime } = useRouteContext({ from: "/_app" });
  return (to) => runtime.mode !== "production" || !DEMO_ONLY_PATHS.includes(to);
}
