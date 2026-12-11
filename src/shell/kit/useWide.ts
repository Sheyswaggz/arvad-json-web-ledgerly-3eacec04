import { useSyncExternalStore } from "react";

const QUERY = "(min-width: 600px)";

/** Whether the viewport is at least the medium breakpoint (600 px), following resizes. */
export function useWide(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const m = window.matchMedia(QUERY);
      m.addEventListener("change", notify);
      return () => m.removeEventListener("change", notify);
    },
    () => window.matchMedia(QUERY).matches,
    () => true,
  );
}
