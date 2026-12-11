// The webhook adapter against a local receiving server: signed deliveries, retries on the schedule with one id,
// delivery records in the outbox, the outgoing-request guard in front of every send, and a demo that never sends.
import { createServer, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_NOW } from "../../src/generated/config";
import * as schema from "../../src/server/db/schema";
import { createAdapters, type OutboxMessage } from "../../src/shell/server/adapters";
import type { DeliveryRecord } from "../../src/shell/server/adapters/retry";
import {
  signWebhook,
  verifyWebhook,
  WEBHOOK_HEADERS,
} from "../../src/shell/server/adapters/signing";
import {
  webhookAdapter,
  WEBHOOK_TIMEOUT_MS,
  type Fetcher,
} from "../../src/shell/server/adapters/webhook";
import { liveAdapters } from "../../src/shell/server/adapters-live";
import { readEnv } from "../../src/shell/server/env";
import { setPaymentsProvider } from "../../src/shell/server/payments/provider";
import { createHarness } from "../api/harness";

// whsec_ and the base64 of 32 bytes, as a Standard Webhooks secret is written.
const SECRET = `whsec_${Buffer.alloc(32, 7).toString("base64")}`;
const OTHER_SECRET = `whsec_${Buffer.alloc(32, 9).toString("base64")}`;

/** What the receiving server was sent. */
interface Received {
  headers: IncomingHttpHeaders;
  body: string;
}

describe("webhook adapter", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  let server: Server;
  let endpoint: string;
  const received: Received[] = [];
  /** The statuses the receiver answers with, in order; 200 once they run out. */
  let answers: number[] = [];
  let now = new Date(DEMO_NOW);
  const limitsSeen: Parameters<Fetcher>[2][] = [];
  let n = 0;
  const newId = (p: string) => `${p}-w${++n}`;

  /** The guard refuses loopback by design, so the receiver on this machine is reached by plain fetch here. */
  const toLocalReceiver: Fetcher = async (input, init, limits) => {
    limitsSeen.push(limits);
    const res = await fetch(input, init);
    return {
      status: res.status,
      headers: res.headers,
      body: new Uint8Array(await res.arrayBuffer()),
    };
  };

  beforeAll(async () => {
    h = await createHarness();
    await h.member({ id: "u-hook", name: "hook", email: "hook@example.com" }, "ws-hook", "owner");
    server = createServer((req, res) => {
      let body = "";
      req.on("data", (c: Buffer) => (body += c.toString("utf8")));
      req.on("end", () => {
        received.push({ headers: req.headers, body });
        res.writeHead(answers.shift() ?? 200).end();
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}/hooks`;
  });
  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
    await h.close();
  });
  beforeEach(() => {
    received.length = 0;
    answers = [];
    now = new Date(DEMO_NOW);
  });

  const message = (data: Record<string, unknown>): OutboxMessage => ({
    adapter: "webhook",
    kind: "item.created",
    recipient: endpoint,
    payload: data,
    redact: false,
  });
  const live = (fetcher: Fetcher = toLocalReceiver) =>
    createAdapters("production", h.db, { webhook: webhookAdapter(SECRET, fetcher) }, newId, {
      now: () => now,
      sweepMs: 0,
    });
  const row = async (id: string) =>
    (await h.db.select().from(schema.shellOutbox).where(eq(schema.shellOutbox.id, id)))[0]!;
  const latest = async () => {
    const rows = await h.db
      .select()
      .from(schema.shellOutbox)
      .where(eq(schema.shellOutbox.adapter, "webhook"));
    return rows.sort((a, b) => Number(a.id.split("-w")[1]) - Number(b.id.split("-w")[1])).at(-1)!;
  };
  const record = (r: { payload: unknown }) => (r.payload as { delivery: DeliveryRecord }).delivery;

  it("delivers a signed JSON event the receiver verifies, and records the delivery in the outbox", async () => {
    const adapters = live();
    await adapters.send(message({ itemId: "i-1" }), {
      workspaceId: "ws-hook",
      now,
    });
    expect(received).toHaveLength(1);
    const [got] = received;
    const body = JSON.parse(got!.body) as Record<string, unknown>;
    const sent = await latest();
    expect(body).toEqual({
      id: sent.id,
      type: "item.created",
      createdAt: now.toISOString(),
      data: { itemId: "i-1" },
    });
    expect(got!.headers["content-type"]).toBe("application/json");
    expect(got!.headers[WEBHOOK_HEADERS.id]).toBe(sent.id);
    expect(got!.headers[WEBHOOK_HEADERS.event]).toBe("item.created");
    const headers = {
      id: String(got!.headers[WEBHOOK_HEADERS.id]),
      timestamp: String(got!.headers[WEBHOOK_HEADERS.timestamp]),
      signature: String(got!.headers[WEBHOOK_HEADERS.signature]),
    };
    expect(headers.signature).toMatch(/^v1,[A-Za-z0-9+/]{43}=$/);
    expect(verifyWebhook(SECRET, headers, got!.body, now)).toBe("ok");
    expect(verifyWebhook(OTHER_SECRET, headers, got!.body, now)).toBe("bad-signature");
    expect(verifyWebhook(SECRET, headers, got!.body.replace("i-1", "i-2"), now)).toBe(
      "bad-signature",
    );
    expect(verifyWebhook(SECRET, { ...headers, id: "another-id" }, got!.body, now)).toBe(
      "bad-signature",
    );
    expect(sent.sentAt).toEqual(now);
    expect(record(sent)).toEqual({
      state: "delivered",
      attempts: [{ at: now.toISOString(), status: 200 }],
      nextAt: null,
    });
    expect((sent.payload as { message: unknown }).message).toEqual({
      itemId: "i-1",
    });
    expect(limitsSeen.at(-1)?.timeoutMs).toBe(WEBHOOK_TIMEOUT_MS);
    adapters.stop();
  });

  it("retries a failed delivery after 30 s and then 2 min, with the same id and body, until it lands", async () => {
    const adapters = live();
    answers = [500, 503];
    await adapters.send(message({ itemId: "i-2" }), {
      workspaceId: "ws-hook",
      now,
    });
    const id = (await latest()).id;
    expect(record(await row(id))).toMatchObject({
      state: "pending",
      nextAt: new Date(now.getTime() + 30_000).toISOString(),
    });
    expect((await row(id)).sentAt).toBeNull();

    now = new Date(now.getTime() + 29_000);
    expect(await adapters.sweep()).toBe(0);
    expect(received).toHaveLength(1);

    now = new Date(now.getTime() + 1_000);
    expect(await adapters.sweep()).toBe(1);
    expect(record(await row(id))).toMatchObject({
      state: "pending",
      nextAt: new Date(now.getTime() + 120_000).toISOString(),
    });

    now = new Date(now.getTime() + 120_000);
    expect(await adapters.sweep()).toBe(1);
    const done = await row(id);
    expect(record(done).state).toBe("delivered");
    expect(record(done).attempts.map((a) => a.status)).toEqual([500, 503, 200]);
    expect(done.sentAt).toEqual(now);
    expect(new Set(received.map((r) => r.headers[WEBHOOK_HEADERS.id]))).toEqual(new Set([id]));
    expect(new Set(received.map((r) => r.body)).size).toBe(1);
    expect(new Set(received.map((r) => r.headers[WEBHOOK_HEADERS.timestamp])).size).toBe(3);
    expect(await adapters.sweep()).toBe(0);
    adapters.stop();
  });

  it("marks a delivery failed after the seventh try", async () => {
    const adapters = live();
    answers = Array.from({ length: 7 }, () => 500);
    await adapters.send(message({ itemId: "i-3" }), {
      workspaceId: "ws-hook",
      now,
    });
    const id = (await latest()).id;
    for (let i = 0; i < 6; i++) {
      now = new Date(Date.parse(record(await row(id)).nextAt!));
      expect(await adapters.sweep()).toBe(1);
    }
    const failed = await row(id);
    expect(record(failed)).toMatchObject({ state: "failed", nextAt: null });
    expect(record(failed).attempts).toHaveLength(7);
    expect(failed.sentAt).toBeNull();
    now = new Date(now.getTime() + 365 * 86_400_000);
    expect(await adapters.sweep()).toBe(0);
    expect(received).toHaveLength(7);
    adapters.stop();
  });

  it("delivers a due retry once when two server instances sweep at the same time", async () => {
    const first = live();
    const second = live();
    answers = [500];
    await first.send(message({ itemId: "i-4" }), {
      workspaceId: "ws-hook",
      now,
    });
    now = new Date(now.getTime() + 30_000);
    const tried = await Promise.all([first.sweep(), second.sweep()]);
    expect(tried.reduce((a, b) => a + b, 0)).toBe(1);
    expect(received).toHaveLength(2);
    first.stop();
    second.stop();
  });

  it("sends through the outgoing-request guard: a private address is refused before any request and fails for good", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const adapters = createAdapters(
      "production",
      h.db,
      { webhook: webhookAdapter(SECRET) },
      newId,
      { now: () => now, sweepMs: 0 },
    );
    for (const recipient of [
      endpoint,
      "http://169.254.169.254/latest/meta-data",
      "http://[::1]:9/hook",
      "http://10.0.0.8/hook",
    ]) {
      await adapters.send(
        { ...message({ itemId: "i-5" }), recipient },
        { workspaceId: "ws-hook", now },
      );
      const refused = await latest();
      expect(record(refused)).toMatchObject({ state: "failed", nextAt: null });
      expect(record(refused).attempts[0]?.error).toMatch(/^refused: /);
    }
    expect(spy).not.toHaveBeenCalled();
    expect(received).toHaveLength(0);
    now = new Date(now.getTime() + 86_400_000);
    expect(await adapters.sweep()).toBe(0);
    spy.mockRestore();
    adapters.stop();
  });

  it("never leaves the machine in the demo, and holds the event in production without a signing secret", async () => {
    const fetcher = vi.fn(toLocalReceiver);
    for (const [mode, adapters] of [
      [
        "demo",
        createAdapters("demo", h.db, { webhook: webhookAdapter(SECRET, fetcher) }, newId, {
          now: () => now,
          sweepMs: 0,
        }),
      ],
      [
        "production",
        createAdapters("production", h.db, {}, newId, {
          now: () => now,
          sweepMs: 0,
        }),
      ],
    ] as const) {
      expect(adapters.capabilities().webhook).toBe(false);
      await adapters.send(message({ itemId: `i-6-${mode}` }), {
        workspaceId: "ws-hook",
        now,
      });
      const held = await latest();
      expect(held.payload).toEqual({ itemId: `i-6-${mode}` });
      expect(held.sentAt).toBeNull();
      expect(await adapters.sweep()).toBe(0);
    }
    expect(fetcher).not.toHaveBeenCalled();
    expect(received).toHaveLength(0);
  });

  it("is live, and so reported in the capabilities, once the operator sets WEBHOOK_SIGNING_SECRET", () => {
    const env = readEnv({
      APP_MODES: "production",
      DATABASE_URL: "postgres://unused",
      BETTER_AUTH_SECRET: SECRET,
    });
    const off = createAdapters(
      "production",
      h.db,
      liveAdapters({
        ...env,
        adapters: { ...env.adapters, webhookSecret: null, stripe: null },
      }),
      newId,
      { sweepMs: 0 },
    );
    expect(off.capabilities()).toMatchObject({
      webhook: false,
      payments: false,
    });
    const on = createAdapters(
      "production",
      h.db,
      liveAdapters({
        ...env,
        adapters: {
          ...env.adapters,
          webhookSecret: SECRET,
          stripe: { secretKey: "sk_test_x", webhookSecret: "whsec_x" },
        },
      }),
      newId,
      { sweepMs: 0 },
    );
    expect(on.capabilities()).toMatchObject({
      webhook: true,
      payments: true,
      email: false,
    });
    on.stop();
    setPaymentsProvider(null);
  });
});

// The specification's published example (github.com/standard-webhooks/standard-webhooks, the libraries' tests):
// a receiver's Standard Webhooks library accepts exactly this signature for this secret, id, timestamp and body.
describe("the Standard Webhooks format", () => {
  const VECTOR = {
    secret: "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw",
    id: "msg_p5jXN8AQM9LWM0D4loKWxJek",
    timestamp: 1614265330,
    body: '{"test": 2432232314}',
    signature: "v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=",
  };
  const at = new Date(VECTOR.timestamp * 1000);
  const headers = (signature: string, timestamp = VECTOR.timestamp) => ({
    id: VECTOR.id,
    timestamp: String(timestamp),
    signature,
  });

  it("signs the published test vector byte for byte, and verifies it", () => {
    expect(signWebhook(VECTOR.secret, VECTOR.id, VECTOR.timestamp, VECTOR.body)).toBe(
      VECTOR.signature,
    );
    expect(verifyWebhook(VECTOR.secret, headers(VECTOR.signature), VECTOR.body, at)).toBe("ok");
  });

  it("takes any one of several space-separated signatures, ignores other versions, and refuses a stale timestamp", () => {
    expect(
      verifyWebhook(
        VECTOR.secret,
        headers(`v2,abc v1,${"A".repeat(43)}= ${VECTOR.signature}`),
        VECTOR.body,
        at,
      ),
    ).toBe("ok");
    expect(
      verifyWebhook(
        VECTOR.secret,
        headers(VECTOR.signature.replace("v1,", "v1=")),
        VECTOR.body,
        at,
      ),
    ).toBe("bad-signature");
    expect(
      verifyWebhook(
        VECTOR.secret,
        headers(VECTOR.signature),
        VECTOR.body,
        new Date(at.getTime() + 301_000),
      ),
    ).toBe("stale");
  });

  it("refuses a signing secret that is not whsec_ and the base64 of 24 to 64 bytes, so the server does not start with one", () => {
    for (const secret of [
      "webhook-secret-0123456789abcdef-0123",
      "whsec_not base64!",
      `whsec_${Buffer.alloc(16).toString("base64")}`,
      `whsec_${Buffer.alloc(65).toString("base64")}`,
    ])
      expect(() => webhookAdapter(secret), secret).toThrow(/WEBHOOK_SIGNING_SECRET/);
    expect(() => webhookAdapter(VECTOR.secret)).not.toThrow();
  });
});
