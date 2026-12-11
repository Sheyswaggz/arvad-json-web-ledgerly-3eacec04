import { and, eq, lt, notInArray } from "drizzle-orm";
import * as schema from "../../server/db/schema";
import { keptHookIds, type Webhook } from "./hooks";
import { INBOUND_HOOKS } from "./inbound";
import type { RuntimeContext } from "./runtime";

const DAY = 86_400_000;

/**
 * How long a push event stays resumable. A tab keeps its last event id only while it stays open, and reconnects
 * within seconds once it can; a week covers a laptop shut over a long weekend. A resume from an older id finds
 * the events after it gone.
 */
export const PUSH_RESUME_WINDOW_MS = 7 * DAY;

/**
 * How long a webhook event's record keeps a repeat delivery from running twice. Senders retry a failed delivery
 * for up to three days and let an operator resend an event for up to thirty, each time signed afresh. A captured
 * request replayed after its record is gone fails its signature's timestamp check, which allows five minutes; a
 * hook whose sender signs no timestamp keeps its records for good instead.
 */
export const HOOK_RETRY_WINDOW_MS = 30 * DAY;

/** The daily pass over this workspace's push channel: deletes events older than the resume window. */
export async function pushRetention(rt: RuntimeContext): Promise<{ deleted: number }> {
  const before = new Date(rt.now().getTime() - PUSH_RESUME_WINDOW_MS);
  const deleted = await rt.write((tx) =>
    tx
      .delete(schema.shellPushEvent)
      .where(
        and(
          eq(schema.shellPushEvent.channel, `w:${rt.workspaceId}`),
          lt(schema.shellPushEvent.createdAt, before),
        ),
      )
      .returning({ id: schema.shellPushEvent.id }),
  );
  return { deleted: deleted.length };
}

/** The daily pass over this workspace's webhook events, for the app's webhooks. */
export const hookRetention = (rt: RuntimeContext): Promise<{ deleted: number }> =>
  pruneHookEvents(rt, INBOUND_HOOKS);

/**
 * Deletes this workspace's webhook event records older than the retry window, except those of the hooks that
 * declare `records: "keep"`.
 */
export async function pruneHookEvents(
  rt: RuntimeContext,
  hooks: readonly Webhook[],
): Promise<{ deleted: number }> {
  const before = new Date(rt.now().getTime() - HOOK_RETRY_WINDOW_MS);
  const kept = keptHookIds(hooks);
  const deleted = await rt.write((tx) =>
    tx
      .delete(schema.shellHookEvent)
      .where(
        and(
          eq(schema.shellHookEvent.workspaceId, rt.workspaceId),
          lt(schema.shellHookEvent.receivedAt, before),
          kept.length ? notInArray(schema.shellHookEvent.hookId, kept) : undefined,
        ),
      )
      .returning({ eventId: schema.shellHookEvent.eventId }),
  );
  return { deleted: deleted.length };
}
