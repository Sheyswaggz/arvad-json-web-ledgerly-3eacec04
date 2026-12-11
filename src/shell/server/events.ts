import { withEventMeta } from "@orpc/server";
import { authed } from "./orpc";

/** The signed-in visitor's change feed: one event per topic changed in their workspace. */
export const shellApi = {
  events: authed.handler(async function* ({ context: { push }, lastEventId, signal }) {
    for await (const e of push.subscribe(lastEventId, signal))
      yield withEventMeta({ topic: e.topic }, { id: e.id });
  }),
};
