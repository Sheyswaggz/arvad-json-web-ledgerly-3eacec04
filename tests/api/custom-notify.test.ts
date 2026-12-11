// src/custom/ notification kinds raised with `notify`: each reaches the inbox rows, the email outbox and the morning
// digest as a module kind does, only for members of the workspace, per each person's switch.
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { copy } from "../../src/custom/copy";
import { notificationKinds } from "../../src/custom/notifications";
import * as schema from "../../src/server/db/schema";
import type { NotificationKindExtension } from "../../src/shell/api/extensions";
import { notify } from "../../src/shell/server/custom-notify";
import { inboxDigest } from "../../src/shell/facets/inbox/server/digest";
import { webhookAccess } from "../../src/shell/server/hooks";
import { createRuntimeContext } from "../../src/shell/server/runtime";
import { createHarness, person } from "./harness";

const kinds: readonly NotificationKindExtension[] = notificationKinds;
const entries: Readonly<Record<string, { text: string; params: readonly string[] }>> = copy;

describe.skipIf(!kinds.length)("src/custom/ notification kinds through notify", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const system = (workspaceId: string) =>
    createRuntimeContext(
      h.services,
      { workspaceId, demoSessionId: null },
      null,
      webhookAccess(workspaceId),
      "test",
    );
  beforeAll(async () => {
    h = await createHarness();
    await h.member(person("u-owner"), "ws-a", "owner");
    await h.member(person("u-admin"), "ws-a", "admin");
    await h.member(person("u-member"), "ws-a", "member");
    await h.member(person("u-other"), "ws-b", "owner");
  });
  afterAll(() => h.close());

  for (const kind of kinds) {
    const message = entries[kind.message]!;
    const params = Object.fromEntries(message.params.map((p) => [p, `${p}-value`]));
    const text = message.text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, p: string) => `${p}-value`);
    const rows = (userId: string) =>
      h.db
        .select()
        .from(schema.shellNotification)
        .where(
          and(
            eq(schema.shellNotification.userId, userId),
            eq(schema.shellNotification.kind, kind.id),
          ),
        );

    it(`${kind.id} reaches the workspace's admins in the inbox and by email, and no one else`, async () => {
      const rt = system("ws-a");
      await rt.write((tx) =>
        notify(rt, tx, kind.id as never, {
          to: "admins",
          params: params as never,
          target: "t-1",
        }),
      );
      const inApp = kind.channels.includes("inApp");
      expect(await rows("u-owner")).toHaveLength(inApp ? 1 : 0);
      expect(await rows("u-admin")).toHaveLength(inApp ? 1 : 0);
      expect(await rows("u-member")).toHaveLength(0);
      if (inApp)
        expect((await rows("u-owner"))[0]).toMatchObject({
          workspaceId: "ws-a",
          params,
          target: "t-1",
        });
      // Adapter sends reach the outbox after the write commits.
      const mails = await vi.waitFor(async () => {
        const found = await h.db
          .select()
          .from(schema.shellOutbox)
          .where(eq(schema.shellOutbox.kind, `notification.${kind.id}`));
        expect(found.map((m) => m.recipient).sort()).toEqual(
          kind.channels.includes("email") ? ["u-admin@example.com", "u-owner@example.com"] : [],
        );
        return found;
      });
      for (const m of mails) expect((m.payload as { text: string }).text).toBe(text);
    });

    it(`${kind.id} goes to named people only when they belong to the workspace`, async () => {
      const rt = system("ws-a");
      const count = async (userId: string) => (await rows(userId)).length;
      const before = {
        owner: await count("u-owner"),
        admin: await count("u-admin"),
        member: await count("u-member"),
      };
      await rt.write((tx) =>
        notify(rt, tx, kind.id as never, { to: ["u-admin", "u-other"], params: params as never }),
      );
      const one = kind.channels.includes("inApp") && kind.defaultOn ? 1 : 0;
      expect(await count("u-admin")).toBe(before.admin + one);
      expect(await count("u-owner")).toBe(before.owner);
      expect(await count("u-member")).toBe(before.member);
      expect(await count("u-other")).toBe(0);
    });

    it(`${kind.id} follows each person's switch`, async () => {
      const rt = system("ws-a");
      const before = (await rows("u-member")).length;
      await h.db.insert(schema.shellPreference).values({
        workspaceId: "ws-a",
        userId: "u-member",
        key: `notify.${kind.id}.inApp`,
        value: !kind.defaultOn,
        updatedAt: rt.now(),
      });
      await rt.write((tx) =>
        notify(rt, tx, kind.id as never, { to: ["u-member"], params: params as never }),
      );
      expect((await rows("u-member")).length).toBe(
        before + (kind.channels.includes("inApp") && !kind.defaultOn ? 1 : 0),
      );
    });

    if (kind.channels.includes("inApp"))
      it(`${kind.id} is in the morning digest in the kind's words`, async () => {
        const rt = system("ws-a");
        await h.db.insert(schema.shellPreference).values({
          workspaceId: "ws-a",
          userId: "u-owner",
          key: "notify.digest.email",
          value: true,
          updatedAt: rt.now(),
        });
        expect(await inboxDigest(rt)).toEqual({ sent: 1 });
        const [digest] = await vi.waitFor(async () => {
          const found = await h.db
            .select()
            .from(schema.shellOutbox)
            .where(eq(schema.shellOutbox.kind, "notification.digest"));
          expect(found).toHaveLength(1);
          return found;
        });
        expect((digest!.payload as { text: string }).text).toContain(`- ${text}`);
        await h.db
          .delete(schema.shellPreference)
          .where(eq(schema.shellPreference.key, "notify.digest.email"));
        await h.db
          .delete(schema.shellOutbox)
          .where(eq(schema.shellOutbox.kind, "notification.digest"));
      });
  }
});
