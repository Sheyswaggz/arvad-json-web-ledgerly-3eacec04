// Checkout and subscription events against a local fake payments provider, the events posted to the inbound
// listener's /inbound/payments: the checkout opens with the provider and leaves the plan alone, only correctly
// signed, fresh events change it, each event applies once with its record in shell_hook_event, a body is capped by
// its bytes, a replaced subscription is cancelled with the provider, and cancelling the workspace's subscription
// returns it to the default plan.
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { call } from "@orpc/server";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BILLING, SHELL_FACETS } from "../../src/generated/config";
import { appRouter } from "../../src/generated/router";
import * as schema from "../../src/server/db/schema";
import { resolveAccess } from "../../src/shell/server/access";
import { createAdapters } from "../../src/shell/server/adapters";
import { PAYMENT_HOOKS } from "../../src/shell/facets/billing/server/provider-events";
import { stripeSignatureHeader } from "../../src/shell/server/adapters/signing";
import type { Fetcher } from "../../src/shell/server/adapters/webhook";
import { paymentsAdapter } from "../../src/shell/server/adapters-live";
import { createInboundApp } from "../../src/shell/server/inbound";
import { setPaymentsProvider } from "../../src/shell/server/payments/provider";
import { stripeProvider } from "../../src/shell/server/payments/stripe";
import {
  createRuntimeContext,
  type ModeServices,
  type SignedInUser,
} from "../../src/shell/server/runtime";
import { createHarness } from "../api/harness";
import { inboundEnv, listen, type Listener } from "./listen";

const ORIGIN = "https://app.example";
const KEYS = {
  secretKey: "sk_test_fake_0123456789",
  webhookSecret: "whsec_fake_0123456789abcdef",
};
const paid = BILLING.plans.find((p) => p.price > 0);
const free = BILLING.defaultPlan;
/** The payments provider's largest event body, in bytes. */
const MAX_EVENT_BYTES = 512_000;
type Callable = Parameters<typeof call>[0];

describe.skipIf(!SHELL_FACETS.billing || !paid || !free)("payments provider", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  let services: ModeServices;
  let inbound: Listener;
  let server: Server;
  let apiBase: string;
  const calls: {
    method: string;
    path: string;
    auth: string | undefined;
    form: URLSearchParams;
  }[] = [];
  let failCheckout = false;
  const owner: SignedInUser = {
    id: "u-pay",
    name: "pay",
    email: "pay@example.com",
  };
  const billing = (
    appRouter.shell as unknown as {
      billing: { choose: Callable; current: Callable };
    }
  ).billing;

  /** The guard refuses loopback by design, so the fake provider on this machine is reached by plain fetch here. */
  const toFakeProvider: Fetcher = async (input, init) => {
    const res = await fetch(input, init);
    return {
      status: res.status,
      headers: res.headers,
      body: new Uint8Array(await res.arrayBuffer()),
    };
  };

  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-pay", "owner");
    services = {
      ...h.services,
      adapters: createAdapters(
        "production",
        h.db,
        { payments: paymentsAdapter() },
        h.services.newId,
        { sweepMs: 0 },
      ),
    };
    server = createServer((req, res) => {
      let body = "";
      req.on("data", (c: Buffer) => (body += c.toString("utf8")));
      req.on("end", () => {
        calls.push({
          method: req.method ?? "",
          path: req.url ?? "",
          auth: req.headers.authorization,
          form: new URLSearchParams(body),
        });
        res.setHeader("content-type", "application/json");
        if (req.method === "POST" && req.url === "/v1/checkout/sessions") {
          if (failCheckout)
            return res.writeHead(402).end(JSON.stringify({ error: { message: "card declined" } }));
          return res.writeHead(200).end(
            JSON.stringify({
              id: `cs_test_${calls.length}`,
              url: `https://checkout.example/cs_test_${calls.length}`,
            }),
          );
        }
        if (req.method === "DELETE" && req.url?.startsWith("/v1/subscriptions/"))
          return res.writeHead(200).end(
            JSON.stringify({
              id: req.url.split("/").at(-1),
              status: "canceled",
            }),
          );
        res.writeHead(404).end("{}");
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    apiBase = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    inbound = await listen(
      createInboundApp(services, PAYMENT_HOOKS, {
        env: inboundEnv(10),
        secrets: { STRIPE_WEBHOOK_SECRET: [KEYS.webhookSecret] },
        checks: {},
        draining: () => false,
      }).fetch,
    );
  });
  afterAll(async () => {
    setPaymentsProvider(null);
    await inbound.close();
    await new Promise((resolve) => server.close(resolve));
    await h.close();
  });

  const context = async () => {
    const access = await resolveAccess(h.db, owner, "ws-pay");
    return {
      rt: createRuntimeContext(
        services,
        { workspaceId: "ws-pay", demoSessionId: null },
        owner,
        access,
      ),
      push: { subscribe: async function* () {} },
    };
  };
  const choose = async (plan: string) =>
    (await call(billing.choose, { plan } as never, {
      context: await context(),
    })) as { state: string; url?: string };
  const current = async () =>
    (await call(billing.current, {} as never, {
      context: await context(),
    })) as { plan: string; status: string; periodEnd: string | null };
  // shell_subscription exists only with the billing facet, so it is read by name rather than through the schema.
  const subscriptionRows = async (workspaceId: string) =>
    (
      await h.pg.query<{ provider_ref: string | null }>(
        "select provider_ref from shell_subscription where workspace_id = $1",
        [workspaceId],
      )
    ).rows;
  const settle = () => new Promise((resolve) => setTimeout(resolve, 50));
  const seconds = () => Math.floor(services.now().getTime() / 1000);

  const post = (event: object | string, signature?: string | null, to: Listener = inbound) => {
    const body = typeof event === "string" ? event : JSON.stringify(event);
    const header =
      signature === undefined
        ? stripeSignatureHeader(KEYS.webhookSecret, seconds(), body)
        : signature;
    return fetch(`${to.url}/inbound/payments`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(header === null ? {} : { "stripe-signature": header }),
      },
      body,
    });
  };
  const eventRecords = async (id: string) =>
    (
      await h.db
        .select()
        .from(schema.shellHookEvent)
        .where(
          and(eq(schema.shellHookEvent.hookId, "payments"), eq(schema.shellHookEvent.eventId, id)),
        )
    ).length;
  const completed = (id: string, subscription: string) => ({
    id,
    type: "checkout.session.completed",
    data: {
      object: {
        mode: "subscription",
        payment_status: "paid",
        subscription,
        client_reference_id: "ws-pay",
        metadata: { workspace_id: "ws-pay", plan: paid!.id },
      },
    },
  });
  const subscriptionEvent = (
    id: string,
    type: string,
    sub: string,
    status: string,
    end = seconds() + 30 * 86_400,
  ) => ({
    id,
    type,
    data: {
      object: {
        id: sub,
        status,
        metadata: { workspace_id: "ws-pay", plan: paid!.id },
        items: { data: [{ current_period_end: end }] },
      },
    },
  });

  it("without the provider's keys holds the checkout in the outbox, leaves the plan, and takes no events", async () => {
    setPaymentsProvider(null);
    expect(await choose(paid!.id)).toEqual({ state: "checkout-held" });
    await settle();
    const [held] = await h.db
      .select()
      .from(schema.shellOutbox)
      .where(
        and(eq(schema.shellOutbox.adapter, "payments"), eq(schema.shellOutbox.kind, "checkout")),
      );
    expect(held).toMatchObject({
      sentAt: null,
      payload: { plan: paid!.id, workspaceId: "ws-pay" },
    });
    expect((await current()).plan).toBe(free);
    const unconfigured = await listen(
      createInboundApp(services, PAYMENT_HOOKS, {
        env: inboundEnv(),
        secrets: {},
        checks: {},
        draining: () => false,
      }).fetch,
    );
    try {
      const res = await post(completed("evt_none", "sub_none"), undefined, unconfigured);
      expect(res.status).toBe(503);
      expect(await res.json()).toEqual({ error: "hook-not-configured" });
    } finally {
      await unconfigured.close();
    }
  });

  it("opens a checkout with the provider for the plan's price and leaves the plan until the provider reports payment", async () => {
    setPaymentsProvider(stripeProvider(KEYS, ORIGIN, { apiBase, fetcher: toFakeProvider }));
    const result = await choose(paid!.id);
    expect(result.state).toBe("checkout-open");
    expect(result.url).toMatch(/^https:\/\/checkout\.example\/cs_test_/);
    const sent = calls.at(-1)!;
    expect(sent).toMatchObject({
      method: "POST",
      path: "/v1/checkout/sessions",
      auth: `Bearer ${KEYS.secretKey}`,
    });
    expect(Object.fromEntries(sent.form)).toMatchObject({
      mode: "subscription",
      customer_email: owner.email,
      client_reference_id: "ws-pay",
      success_url: `${ORIGIN}/billing?checkout=done`,
      cancel_url: `${ORIGIN}/billing`,
      "line_items[0][price_data][currency]": BILLING.currency.toLowerCase(),
      "line_items[0][price_data][unit_amount]": String(Math.round(paid!.price * 100)),
      "line_items[0][price_data][recurring][interval]": paid!.interval,
      "metadata[workspace_id]": "ws-pay",
      "metadata[plan]": paid!.id,
      "subscription_data[metadata][workspace_id]": "ws-pay",
      "subscription_data[metadata][plan]": paid!.id,
    });
    await settle();
    const opened = (
      await h.db.select().from(schema.shellOutbox).where(eq(schema.shellOutbox.kind, "checkout"))
    ).find((r) => (r.payload as { session?: string }).session);
    expect(opened?.sentAt).not.toBeNull();
    expect((await current()).plan).toBe(free);
  });

  it("answers a provider failure with a typed 503 and changes nothing", async () => {
    failCheckout = true;
    await expect(choose(paid!.id)).rejects.toMatchObject({
      code: "SERVICE_UNAVAILABLE",
      message: "payments-unavailable",
    });
    failCheckout = false;
    expect((await current()).plan).toBe(free);
  });

  it("refuses an event with a missing, wrong or stale signature", async () => {
    const event = completed("evt_forged", "sub_forged");
    const body = JSON.stringify(event);
    for (const [signature, error] of [
      [null, "bad-signature"],
      [stripeSignatureHeader("whsec_wrong", seconds(), body), "bad-signature"],
      [`t=${seconds()},v1=${"0".repeat(64)}`, "bad-signature"],
      [stripeSignatureHeader(KEYS.webhookSecret, seconds() - 600, body), "stale-timestamp"],
      [stripeSignatureHeader(KEYS.webhookSecret, seconds() + 600, body), "stale-timestamp"],
    ] as const) {
      const res = await post(event, signature);
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error });
    }
    expect((await current()).plan).toBe(free);
    expect(await eventRecords("evt_forged")).toBe(0);
  });

  it("caps an event by its bytes as it streams, not by its length in characters", async () => {
    // Three-byte characters: fewer characters than the cap, more bytes.
    const padded = JSON.stringify({
      ...completed("evt_wide", "sub_wide"),
      pad: "€".repeat(200_000),
    });
    expect(padded.length).toBeLessThan(MAX_EVENT_BYTES);
    expect(Buffer.byteLength(padded)).toBeGreaterThan(MAX_EVENT_BYTES);
    const declared = await post(padded);
    expect(declared.status).toBe(413);
    const bytes = new TextEncoder().encode(padded);
    const chunked = await fetch(`${inbound.url}/inbound/payments`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "stripe-signature": stripeSignatureHeader(KEYS.webhookSecret, seconds(), padded),
      },
      body: new ReadableStream<Uint8Array>({
        start(c) {
          for (let at = 0; at < bytes.length; at += 16_384) c.enqueue(bytes.slice(at, at + 16_384));
          c.close();
        },
      }),
      duplex: "half",
    } as RequestInit);
    expect(chunked.status).toBe(413);
    expect(await chunked.json()).toEqual({ error: "too-large" });
    expect(await eventRecords("evt_wide")).toBe(0);
    expect((await current()).plan).toBe(free);
  });

  it("puts the workspace on the paid plan once the checkout completes, and applies a repeated event once", async () => {
    const first = await post(completed("evt_1", "sub_1"));
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ ok: true });
    expect(await current()).toMatchObject({
      plan: paid!.id,
      status: "active",
    });
    const again = await post(completed("evt_1", "sub_1"));
    expect(await again.json()).toEqual({ ok: true, duplicate: true });
    expect(await eventRecords("evt_1")).toBe(1);
    // The event's record lives with the other webhooks' records, pruned with them, not in the outbox.
    const outbox = await h.db
      .select({ kind: schema.shellOutbox.kind })
      .from(schema.shellOutbox)
      .where(eq(schema.shellOutbox.adapter, "payments"));
    expect(outbox.filter((r) => r.kind !== "checkout")).toEqual([]);
    expect(await current()).toMatchObject({
      plan: paid!.id,
      status: "active",
    });
  });

  it("takes the renewal date from the subscription", async () => {
    const end = seconds() + 31 * 86_400;
    await post(subscriptionEvent("evt_2", "customer.subscription.updated", "sub_1", "active", end));
    expect((await current()).periodEnd).toBe(new Date(end * 1000).toISOString());
  });

  it("cancels a replaced subscription with the provider, and ignores the replaced one's end", async () => {
    calls.length = 0;
    await post(subscriptionEvent("evt_3", "customer.subscription.created", "sub_2", "active"));
    expect(calls).toEqual([
      expect.objectContaining({
        method: "DELETE",
        path: "/v1/subscriptions/sub_1",
      }),
    ]);
    await post(subscriptionEvent("evt_4", "customer.subscription.deleted", "sub_1", "canceled"));
    expect(await current()).toMatchObject({
      plan: paid!.id,
      status: "active",
    });
    expect((await subscriptionRows("ws-pay"))[0]?.provider_ref).toBe("sub_2");
  });

  it("returns the workspace to the default plan when its subscription is cancelled, and a late update cannot bring it back", async () => {
    await post(subscriptionEvent("evt_5", "customer.subscription.deleted", "sub_2", "canceled"));
    expect(await current()).toMatchObject({
      plan: free,
      status: "default",
      periodEnd: null,
    });
    await post(subscriptionEvent("evt_6", "customer.subscription.updated", "sub_2", "active"));
    expect((await current()).plan).toBe(free);
  });

  it("takes an event for an unknown workspace or plan without changing anything", async () => {
    const stray = {
      id: "evt_7",
      type: "customer.subscription.created",
      data: {
        object: {
          id: "sub_9",
          status: "active",
          metadata: { workspace_id: "ws-none", plan: paid!.id },
        },
      },
    };
    const ignored = await post(stray);
    expect(ignored.status).toBe(200);
    expect(await ignored.json()).toEqual({ ok: true, ignored: true });
    expect(await subscriptionRows("ws-none")).toHaveLength(0);
    expect(await eventRecords("evt_7")).toBe(0);
    const unknownPlan = {
      id: "evt_8",
      type: "customer.subscription.created",
      data: {
        object: {
          id: "sub_10",
          status: "active",
          metadata: { workspace_id: "ws-pay", plan: "no-such-plan" },
        },
      },
    };
    expect((await post(unknownPlan)).status).toBe(200);
    expect((await current()).plan).toBe(free);
  });
});
