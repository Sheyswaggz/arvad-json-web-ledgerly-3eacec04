import { and, desc, eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import * as schema from "../../../server/db/schema";
import type { ModeBindings } from "../http";
import type { Db } from "../runtime";
import { renderEmail } from "./mail-render";

/** The adapters whose messages go to someone, and so show in the demo mail. */
export type MailChannel = "email" | "sms" | "webhook";
export const MAIL_CHANNELS: readonly MailChannel[] = ["email", "sms", "webhook"];

/** What a message is, as the demo mail names it. */
export type MailKind =
  | "notification"
  | "digest"
  | "invitation"
  | "sign-in-link"
  | "password-reset"
  | "email-confirmation"
  | "text-message"
  | "webhook"
  | "message";

/** The newest messages the list holds; the unread count covers every message of the session. */
export const MAIL_LIST_LIMIT = 100;

/** One message in the demo mail's list. */
export interface DemoMailSummary {
  id: string;
  channel: MailChannel;
  kind: MailKind;
  /** The address, phone number or endpoint it went to. */
  recipient: string | null;
  /** The demo person the address belongs to, when it is one. */
  recipientName: string | null;
  subject: string;
  /** When it was sent, on the session's clock (ISO 8601). */
  at: string;
  /** Whether the visitor has opened it. */
  read: boolean;
}

/** The demo mail's list: the newest messages first, and how many of all of them are unread. */
export interface DemoMailList {
  messages: DemoMailSummary[];
  unread: number;
}

/** One message as its recipient would read it. */
export interface DemoMailMessage extends DemoMailSummary {
  /** The text part, or the text message, or the webhook's JSON body. */
  text: string;
  /** An email's HTML part; null for a text message or a webhook. */
  html: string | null;
  /** The link the message carries, absolute on the app's origin. */
  link: string | null;
}

/** The demo mail's name for an outbox message, from its adapter and its kind. */
export function mailKindOf(channel: MailChannel, kind: string): MailKind {
  if (channel === "sms") return "text-message";
  if (channel === "webhook") return "webhook";
  if (kind === "notification.digest") return "digest";
  if (kind.startsWith("notification.")) return "notification";
  if (kind === "invite") return "invitation";
  if (kind === "auth.magic-link") return "sign-in-link";
  if (kind === "auth.reset-password") return "password-reset";
  if (kind === "auth.verify-email") return "email-confirmation";
  return "message";
}

const rowColumns = {
  id: schema.shellOutbox.id,
  adapter: schema.shellOutbox.adapter,
  kind: schema.shellOutbox.kind,
  recipient: schema.shellOutbox.recipient,
  payload: schema.shellOutbox.payload,
  createdAt: schema.shellOutbox.createdAt,
  recipientName: schema.user.name,
};
type MailRow = {
  id: string;
  adapter: string;
  kind: string;
  recipient: string | null;
  payload: unknown;
  createdAt: Date;
  recipientName: string | null;
};

const isChannel = (adapter: string): adapter is MailChannel =>
  (MAIL_CHANNELS as readonly string[]).includes(adapter);

/** A message's payload; a webhook keeps a delivery record around its own when it retries. */
function payloadOf(row: MailRow): Record<string, unknown> {
  const p = (row.payload ?? {}) as Record<string, unknown>;
  return typeof p.message === "object" && p.message !== null && "delivery" in p
    ? (p.message as Record<string, unknown>)
    : p;
}

function read(row: MailRow, origin: string, opened: ReadonlySet<string>): DemoMailMessage {
  const channel = row.adapter as MailChannel;
  const payload = payloadOf(row);
  const base = {
    id: row.id,
    channel,
    kind: mailKindOf(channel, row.kind),
    recipient: row.recipient,
    recipientName: row.recipientName,
    at: row.createdAt.toISOString(),
    read: opened.has(row.id),
  };
  if (channel === "email") {
    const mail = renderEmail({ kind: row.kind, payload }, origin);
    return {
      ...base,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      link: mail.link,
    };
  }
  if (channel === "sms") {
    const text = typeof payload.text === "string" ? payload.text : "";
    return {
      ...base,
      subject: text.split("\n")[0] ?? "",
      text,
      html: null,
      link: null,
    };
  }
  return {
    ...base,
    subject: row.kind,
    text: JSON.stringify(payload, null, 2),
    html: null,
    link: null,
  };
}

const summary = ({ text: _t, html: _h, link: _l, ...rest }: DemoMailMessage): DemoMailSummary =>
  rest;

/**
 * The outbox rows of the schema the search_path names: inside the demo's request queue, the visitor's own session.
 * The newest first; `id` given, that one message.
 */
async function outboxRows(db: Db, id?: string): Promise<MailRow[]> {
  return db
    .select(rowColumns)
    .from(schema.shellOutbox)
    .leftJoin(schema.user, eq(schema.user.email, schema.shellOutbox.recipient))
    .where(
      and(
        inArray(schema.shellOutbox.adapter, [...MAIL_CHANNELS]),
        id === undefined ? undefined : eq(schema.shellOutbox.id, id),
      ),
    )
    .orderBy(desc(schema.shellOutbox.createdAt), desc(schema.shellOutbox.id))
    .limit(id === undefined ? MAIL_LIST_LIMIT : 1);
}

async function unreadCount(db: Db, opened: ReadonlySet<string>): Promise<number> {
  const ids = await db
    .select({ id: schema.shellOutbox.id })
    .from(schema.shellOutbox)
    .where(inArray(schema.shellOutbox.adapter, [...MAIL_CHANNELS]));
  return ids.filter((r) => !opened.has(r.id)).length;
}

/**
 * The demo mail: every message an adapter would have sent from the visitor's session, readable as its recipient
 * would read it. Mounted only in the demo worker, whose requests run on their session's schema, so a session reads
 * only its own outbox; production has no such route. `opened` holds the ids the session's visitor has opened.
 */
export function demoMailRoutes(options: {
  db: Db;
  origin: string;
  opened: (sessionId: string) => Set<string>;
}) {
  const { db, origin } = options;
  const app = new Hono<{ Bindings: ModeBindings }>();
  // A message is one visitor's: no cache keeps it.
  app.use("/api/demo/mail/*", async (c, next) => {
    await next();
    c.header("cache-control", "no-store");
  });
  app.get("/api/demo/mail", async (c) => {
    const sid = c.env.demoSessionId;
    if (!sid) return c.json({ error: "no-demo-session" }, 409);
    const opened = options.opened(sid);
    const rows = (await outboxRows(db)).filter((r) => isChannel(r.adapter));
    const body: DemoMailList = {
      messages: rows.map((r) => summary(read(r, origin, opened))),
      unread: await unreadCount(db, opened),
    };
    return c.json(body);
  });
  app.get("/api/demo/mail/:id", async (c) => {
    const sid = c.env.demoSessionId;
    if (!sid) return c.json({ error: "no-demo-session" }, 409);
    const [row] = await outboxRows(db, c.req.param("id"));
    if (!row || !isChannel(row.adapter)) return c.json({ error: "not-found" }, 404);
    return c.json(read(row, origin, options.opened(sid)));
  });
  app.post("/api/demo/mail/:id/read", async (c) => {
    const sid = c.env.demoSessionId;
    if (!sid) return c.json({ error: "no-demo-session" }, 409);
    const [row] = await outboxRows(db, c.req.param("id"));
    if (!row || !isChannel(row.adapter)) return c.json({ error: "not-found" }, 404);
    const opened = options.opened(sid);
    opened.add(row.id);
    return c.json({ unread: await unreadCount(db, opened) });
  });
  return app;
}
