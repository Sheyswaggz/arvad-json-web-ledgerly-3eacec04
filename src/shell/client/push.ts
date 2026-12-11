import { useQueryClient } from "@tanstack/react-query";
import { getEventMeta } from "@orpc/client";
import { useEffect } from "react";
import { PUSH_REFRESHES } from "../../generated/registry";
import { client, familyKey, scopeKey } from "./rpc";

/** Follows the visitor's change feed while mounted, refreshing the queries of each changed topic. */
export function usePushRefresh(enabled: boolean) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let lastEventId: string | undefined;
    let delay = 500;
    (async () => {
      while (!controller.signal.aborted) {
        try {
          const events = await client.shell.events(undefined, {
            signal: controller.signal,
            lastEventId,
          });
          delay = 500;
          for await (const event of events) {
            lastEventId = getEventMeta(event)?.id ?? lastEventId;
            // "*": the server could not prove nothing was missed, so everything in this scope reloads.
            if (event.topic === "*")
              await queryClient.invalidateQueries({ queryKey: [...scopeKey()] });
            else
              for (const family of PUSH_REFRESHES[event.topic] ?? [event.topic])
                await queryClient.invalidateQueries({ queryKey: familyKey([family]) });
          }
        } catch {
          if (controller.signal.aborted) return;
        }
        await new Promise((r) => setTimeout(r, delay));
        delay = Math.min(delay * 2, 15_000);
      }
    })();
    return () => controller.abort();
  }, [enabled, queryClient]);
}
