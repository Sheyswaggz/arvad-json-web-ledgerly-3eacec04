import { ORPCError } from "@orpc/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import * as schema from "../../../../server/db/schema";
import { base } from "../../../server/orpc";
import type { RuntimeContext, SignedInUser } from "../../../server/runtime";

const signedIn = (rt: RuntimeContext) => {
  if (!rt.user) throw new ORPCError("UNAUTHORIZED");
  return rt as RuntimeContext & { user: SignedInUser };
};
const mine = (rt: RuntimeContext & { user: SignedInUser }) =>
  and(
    eq(schema.shellNotification.workspaceId, rt.workspaceId),
    eq(schema.shellNotification.userId, rt.user.id),
  );

/** The signed-in person's notifications in this workspace: newest first, read state, mark read. */
export const inboxRouter = {
  list: base.handler(async ({ context: { rt } }) => {
    const me = signedIn(rt);
    const rows = await me.db
      .select()
      .from(schema.shellNotification)
      .where(mine(me))
      .orderBy(desc(schema.shellNotification.createdAt))
      .limit(50);
    return rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      params: r.params as Record<string, string>,
      target: r.target,
      read: r.readAt !== null,
      createdAt: r.createdAt.toISOString(),
    }));
  }),
  unread: base.handler(async ({ context: { rt } }) => {
    const me = signedIn(rt);
    const rows = await me.db
      .select({ id: schema.shellNotification.id })
      .from(schema.shellNotification)
      .where(and(mine(me), isNull(schema.shellNotification.readAt)));
    return { value: rows.length };
  }),
  markRead: base
    .input(z.strictObject({ id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/) }))
    .handler(async ({ context: { rt }, input }) => {
      const me = signedIn(rt);
      await me.write((tx) =>
        tx
          .update(schema.shellNotification)
          .set({ readAt: me.now() })
          .where(and(mine(me), eq(schema.shellNotification.id, input.id))),
      );
      return { ok: true as const };
    }),
  markAllRead: base.handler(async ({ context: { rt } }) => {
    const me = signedIn(rt);
    await me.write((tx) =>
      tx
        .update(schema.shellNotification)
        .set({ readAt: me.now() })
        .where(and(mine(me), isNull(schema.shellNotification.readAt))),
    );
    return { ok: true as const };
  }),
};
