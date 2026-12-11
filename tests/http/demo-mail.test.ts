// The demo mail: each session reads only its own outbox, newest first, with what it has opened; an email renders as
// its text part and an escaped HTML part whose one link stays on the app's origin; the demo outbox keeps an
// authentication message's link while production's keeps no token; and production has no mail route at all.
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "../../src/server/db/schema";
import { createAdapters } from "../../src/shell/server/adapters";
import { createAuth } from "../../src/shell/server/auth";
import {
  demoMailRoutes,
  mailKindOf,
  MAIL_LIST_LIMIT,
  type DemoMailList,
  type DemoMailMessage,
} from "../../src/shell/server/demo/mail";
import { renderEmail } from "../../src/shell/server/demo/mail-render";
import { buildSeedSchema, copySeed, schemaOf } from "../../src/shell/server/demo/sessions";
import { memoryStore } from "../../src/shell/server/files";
import { createModeApp } from "../../src/shell/server/http";
import type { Db } from "../../src/shell/server/runtime";
import { createHarness } from "../api/harness";

const ORIGIN = "https://app.example";
const A = "aaaaaaaaaaaaaaaa";
const B = "bbbbbbbbbbbbbbbb";
const HOSTILE =
  '<script>top.pwned=1</script><img src="https://evil.example/x.png" onerror="top.pwned=1"> & "quotes"';

const migrations = readdirSync(fileURLToPath(new URL("../../migrations/", import.meta.url)))
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) =>
    readFileSync(fileURLToPath(new URL(`../../migrations/${f}`, import.meta.url)), "utf8"),
  );

describe("an email as its recipient reads it", () => {
  it("has the text part the email adapter sends: the message, a blank line, the link on the app's origin", () => {
    const mail = renderEmail(
      {
        kind: "notification.assigned",
        payload: {
          subject: "Rosa assigned you",
          text: "Rosa assigned you",
          path: "/items/i-1",
        },
      },
      ORIGIN,
    );
    expect(mail.subject).toBe("Rosa assigned you");
    expect(mail.text).toBe(`Rosa assigned you\n\n${ORIGIN}/items/i-1`);
    expect(mail.link).toBe(`${ORIGIN}/items/i-1`);
    expect(mail.html).toContain(`<a href="${ORIGIN}/items/i-1">${ORIGIN}/items/i-1</a>`);
  });

  it("writes a digest's lines as a list and its other lines as paragraphs", () => {
    const { html } = renderEmail(
      {
        kind: "notification.digest",
        payload: {
          subject: "Probe: 2 unread",
          text: "You have 2:\n- one\n- two\nand 1 more",
        },
      },
      ORIGIN,
    );
    expect(html).toContain("<p>You have 2:</p><ul><li>one</li><li>two</li></ul><p>and 1 more</p>");
  });

  it("escapes every value, so a hostile subject or body is text, never markup", () => {
    const { html } = renderEmail(
      { kind: "x", payload: { subject: HOSTILE, text: HOSTILE } },
      ORIGIN,
    );
    expect(html).not.toMatch(/<script|<img|onerror="/i);
    expect(html).toContain("&lt;script&gt;top.pwned=1&lt;/script&gt;");
    expect(html).toContain("&amp; &quot;quotes&quot;");
  });

  it("links only to an app path: another host, a scheme or a backslash gives no link", () => {
    for (const path of [
      "//evil.example/x",
      "https://evil.example",
      "javascript:alert(1)",
      "/\\evil.example",
      7,
    ])
      expect(
        renderEmail({ kind: "x", payload: { text: "t", path } }, ORIGIN).link,
        String(path),
      ).toBeNull();
  });

  it("names each message by its adapter and kind", () => {
    expect(mailKindOf("email", "notification.digest")).toBe("digest");
    expect(mailKindOf("email", "notification.probe.assigned")).toBe("notification");
    expect(mailKindOf("email", "invite")).toBe("invitation");
    expect(mailKindOf("email", "auth.magic-link")).toBe("sign-in-link");
    expect(mailKindOf("email", "auth.reset-password")).toBe("password-reset");
    expect(mailKindOf("email", "auth.verify-email")).toBe("email-confirmation");
    expect(mailKindOf("email", "custom.weekly")).toBe("message");
    expect(mailKindOf("sms", "notification.x")).toBe("text-message");
    expect(mailKindOf("webhook", "item.created")).toBe("webhook");
  });
});

describe("the demo mail of one session", () => {
  let pg: PGlite;
  let db: Db;
  const opened = new Map<string, Set<string>>([
    [A, new Set()],
    [B, new Set()],
  ]);
  const app = () => demoMailRoutes({ db, origin: ORIGIN, opened: (sid) => opened.get(sid)! });
  /** A request from a session's visitor, run as the demo worker runs it: on that session's schema. */
  const asSession = async (sid: string | null, path: string, init?: RequestInit) => {
    await pg.exec(`set search_path to "${sid ? schemaOf(sid) : "public"}"`);
    return app().request(path, init, sid ? { demoSessionId: sid } : {});
  };
  const row = (
    id: string,
    minute: number,
    over: Partial<typeof schema.shellOutbox.$inferInsert> = {},
  ) => ({
    id,
    workspaceId: "w1",
    adapter: "email",
    kind: "notification.assigned",
    recipient: "ada@probe.example",
    payload: { subject: `Message ${id}`, text: `Body ${id}`, path: "/inbox" },
    redacted: false,
    createdAt: new Date(Date.UTC(2026, 9, 15, 9, minute)),
    sentAt: null,
    ...over,
  });

  beforeAll(async () => {
    pg = await PGlite.create();
    await buildSeedSchema(pg, migrations, async () => undefined);
    await copySeed(pg, schemaOf(A), migrations);
    await copySeed(pg, schemaOf(B), migrations);
    db = drizzle(pg, { schema });
    await pg.exec(`set search_path to "${schemaOf(A)}"`);
    const at = new Date(Date.UTC(2026, 9, 1));
    await db.insert(schema.user).values({
      id: "p1",
      name: "Ada Okafor",
      email: "ada@probe.example",
      emailVerified: true,
      image: null,
      createdAt: at,
      updatedAt: at,
    });
    await db.insert(schema.shellOutbox).values([
      row("o-1", 1),
      row("o-3", 3, {
        adapter: "sms",
        kind: "notification.assigned",
        recipient: "+15550100",
        payload: { text: "Short text\nsecond line" },
      }),
      row("o-2", 2, {
        adapter: "webhook",
        kind: "item.created",
        recipient: "https://hooks.example/in",
        payload: {
          message: { id: "i-1" },
          delivery: { state: "pending", attempts: [] },
        },
      }),
      // A payments row is no message to anyone; the mail leaves it out.
      row("o-4", 4, { adapter: "payments", kind: "checkout" }),
    ]);
  });
  afterAll(() => pg.close());

  it("lists the session's messages newest first, with the demo person each went to, never caching them", async () => {
    const res = await asSession(A, "/api/demo/mail");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = (await res.json()) as DemoMailList;
    expect(body.unread).toBe(3);
    expect(body.messages.map((m) => [m.id, m.channel, m.kind, m.recipientName])).toEqual([
      ["o-3", "sms", "text-message", null],
      ["o-2", "webhook", "webhook", null],
      ["o-1", "email", "notification", "Ada Okafor"],
    ]);
    expect(body.messages[0]!.subject).toBe("Short text");
    expect(body.messages[2]!.at).toBe("2026-10-15T09:01:00.000Z");
    expect(body.messages[0]).not.toHaveProperty("text");
  });

  it("shows another session nothing of it: an empty list, and its messages are not found", async () => {
    const list = (await (await asSession(B, "/api/demo/mail")).json()) as DemoMailList;
    expect(list).toEqual({ messages: [], unread: 0 });
    expect((await asSession(B, "/api/demo/mail/o-1")).status).toBe(404);
    expect((await asSession(B, "/api/demo/mail/o-1/read", { method: "POST" })).status).toBe(404);
    expect(opened.get(B)!.size).toBe(0);
  });

  it("opens a message as sent: an email's text and HTML parts, a webhook's JSON body", async () => {
    const mail = (await (await asSession(A, "/api/demo/mail/o-1")).json()) as DemoMailMessage;
    expect(mail.text).toBe(`Body o-1\n\n${ORIGIN}/inbox`);
    expect(mail.link).toBe(`${ORIGIN}/inbox`);
    expect(mail.html).toContain("<p>Body o-1</p>");
    const hook = (await (await asSession(A, "/api/demo/mail/o-2")).json()) as DemoMailMessage;
    expect(JSON.parse(hook.text)).toEqual({ id: "i-1" });
    expect(hook.html).toBeNull();
    expect((await asSession(A, "/api/demo/mail/o-4")).status).toBe(404);
  });

  it("counts a message read once its visitor opens it, in that session only", async () => {
    const res = await asSession(A, "/api/demo/mail/o-1/read", {
      method: "POST",
    });
    expect(await res.json()).toEqual({ unread: 2 });
    const list = (await (await asSession(A, "/api/demo/mail")).json()) as DemoMailList;
    expect(list.messages.find((m) => m.id === "o-1")!.read).toBe(true);
    expect(opened.get(B)!.size).toBe(0);
  });

  it("refuses a request without a demo session", async () => {
    expect((await asSession(null, "/api/demo/mail")).status).toBe(409);
  });

  it("lists at most the newest hundred, while the count covers them all", async () => {
    await pg.exec(`set search_path to "${schemaOf(B)}"`);
    await db
      .insert(schema.shellOutbox)
      .values(
        Array.from({ length: MAIL_LIST_LIMIT + 5 }, (_, i) =>
          row(`b-${String(i).padStart(3, "0")}`, i % 60),
        ),
      );
    const list = (await (await asSession(B, "/api/demo/mail")).json()) as DemoMailList;
    expect(list.messages).toHaveLength(MAIL_LIST_LIMIT);
    expect(list.unread).toBe(MAIL_LIST_LIMIT + 5);
  });
});

describe("authentication messages in the outbox", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  beforeAll(async () => {
    h = await createHarness();
  });
  afterAll(() => h.close());
  const message = {
    adapter: "email" as const,
    kind: "auth.magic-link",
    recipient: "ada@probe.example",
    payload: {
      subject: "Your sign-in link",
      text: "Open this link",
      path: "/api/auth/magic-link/verify?token=t0k3n",
    },
    redact: true,
  };
  const sentIn = async (mode: "demo" | "production") => {
    await h.db.delete(schema.shellOutbox);
    await createAdapters(mode, h.db, {}, () => "outbox-1").send(message, {
      workspaceId: null,
      now: new Date(),
    });
    const [row] = await h.db.select().from(schema.shellOutbox);
    return row!;
  };

  it("keeps the link in the demo, whose outbox only its session's visitor reads", async () => {
    const row = await sentIn("demo");
    expect(row.payload).toEqual(message.payload);
    expect(row.redacted).toBe(false);
  });

  it("keeps no token in production", async () => {
    const row = await sentIn("production");
    expect(row.payload).toEqual({ redacted: true });
    expect(row.redacted).toBe(true);
  });
});

describe("production", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  beforeAll(async () => {
    h = await createHarness();
  });
  afterAll(() => h.close());

  it("has no demo mail: every mail route answers 404", async () => {
    const auth = createAuth({
      db: h.db,
      mode: "production",
      secret: "test-secret-0123456789abcdef-0123456789",
      origin: ORIGIN,
      rateLimitMultiplier: 1,
      mayCreateUser: async () => false,
      sendAuthEmail: async () => undefined,
    });
    const app = createModeApp(h.services, auth, memoryStore(1024));
    expect((await app.request("/api/demo/mail")).status).toBe(404);
    expect((await app.request("/api/demo/mail/outbox-1")).status).toBe(404);
    expect((await app.request("/api/demo/mail/outbox-1/read", { method: "POST" })).status).toBe(
      404,
    );
  });
});
