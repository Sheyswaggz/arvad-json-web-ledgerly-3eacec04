import { and, eq, inArray } from "drizzle-orm";
import { NOTIFY_BY_API } from "../../../../generated/server-registry";
import * as schema from "../../../../server/db/schema";
import type { RuntimeContext, Tx } from "../../../server/runtime";

/** The workspace's people a notification goes to, never the person who caused it. */
async function recipients(
  rt: RuntimeContext,
  tx: Tx,
  to: { field: string } | "admins" | "members",
  row: Record<string, unknown>,
) {
  if (typeof to === "object") {
    const id = row[to.field];
    return typeof id === "string" ? [id] : [];
  }
  const members = await tx
    .select({ id: schema.shellMember.userId, role: schema.shellMember.role })
    .from(schema.shellMember)
    .where(eq(schema.shellMember.workspaceId, rt.workspaceId));
  return members
    .filter((m) => to === "members" || m.role === "owner" || m.role === "admin")
    .map((m) => m.id);
}

/** Each person's choice per kind and channel, from settings; the kind's default otherwise. */
async function enabled(
  rt: RuntimeContext,
  tx: Tx,
  users: string[],
  key: string,
  fallback: boolean,
) {
  if (!users.length) return [];
  const prefs = await tx
    .select({ userId: schema.shellPreference.userId, value: schema.shellPreference.value })
    .from(schema.shellPreference)
    .where(
      and(
        eq(schema.shellPreference.workspaceId, rt.workspaceId),
        eq(schema.shellPreference.key, key),
        inArray(schema.shellPreference.userId, users),
      ),
    );
  const chosen = new Map(prefs.map((p) => [p.userId, p.value === true]));
  return users.filter((u) => chosen.get(u) ?? fallback);
}

/** A kind as delivery reads it: its message already in the app's words. */
export interface DeliveredKind {
  id: string;
  channels: readonly ("inApp" | "email")[];
  defaultOn: boolean;
  message: string;
  /** The page a notification opens, its one param filled by the target. */
  detail: string | null;
}

/** Writes each person's in-app row and queues their email, per their choice for the kind and channel. */
async function deliver(
  rt: RuntimeContext,
  tx: Tx,
  kind: DeliveredKind,
  users: string[],
  params: Record<string, string>,
  target: string | null,
) {
  if (kind.channels.includes("inApp"))
    for (const userId of await enabled(rt, tx, users, `notify.${kind.id}.inApp`, kind.defaultOn))
      await tx.insert(schema.shellNotification).values({
        id: rt.newId("notification"),
        workspaceId: rt.workspaceId,
        userId,
        kind: kind.id,
        params,
        target,
        readAt: null,
        createdAt: rt.now(),
      });
  if (kind.channels.includes("email")) {
    const to = await enabled(rt, tx, users, `notify.${kind.id}.email`, kind.defaultOn);
    if (to.length) {
      const people = await tx
        .select({ email: schema.user.email })
        .from(schema.user)
        .where(inArray(schema.user.id, to));
      const text = kind.message.replace(/\{\{(\w+)\}\}/g, (_, k: string) => params[k] ?? "");
      // The record's page: its route with the one param it takes filled by the target's id.
      const path =
        kind.detail && (target || !kind.detail.includes("$"))
          ? kind.detail.replace(/\$\w+/, encodeURIComponent(target ?? ""))
          : null;
      for (const p of people)
        rt.send({
          adapter: "email",
          kind: `notification.${kind.id}`,
          recipient: p.email,
          payload: { subject: text, text, ...(path ? { path } : {}), ...params },
          redact: false,
        });
    }
  }
}

/** Records the notifications an API's success triggers, inside its transaction; email goes through the outbox after commit. */
export async function notifyAfter(
  rt: RuntimeContext,
  tx: Tx,
  apiId: string,
  row: Record<string, unknown>,
) {
  for (const n of NOTIFY_BY_API[apiId] ?? []) {
    const users = (await recipients(rt, tx, n.to, row)).filter((u) => u !== rt.user?.id);
    // The first name, as the seeded history writes it: "Rosa assigned you …".
    const params = {
      name: (rt.user?.name ?? "").split(" ")[0] ?? "",
      title: typeof row.title === "string" ? row.title : "",
    };
    const target = typeof row.id === "string" ? row.id : null;
    // A module kind's page needs its record: without one the email carries no link.
    await deliver(
      rt,
      tx,
      {
        id: n.kind,
        channels: n.channels,
        defaultOn: n.defaultOn,
        message: n.message,
        detail: target ? n.detail : null,
      },
      users,
      params,
      target,
    );
  }
}

/**
 * Records a src/custom/ kind inside the caller's transaction: to the named people who are members of the workspace,
 * or to its admins or every member, never the person who caused it.
 */
export async function notifyKind(
  rt: RuntimeContext,
  tx: Tx,
  kind: DeliveredKind,
  to: readonly string[] | "admins" | "members",
  params: Record<string, string>,
  target: string | null,
) {
  const members = await tx
    .select({ id: schema.shellMember.userId, role: schema.shellMember.role })
    .from(schema.shellMember)
    .where(eq(schema.shellMember.workspaceId, rt.workspaceId));
  const users = members
    .filter((m) =>
      typeof to === "string"
        ? to === "members" || m.role === "owner" || m.role === "admin"
        : to.includes(m.id),
    )
    .map((m) => m.id)
    .filter((u) => u !== rt.user?.id);
  await deliver(rt, tx, kind, users, params, target);
}
