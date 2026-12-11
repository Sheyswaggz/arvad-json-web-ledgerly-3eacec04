import { ORPCError, os } from "@orpc/server";
import type { PushEvent } from "./push";
import type { RuntimeContext, SignedInUser } from "./runtime";

export interface ShellContext {
  rt: RuntimeContext;
  push: {
    subscribe(
      lastEventId: string | undefined,
      signal: AbortSignal | undefined,
    ): AsyncIterable<PushEvent>;
  };
}

export const base = os.$context<ShellContext>();

/** Procedures for a signed-in person; the handler's `rt.user` is narrowed to non-null. */
export const authed = base.use(({ context, next }) => {
  const user = context.rt.user;
  if (!user) throw new ORPCError("UNAUTHORIZED");
  return next({ context: { rt: context.rt as RuntimeContext & { user: SignedInUser } } });
});
