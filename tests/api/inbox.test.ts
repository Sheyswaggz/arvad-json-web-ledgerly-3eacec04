// The inbox: each kind a module declares reaches the people it names and never the person who caused it; each
// person reads and marks only their own; email goes to the SMTP adapter in production and never leaves the demo;
// the morning digest mails each person who asked for it their own unread notifications of the last day.
import { call } from "@orpc/server";
import { createServer, type Server, type Socket } from "node:net";
import type { AddressInfo } from "node:net";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { SHELL_FACETS } from "../../src/generated/config";
import { JOB_HANDLERS } from "../../src/generated/jobs";
import { appRouter } from "../../src/generated/router";
import { NOTIFICATION_MESSAGES, NOTIFY_BY_API } from "../../src/generated/server-registry";
import * as schema from "../../src/server/db/schema";
import { notifyAfter } from "../../src/shell/facets/inbox/server/notify";
import { createAdapters, type OutboxMessage } from "../../src/shell/server/adapters";
import { liveAdapters } from "../../src/shell/server/adapters-live";
import { readEnv } from "../../src/shell/server/env";
import {
  createRuntimeContext,
  type ModeServices,
  type SignedInUser,
} from "../../src/shell/server/runtime";
import { createHarness, person } from "./harness";

type Callable = Parameters<typeof call>[0];
const DAY = 86_400_000;
const ORIGIN = "https://app.example";
const triggers = Object.entries(NOTIFY_BY_API).flatMap(([api, kinds]) =>
  kinds.map((kind) => ({ api, kind })),
);
const fill = (message: string, params: Record<string, string>) =>
  message.replace(/\{\{(\w+)\}\}/g, (_, k: string) => params[k] ?? "");

/** A local SMTP server that keeps each message it accepts, for the email adapter to deliver to. */
function smtpSink() {
  const received: string[] = [];
  const server: Server = createServer((socket: Socket) => {
    let data: string | null = null;
    let buffer = "";
    socket.write("220 sink\r\n");
    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      let at: number;
      while ((at = buffer.indexOf("\r\n")) >= 0) {
        const line = buffer.slice(0, at);
        buffer = buffer.slice(at + 2);
        if (data !== null) {
          if (line === ".") {
            received.push(data);
            data = null;
            socket.write("250 queued\r\n");
          } else data += `${line.startsWith("..") ? line.slice(1) : line}\n`;
        } else if (/^DATA/i.test(line)) {
          data = "";
          socket.write("354 go on\r\n");
        } else if (/^QUIT/i.test(line)) socket.end("221 bye\r\n");
        else socket.write("250 ok\r\n");
      }
    });
  });
  return { server, received };
}

describe.skipIf(!SHELL_FACETS.inbox)("the inbox", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const inbox = (
    appRouter.shell as unknown as {
      inbox: Record<"list" | "unread" | "markRead" | "markAllRead", Callable>;
    }
  ).inbox;
  const owner = person("u-owner");
  const admin = person("u-admin");
  const mate = person("u-mate");
  const people = [owner, admin, mate];
  const notifications = (userId: string) =>
    h.pg.query<{
      id: string;
      kind: string;
      workspace_id: string;
      target: string | null;
      read_at: Date | null;
    }>(
      "select id, kind, workspace_id, target, read_at from shell_notification where user_id = $1 order by created_at, id",
      [userId],
    );
  const addNotification = (
    id: string,
    userId: string,
    workspaceId: string,
    createdAt: Date,
    readAt: Date | null = null,
    kind = "k",
  ) =>
    h.pg.query(
      "insert into shell_notification (id, workspace_id, user_id, kind, params, target, read_at, created_at) values ($1, $2, $3, $4, $5, null, $6, $7)",
      [
        id,
        workspaceId,
        userId,
        kind,
        JSON.stringify({ name: "Ana", title: "Brief" }),
        readAt,
        createdAt,
      ],
    );
  const outbox = (kind: string) =>
    h.db.select().from(schema.shellOutbox).where(eq(schema.shellOutbox.kind, kind));
  /** Runs `notifyAfter` as an API's commit does: in a write, as the person who made the change. */
  async function trigger(
    services: ModeServices,
    actor: SignedInUser,
    api: string,
    row: Record<string, unknown>,
  ) {
    const { rt } = await h.as(actor, "ws-a", services);
    await rt.write((tx) => notifyAfter(rt, tx, api, row));
  }

  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(admin, "ws-a", "admin");
    await h.member(mate, "ws-a", "member");
    await h.member(person("u-other"), "ws-b", "owner");
  }, 60_000);
  beforeEach(async () => {
    await h.pg.query("delete from shell_notification");
    await h.db.delete(schema.shellOutbox);
    await h.db.delete(schema.shellPreference);
  });
  afterAll(() => h.close());

  /** Turns every channel of every kind on for everyone, so a test reads delivery rather than a kind's default. */
  async function everyoneOptedIn() {
    for (const { kind } of triggers)
      for (const channel of kind.channels)
        for (const p of people)
          await h.db
            .insert(schema.shellPreference)
            .values({
              workspaceId: "ws-a",
              userId: p.id,
              key: `notify.${kind.kind}.${channel}`,
              value: true,
              updatedAt: h.services.now(),
            })
            .onConflictDoNothing();
  }

  for (const { api, kind } of triggers) {
    const label =
      typeof kind.to === "object" ? `the person in ${kind.to.field}` : `the workspace's ${kind.to}`;
    it(`${api} notifies ${label} with ${kind.kind}, and never the person who made the change`, async () => {
      await everyoneOptedIn();
      const named = typeof kind.to === "object" ? kind.to.field : null;
      const row = {
        id: "rec-1",
        title: "Proof the copy",
        ...(named ? { [named]: mate.id } : {}),
      };
      await trigger(h.services, admin, api, row);
      const expected =
        kind.to === "members" ? [owner.id, mate.id] : kind.to === "admins" ? [owner.id] : [mate.id];
      for (const p of people) {
        const rows = (await notifications(p.id)).rows.filter((n) => n.kind === kind.kind);
        expect(rows.length, p.id).toBe(
          kind.channels.includes("inApp") && expected.includes(p.id) ? 1 : 0,
        );
        if (rows[0])
          expect(rows[0]).toMatchObject({
            workspace_id: "ws-a",
            target: "rec-1",
            read_at: null,
          });
      }
      if (named) {
        // A change that names its own author notifies nobody.
        await h.pg.query("delete from shell_notification");
        await trigger(h.services, mate, api, { ...row, [named]: mate.id });
        expect((await notifications(mate.id)).rows).toHaveLength(0);
      }
    });
  }

  it("each person lists, counts and marks only their own notifications in the workspace", async () => {
    const at = h.services.now();
    await addNotification("n-1", mate.id, "ws-a", at);
    await addNotification("n-2", mate.id, "ws-a", new Date(at.getTime() - 1000));
    await addNotification("n-3", owner.id, "ws-a", at);
    await addNotification("n-4", mate.id, "ws-b", at);
    const ctx = await h.as(mate, "ws-a");
    const listed = (await call(inbox.list, {}, { context: ctx })) as {
      id: string;
      read: boolean;
    }[];
    expect(listed.map((n) => n.id)).toEqual(["n-1", "n-2"]);
    expect(await call(inbox.unread, {}, { context: ctx })).toEqual({
      value: 2,
    });
    await call(inbox.markRead, { id: "n-1" }, { context: ctx });
    // Someone else's id changes nothing.
    await call(inbox.markRead, { id: "n-3" }, { context: ctx });
    expect(await call(inbox.unread, {}, { context: ctx })).toEqual({
      value: 1,
    });
    expect(
      (
        (await call(inbox.list, {}, { context: ctx })) as {
          id: string;
          read: boolean;
        }[]
      ).find((n) => n.id === "n-1")?.read,
    ).toBe(true);
    expect(await call(inbox.unread, {}, { context: await h.as(owner, "ws-a") })).toEqual({
      value: 1,
    });
    await call(inbox.markAllRead, {}, { context: ctx });
    expect(await call(inbox.unread, {}, { context: ctx })).toEqual({
      value: 0,
    });
    expect(await call(inbox.unread, {}, { context: await h.as(owner, "ws-a") })).toEqual({
      value: 1,
    });
    expect((await notifications(mate.id)).rows.find((n) => n.id === "n-4")?.read_at).toBeNull();
    await expect(call(inbox.list, {}, { context: await h.as(null) })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  const emailed = triggers.filter((t) => t.kind.channels.includes("email"));

  it.skipIf(!emailed.length)(
    "production sends a kind's email through the SMTP adapter, in its message's words with a link",
    async () => {
      const sink = smtpSink();
      await new Promise<void>((r) => sink.server.listen(0, "127.0.0.1", r));
      const env = readEnv({
        APP_MODES: "production",
        DATABASE_URL: "postgres://unused",
        BETTER_AUTH_SECRET: "inbox-email-secret-0123456789abcdef",
        APP_ORIGIN: ORIGIN,
        SMTP_URL: `smtp://127.0.0.1:${(sink.server.address() as AddressInfo).port}`,
        MAIL_FROM: "app@example.com",
      });
      const services: ModeServices = {
        ...h.services,
        adapters: createAdapters("production", h.db, liveAdapters(env), h.services.newId),
      };
      try {
        await everyoneOptedIn();
        for (const { api, kind } of emailed) {
          const named = typeof kind.to === "object" ? kind.to.field : null;
          // Two modules' kinds can share a message ("{{name}} assigned you {{title}}"), so each kind reads only its own mail.
          sink.received.length = 0;
          await trigger(services, admin, api, {
            id: "rec-1",
            title: "Proof the copy",
            ...(named ? { [named]: mate.id } : {}),
          });
          const subject = fill(kind.message, {
            name: admin.name.split(" ")[0]!,
            title: "Proof the copy",
          });
          await vi.waitFor(async () => {
            const sent = await outbox(`notification.${kind.kind}`);
            expect(sent.length).toBeGreaterThan(0);
            expect(sent.every((m) => m.sentAt)).toBe(true);
          });
          const mail = sink.received.find((m) => m.includes(`Subject: ${subject}`));
          expect(mail, subject).toBeDefined();
          expect(mail).not.toContain(admin.email);
          if (named) expect(mail).toMatch(new RegExp(`^To: .*${mate.email}`, "m"));
          if (kind.detail)
            expect(mail!.replace(/=\n/g, "").replace(/=3D/g, "=")).toContain(
              `${ORIGIN}${kind.detail.replace(/\$\w+/, "rec-1")}`,
            );
        }
      } finally {
        services.adapters.stop();
        await new Promise((r) => sink.server.close(r));
      }
    },
  );

  it.skipIf(!emailed.length)(
    "the demo keeps a kind's email in the outbox and never delivers it",
    async () => {
      const delivered: OutboxMessage[] = [];
      const services: ModeServices = {
        ...h.services,
        mode: "demo",
        adapters: createAdapters(
          "demo",
          h.db,
          {
            email: { live: true, deliver: async (m) => void delivered.push(m) },
          },
          h.services.newId,
        ),
      };
      await everyoneOptedIn();
      const { api, kind } = emailed[0]!;
      const named = typeof kind.to === "object" ? kind.to.field : null;
      await trigger(services, admin, api, {
        id: "rec-1",
        title: "Proof the copy",
        ...(named ? { [named]: mate.id } : {}),
      });
      const held = await vi.waitFor(async () => {
        const found = await outbox(`notification.${kind.kind}`);
        expect(found.length).toBeGreaterThan(0);
        return found;
      });
      expect(held.every((m) => m.sentAt === null)).toBe(true);
      expect(delivered).toEqual([]);
    },
  );

  it("the digest mails only the people who turned it on, each their own unread notifications of the last day", async () => {
    const digest = JOB_HANDLERS.find((j) => j.id === "shell.inbox.digest")!;
    const kind = Object.keys(NOTIFICATION_MESSAGES)[0] ?? "k";
    const now = h.services.now().getTime();
    const on = (userId: string, value: boolean) =>
      h.db.insert(schema.shellPreference).values({
        workspaceId: "ws-a",
        userId,
        key: "notify.digest.email",
        value,
        updatedAt: new Date(now),
      });
    await on(mate.id, true);
    await on(owner.id, false);
    await addNotification("d-recent-1", mate.id, "ws-a", new Date(now - 60_000), null, kind);
    await addNotification("d-recent-2", mate.id, "ws-a", new Date(now - 2 * 3_600_000), null, kind);
    await addNotification(
      "d-read",
      mate.id,
      "ws-a",
      new Date(now - 60_000),
      new Date(now - 30_000),
      kind,
    );
    await addNotification("d-old", mate.id, "ws-a", new Date(now - DAY - 60_000), null, kind);
    await addNotification("d-elsewhere", mate.id, "ws-b", new Date(now - 60_000), null, kind);
    await addNotification("d-owner", owner.id, "ws-a", new Date(now - 60_000), null, kind);
    await addNotification("d-admin", admin.id, "ws-a", new Date(now - 60_000), null, kind);
    const rt = createRuntimeContext(
      h.services,
      { workspaceId: "ws-a", demoSessionId: null },
      null,
      null,
    );
    expect(await digest.run(rt)).toEqual({ sent: 1 });
    const [mail] = await vi.waitFor(async () => {
      const found = await outbox("notification.digest");
      expect(found).toHaveLength(1);
      return found;
    });
    expect(mail!.recipient).toBe(mate.email);
    const text = String((mail!.payload as { text: string }).text);
    expect(text.split("\n").filter((l) => l.startsWith("- "))).toHaveLength(2);
    expect(text).toContain("2 unread notifications");
    expect((mail!.payload as { path: string }).path).toBe("/inbox");
  });
});
