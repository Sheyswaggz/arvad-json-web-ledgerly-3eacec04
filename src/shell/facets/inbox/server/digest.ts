import { and, desc, eq, gt, inArray, isNull } from "drizzle-orm";
import { APP } from "../../../../generated/config";
import { NOTIFICATION_MESSAGES } from "../../../../generated/server-registry";
import * as schema from "../../../../server/db/schema";
import { t } from "../../../server/copy";
import type { RuntimeContext } from "../../../server/runtime";

const DAY = 86_400_000;
const SHOWN = 5;

/** The morning summary in one workspace: to each person who asked for it, their unread notifications of the last day. */
export async function inboxDigest(rt: RuntimeContext): Promise<{ sent: number }> {
  // Each person's own choice; a row whose value is false means they turned it off again.
  const choices = await rt.db
    .select({
      userId: schema.shellPreference.userId,
      value: schema.shellPreference.value,
    })
    .from(schema.shellPreference)
    .where(
      and(
        eq(schema.shellPreference.workspaceId, rt.workspaceId),
        eq(schema.shellPreference.key, "notify.digest.email"),
      ),
    );
  const on = choices.filter((c) => c.value === true && c.userId).map((c) => c.userId);
  if (!on.length) return { sent: 0 };
  const since = new Date(rt.now().getTime() - DAY);
  const people = await rt.db
    .select({ id: schema.user.id, email: schema.user.email })
    .from(schema.user)
    .where(inArray(schema.user.id, on));
  let sent = 0;
  await rt.write(async (tx) => {
    for (const p of people) {
      const unread = await tx
        .select({
          kind: schema.shellNotification.kind,
          params: schema.shellNotification.params,
        })
        .from(schema.shellNotification)
        .where(
          and(
            eq(schema.shellNotification.workspaceId, rt.workspaceId),
            eq(schema.shellNotification.userId, p.id),
            isNull(schema.shellNotification.readAt),
            gt(schema.shellNotification.createdAt, since),
          ),
        )
        .orderBy(desc(schema.shellNotification.createdAt));
      if (!unread.length) continue;
      const lines = unread.slice(0, SHOWN).map((n) => {
        const params = (n.params ?? {}) as Record<string, string>;
        return `- ${(NOTIFICATION_MESSAGES[n.kind] ?? n.kind).replace(/\{\{(\w+)\}\}/g, (_, k: string) => params[k] ?? "")}`;
      });
      const more =
        unread.length > SHOWN
          ? [t("shell.inbox.digest.more", { count: unread.length - SHOWN })]
          : [];
      rt.send({
        adapter: "email",
        kind: "notification.digest",
        recipient: p.email,
        payload: {
          subject: t("shell.inbox.digest.subject", {
            count: unread.length,
            app: APP.name,
          }),
          text: [t("shell.inbox.digest.intro", { count: unread.length }), ...lines, ...more].join(
            "\n",
          ),
          path: "/inbox",
        },
        redact: false,
      });
      sent++;
    }
  });
  return { sent };
}
