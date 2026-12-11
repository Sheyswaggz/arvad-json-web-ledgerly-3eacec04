// Inbound webhooks through the inbound listener: for each signing preset a signed, fresh event runs its handler once
// as the system in the workspace it names, a forged or stale one never does, a replay after its record is pruned
// fails its timestamp, secrets rotate, each sender is held to the inbound rate class and its failed signatures,
// bodies are capped by bytes as they stream, and a webhook that breaks the contract stops the start.
import { and, eq } from "drizzle-orm";
import { createHmac } from "node:crypto";
import { request } from "node:http";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { DEMO_NOW } from "../../src/generated/config";
import { PERMISSIONS } from "../../src/generated/server-registry";
import * as schema from "../../src/server/db/schema";
import {
  defineWebhook,
  hookProblems,
  HOOK_MAX_BYTES,
  webhookAccess,
  type WebhookSignature,
  type Webhook,
} from "../../src/shell/server/hooks";
import {
  assertInboundContract,
  createInboundApp,
  FAILED_SIGNATURE_RATE,
  INBOUND_HOOKS,
  INBOUND_RATE,
} from "../../src/shell/server/inbound";
import { pruneHookEvents } from "../../src/shell/server/retention";
import { createRuntimeContext, type ModeServices } from "../../src/shell/server/runtime";
import { createHarness, LOADED_TEST_TIMEOUT_MS, person } from "../api/harness";
import { inboundEnv, listen, type Listener } from "./listen";

vi.setConfig({ testTimeout: LOADED_TEST_TIMEOUT_MS });

const DAY = 86_400_000;
const key = (fill: number) => Buffer.alloc(32, fill);
const whsec = (fill: number) => `whsec_${key(fill).toString("base64")}`;
const SECRETS = {
  HOOK_STANDARD: [whsec(1), whsec(2)],
  HOOK_STRIPE: ["stripe-signing-secret-0123456789abcdef"],
  HOOK_SLACK: ["slack-signing-secret-0123456789abcdef"],
  HOOK_LINEAR: ["linear-signing-secret-0123456789abcdef"],
  HOOK_GITHUB: ["github-signing-secret-0123456789abcdef"],
};

interface Ran {
  hook: string;
  workspaceId: string;
  user: unknown;
  role: string | null;
  can: boolean;
  title: string;
}

const body = z.object({
  id: z.string(),
  workspace: z.string(),
  title: z.string(),
});

const testHook = (
  ran: Ran[],
  id: string,
  signature: WebhookSignature,
  extra: Partial<{
    maxBytes: number;
    records: "keep";
    fail: () => boolean;
  }> = {},
): Webhook =>
  defineWebhook({
    id,
    signature,
    maxBytes: extra.maxBytes ?? 1024,
    ...(extra.records ? { records: extra.records } : {}),
    body,
    eventId: (b) => b.id,
    workspace: (b) => b.workspace,
    run: async (rt, tx, b) => {
      if (extra.fail?.()) throw new Error("handler failed");
      ran.push({
        hook: id,
        workspaceId: rt.workspaceId,
        user: rt.user,
        role: rt.role,
        can: PERMISSIONS.every((p) => rt.can(p)),
        title: b.title,
      });
      // A write through the event's transaction, to see it commit or roll back with the event's record.
      await tx.insert(schema.shellPreference).values({
        workspaceId: rt.workspaceId,
        userId: "",
        key: `hook.${id}.${b.id}`,
        value: true,
        updatedAt: rt.now(),
      });
    },
  });

type Signer = (raw: string, at: number, secret?: string) => Record<string, string>;

const hex = (secret: string, ...parts: string[]) => {
  const h = createHmac("sha256", secret);
  for (const p of parts) h.update(p);
  return h.digest("hex");
};

/** Each preset's signer, written from its sender's documentation rather than the shell's verifier. */
const SIGNERS: Record<string, { secret: string; sign: Signer }> = {
  standard: {
    secret: SECRETS.HOOK_STANDARD[0]!,
    sign: (raw, at, secret = SECRETS.HOOK_STANDARD[0]!) => {
      const id = `msg_${hex("id", raw).slice(0, 16)}`;
      const k = Buffer.from(secret.slice("whsec_".length), "base64");
      const sig = createHmac("sha256", k).update(`${id}.${at}.${raw}`).digest("base64");
      return {
        "webhook-id": id,
        "webhook-timestamp": String(at),
        "webhook-signature": `v1,${sig}`,
      };
    },
  },
  stripe: {
    secret: SECRETS.HOOK_STRIPE[0]!,
    sign: (raw, at, secret = SECRETS.HOOK_STRIPE[0]!) => ({
      "stripe-signature": `t=${at},v1=${hex(secret, `${at}.${raw}`)}`,
    }),
  },
  slack: {
    secret: SECRETS.HOOK_SLACK[0]!,
    sign: (raw, at, secret = SECRETS.HOOK_SLACK[0]!) => ({
      "x-slack-request-timestamp": String(at),
      "x-slack-signature": `v0=${hex(secret, `v0:${at}:${raw}`)}`,
    }),
  },
  linear: {
    secret: SECRETS.HOOK_LINEAR[0]!,
    // Linear's time lives in the signed body, in milliseconds; the signer leaves the body as given.
    sign: (raw, _at, secret = SECRETS.HOOK_LINEAR[0]!) => ({
      "linear-signature": hex(secret, raw),
    }),
  },
  github: {
    secret: SECRETS.HOOK_GITHUB[0]!,
    sign: (raw, _at, secret = SECRETS.HOOK_GITHUB[0]!) => ({
      "x-hub-signature-256": `sha256=${hex(secret, raw)}`,
    }),
  },
};

const PRESET_HOOKS: Record<string, WebhookSignature> = {
  standard: { preset: "standard", secretEnv: "HOOK_STANDARD" },
  stripe: { preset: "stripe", secretEnv: "HOOK_STRIPE" },
  slack: { preset: "slack", secretEnv: "HOOK_SLACK" },
  linear: {
    preset: "body-timestamp",
    secretEnv: "HOOK_LINEAR",
    header: "linear-signature",
    algorithm: "sha256",
    encoding: "hex",
    timestampField: "webhookTimestamp",
    timestampUnit: "ms",
    toleranceS: 60,
  },
  github: {
    preset: "body-only",
    secretEnv: "HOOK_GITHUB",
    header: "x-hub-signature-256",
    algorithm: "sha256",
    encoding: "hex",
    prefix: "sha256=",
  },
};
const TIMESTAMPED = ["standard", "stripe", "slack", "linear"];

describe("inbound webhooks on the inbound listener", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  let services: ModeServices;
  let listener: Listener;
  const ran: Ran[] = [];
  let failing = false;
  let now = new Date(DEMO_NOW);
  let address = 0;
  /** A sender address of its own for each test, so no test's counts reach another's. */
  const nextAddress = () => `198.51.100.${++address}`;
  const seconds = () => Math.floor(now.getTime() / 1000);

  const event = (id: string, extra: Record<string, unknown> = {}, hook = "standard") =>
    JSON.stringify({
      id,
      workspace: "ws-a",
      title: `Report ${id}`,
      ...(hook === "linear" ? { webhookTimestamp: now.getTime() } : {}),
      ...extra,
    });
  const post = (
    hook: string,
    raw: string | ReadableStream<Uint8Array>,
    headers: Record<string, string>,
    from = "203.0.113.9",
  ) =>
    fetch(`${listener.url}/inbound/${hook}`, {
      method: "POST",
      body: raw,
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": from,
        ...headers,
      },
      ...(typeof raw === "string" ? {} : { duplex: "half" }),
    } as RequestInit);
  const signed = (hook: string, raw: string, from?: string, at = seconds(), secret?: string) =>
    post(hook, raw, (SIGNERS[hook] ?? SIGNERS.standard!).sign(raw, at, secret), from);
  const recorded = async (hook: string, id: string) =>
    (
      await h.db
        .select()
        .from(schema.shellHookEvent)
        .where(and(eq(schema.shellHookEvent.hookId, hook), eq(schema.shellHookEvent.eventId, id)))
    ).length;

  beforeAll(async () => {
    h = await createHarness();
    await h.member(person("u-owner"), "ws-a", "owner");
    services = { ...h.services, now: () => now };
    const hooks = Object.entries(PRESET_HOOKS).map(([id, sig]) =>
      testHook(ran, id, sig, {
        ...(id === "github" ? { records: "keep" as const } : {}),
        fail: () => failing,
      }),
    );
    hooks.push(
      testHook(ran, "small", PRESET_HOOKS.standard!, { maxBytes: 512 }),
      testHook(ran, "unset", { preset: "standard", secretEnv: "HOOK_UNSET" }),
    );
    listener = await listen(
      createInboundApp(services, hooks, {
        env: inboundEnv(),
        secrets: SECRETS,
        checks: {},
        draining: () => false,
      }).fetch,
    );
  });
  afterAll(async () => {
    await listener.close();
    await h.close();
  });

  it("runs a signed, fresh event once per preset, as the system in the workspace it names", async () => {
    for (const hook of Object.keys(PRESET_HOOKS)) {
      const raw = event(`evt-${hook}`, {}, hook);
      const res = await signed(hook, raw);
      expect(res.status, hook).toBe(200);
      expect(await res.json()).toEqual({ ok: true });
      const again = await signed(hook, raw);
      expect(await again.json(), hook).toEqual({ ok: true, duplicate: true });
      expect(await recorded(hook, `evt-${hook}`)).toBe(1);
    }
    expect(ran.map((r) => r.hook)).toEqual(Object.keys(PRESET_HOOKS));
    for (const r of ran)
      expect(r).toMatchObject({
        workspaceId: "ws-a",
        user: null,
        role: "system",
        can: true,
      });
  });

  it("refuses a forged signature for each preset before the handler runs", async () => {
    const before = ran.length;
    for (const hook of Object.keys(PRESET_HOOKS)) {
      const raw = event(`evt-forged-${hook}`, {}, hook);
      const other = event(`evt-other-${hook}`, {}, hook);
      const wrongSecret = hook === "standard" ? whsec(9) : "another-secret-0123456789abcdefgh";
      const attempts: Record<string, string>[] = [
        {},
        SIGNERS[hook]!.sign(raw, seconds(), wrongSecret),
        SIGNERS[hook]!.sign(other, seconds()),
      ];
      for (const headers of attempts) {
        const res = await post(hook, raw, headers, nextAddress());
        expect(res.status, `${hook} ${JSON.stringify(headers)}`).toBe(401);
        expect(await res.json()).toEqual({ error: "bad-signature" });
      }
      expect(await recorded(hook, `evt-forged-${hook}`)).toBe(0);
    }
    expect(ran).toHaveLength(before);
  });

  it("refuses a signature whose signed time is more than the tolerance from the server's clock", async () => {
    const before = ran.length;
    for (const hook of TIMESTAMPED) {
      const tolerance = hook === "linear" ? 60 : 300;
      for (const offset of [-(tolerance + 1), tolerance + 1]) {
        const at = seconds() + offset;
        const raw = event(`evt-stale-${hook}-${offset}`, { webhookTimestamp: at * 1000 }, hook);
        const res = await signed(hook, raw, nextAddress(), at);
        expect(res.status, `${hook} ${offset}`).toBe(401);
        expect(await res.json()).toEqual({ error: "stale-timestamp" });
      }
      // One second inside, since the server compares its clock to the millisecond.
      const edge = seconds() - tolerance + 1;
      const raw = event(`evt-edge-${hook}`, { webhookTimestamp: edge * 1000 }, hook);
      expect((await signed(hook, raw, nextAddress(), edge)).status, hook).toBe(200);
    }
    // A body-timestamp body without its time counts as stale, since nothing signed says when it was sent.
    const untimed = JSON.stringify({
      id: "evt-untimed",
      workspace: "ws-a",
      title: "x",
    });
    expect(await (await signed("linear", untimed, nextAddress())).json()).toEqual({
      error: "stale-timestamp",
    });
    expect(ran).toHaveLength(before + TIMESTAMPED.length);
  });

  it("refuses a captured request replayed after its record is pruned, by its timestamp; a body-only hook keeps its records", async () => {
    const start = now;
    try {
      const captured: Record<string, { raw: string; headers: Record<string, string> }> = {};
      for (const hook of ["standard", "stripe", "slack", "linear", "github"]) {
        const raw = event(`evt-replay-${hook}`, {}, hook);
        captured[hook] = { raw, headers: SIGNERS[hook]!.sign(raw, seconds()) };
        const res = await post(hook, raw, captured[hook].headers);
        expect(res.status, hook).toBe(200);
      }
      const before = ran.length;
      now = new Date(start.getTime() + 31 * DAY);
      const rt = createRuntimeContext(
        services,
        { workspaceId: "ws-a", demoSessionId: null },
        null,
        webhookAccess("ws-a"),
      );
      const { deleted } = await pruneHookEvents(rt, [
        ...Object.keys(PRESET_HOOKS).map((id) =>
          testHook([], id, PRESET_HOOKS[id]!, id === "github" ? { records: "keep" } : {}),
        ),
      ]);
      expect(deleted).toBeGreaterThan(0);
      for (const hook of TIMESTAMPED) {
        expect(await recorded(hook, `evt-replay-${hook}`), hook).toBe(0);
        const res = await post(hook, captured[hook]!.raw, captured[hook]!.headers, nextAddress());
        expect(res.status, hook).toBe(401);
        expect(await res.json()).toEqual({ error: "stale-timestamp" });
      }
      expect(await recorded("github", "evt-replay-github")).toBe(1);
      const res = await post("github", captured.github!.raw, captured.github!.headers);
      expect(await res.json()).toEqual({ ok: true, duplicate: true });
      expect(ran).toHaveLength(before);
    } finally {
      now = start;
    }
  });

  it("takes a signature under any of a variable's secrets, and any one of several signatures, so secrets rotate", async () => {
    const [oldSecret, newSecret] = SECRETS.HOOK_STANDARD;
    expect(
      (await signed("standard", event("evt-rot-old"), undefined, seconds(), oldSecret)).status,
    ).toBe(200);
    expect(
      (await signed("standard", event("evt-rot-new"), undefined, seconds(), newSecret)).status,
    ).toBe(200);
    expect(
      (await signed("standard", event("evt-rot-gone"), nextAddress(), seconds(), whsec(3))).status,
    ).toBe(401);
    // A sender rotating its own secret signs with both: one signature per secret, space separated.
    const raw = event("evt-rot-both");
    const stale = SIGNERS.standard!.sign(raw, seconds(), whsec(3));
    const fresh = SIGNERS.standard!.sign(raw, seconds(), newSecret);
    const res = await post("standard", raw, {
      ...fresh,
      "webhook-signature": `${stale["webhook-signature"]} ${fresh["webhook-signature"]}`,
    });
    expect(res.status).toBe(200);
    const stripeRaw = event("evt-rot-stripe");
    const stripeHeader = SIGNERS.stripe!.sign(stripeRaw, seconds())["stripe-signature"]!;
    const both = `${stripeHeader},v1=${hex("rolled-out-secret-0123456789abcdef", `${seconds()}.${stripeRaw}`)}`;
    expect((await post("stripe", stripeRaw, { "stripe-signature": both })).status).toBe(200);
  });

  it("holds each address to the inbound rate class per webhook", async () => {
    const from = nextAddress();
    const plain = { "content-type": "text/plain" };
    const statuses = new Set<number>();
    for (let i = 0; i < INBOUND_RATE.max; i++)
      statuses.add((await post("slack", "{}", plain, from)).status);
    expect([...statuses]).toEqual([415]);
    const limited = await post("slack", "{}", plain, from);
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    // Another webhook and another address keep their own counts.
    expect((await post("stripe", "{}", plain, from)).status).toBe(415);
    expect((await post("slack", "{}", plain, nextAddress())).status).toBe(415);
  });

  it("refuses an address outright once its signatures fail too often, without throttling other senders", async () => {
    const forger = nextAddress();
    for (let i = 0; i < FAILED_SIGNATURE_RATE.max; i++)
      expect((await post("standard", event(`evt-forge-${i}`), {}, forger)).status).toBe(401);
    expect((await post("standard", event("evt-forge-more"), {}, forger)).status).toBe(429);
    // Cut off across every webhook, even with a valid signature.
    expect((await signed("stripe", event("evt-forger-valid"), forger)).status).toBe(429);
    expect((await signed("stripe", event("evt-sender-valid"), nextAddress())).status).toBe(200);
  });

  it("caps a body by its bytes, whether or not it declares its length", async () => {
    // 300 two-byte characters: under 512 UTF-16 code units, over 512 bytes.
    const wide = event("evt-wide", { pad: "é".repeat(300) });
    expect(wide.length).toBeLessThan(512);
    expect(Buffer.byteLength(wide)).toBeGreaterThan(512);
    const declared = await signed("small", wide);
    expect(declared.status).toBe(413);
    const chunks = new TextEncoder().encode(wide);
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        for (let at = 0; at < chunks.length; at += 64) c.enqueue(chunks.slice(at, at + 64));
        c.close();
      },
    });
    const streamed = await post("small", stream, SIGNERS.standard!.sign(wide, seconds()));
    expect(streamed.status).toBe(413);
    expect(await streamed.json()).toEqual({ error: "too-large" });
    expect(await recorded("small", "evt-wide")).toBe(0);
    // A body declared far past the cap is refused before a byte of it is read.
    const unread = await new Promise<{ status: number; connection: string | undefined }>(
      (resolve, reject) => {
        const req = request(
          `${listener.url}/inbound/small`,
          {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "content-length": String(64 * 1024 * 1024),
            },
          },
          (res) => {
            resolve({ status: res.statusCode ?? 0, connection: res.headers.connection });
            res.resume();
            req.destroy();
          },
        );
        req.on("error", reject);
        req.flushHeaders();
      },
    );
    expect(unread).toEqual({ status: 413, connection: "close" });
    const fits = event("evt-fits", { pad: "é".repeat(150) });
    expect(Buffer.byteLength(fits)).toBeLessThanOrEqual(512);
    expect((await signed("small", fits)).status).toBe(200);
  });

  it("refuses a body that is not the handler's JSON, an event id it cannot take, and a workspace that does not exist", async () => {
    const before = ran.length;
    const check = async (raw: string, status: number, headers: Record<string, string> = {}) => {
      const res = await post("stripe", raw, {
        ...SIGNERS.stripe!.sign(raw, seconds()),
        ...headers,
      });
      expect(res.status, raw).toBe(status);
    };
    await check(event("evt-type"), 415, { "content-type": "text/plain" });
    await check("{not json", 400);
    await check(JSON.stringify({ id: "evt-shape", workspace: "ws-a" }), 400);
    await check(event("bad id with spaces"), 400);
    await check(event("evt-ws", { workspace: "ws-missing" }), 422);
    expect(await recorded("stripe", "evt-ws")).toBe(0);
    expect(ran).toHaveLength(before);
  });

  it("leaves a failed event unrecorded with its writes rolled back, so the sender's retry runs it", async () => {
    failing = true;
    expect((await signed("stripe", event("evt-fail"))).status).toBe(500);
    expect(await recorded("stripe", "evt-fail")).toBe(0);
    failing = false;
    expect((await signed("stripe", event("evt-fail"))).status).toBe(200);
    expect(await recorded("stripe", "evt-fail")).toBe(1);
    const rows = await h.db
      .select()
      .from(schema.shellPreference)
      .where(eq(schema.shellPreference.key, "hook.stripe.evt-fail"));
    expect(rows).toHaveLength(1);
  });

  it("answers 503 for a webhook whose secret is not set", async () => {
    const res = await signed("unset", event("evt-unset"));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "hook-not-configured" });
  });
});

describe("the webhook contract", () => {
  const ok = testHook([], "ok", { preset: "stripe", secretEnv: "HOOK_OK" });

  it("refuses to start with a webhook that breaks it", () => {
    expect(hookProblems([ok])).toEqual([]);
    expect(hookProblems([ok, ok])).toEqual(["webhook ok: the id is declared twice"]);
    expect(hookProblems([testHook([], "Bad_Id", ok.signature)])).toHaveLength(1);
    expect(
      hookProblems([testHook([], "big", ok.signature, { maxBytes: HOOK_MAX_BYTES + 1 })]),
    ).toHaveLength(1);
    expect(
      hookProblems([testHook([], "lower", { preset: "stripe", secretEnv: "HOOK_lower" })]),
    ).toHaveLength(1);
    expect(
      hookProblems([
        testHook([], "unknown", {
          preset: "md5",
          secretEnv: "HOOK_X",
        } as unknown as WebhookSignature),
      ]),
    ).toHaveLength(1);
    const linear = PRESET_HOOKS.linear as Extract<WebhookSignature, { preset: "body-timestamp" }>;
    expect(hookProblems([testHook([], "slow", { ...linear, toleranceS: 301 })])).toEqual([
      "webhook slow: the timestamp tolerance must be a whole number of seconds from 1 to 300",
    ]);
    expect(
      hookProblems([testHook([], "field", { ...linear, timestampField: "a.b" })]),
    ).toHaveLength(1);
  });

  it("refuses a body-only webhook that would prune its records, since nothing else stops its replays", () => {
    expect(hookProblems([testHook([], "github", PRESET_HOOKS.github!)])).toEqual([
      'webhook github: a body-only signature signs no timestamp, so the hook must declare records: "keep"',
    ]);
    expect(
      hookProblems([testHook([], "github", PRESET_HOOKS.github!, { records: "keep" })]),
    ).toEqual([]);
  });

  it("refuses a Standard Webhooks secret that does not decode, and any mode but production", async () => {
    const h = await createHarness();
    try {
      const std = testHook([], "std", {
        preset: "standard",
        secretEnv: "HOOK_STD",
      });
      const options = { env: inboundEnv(), checks: {}, draining: () => false };
      expect(() =>
        createInboundApp(h.services, [std], {
          ...options,
          secrets: { HOOK_STD: ["not-a-whsec-secret-0123456789abcdef"] },
        }),
      ).toThrow(/HOOK_STD: a Standard Webhooks secret is whsec_/);
      expect(() =>
        createInboundApp({ ...h.services, mode: "demo" }, [std], {
          ...options,
          secrets: {},
        }),
      ).toThrow(/production only/);
      expect(() => createInboundApp(h.services, [std, std], { ...options, secrets: {} })).toThrow(
        /declared twice/,
      );
    } finally {
      await h.close();
    }
  }, 30_000);

  it("holds for the app's own webhooks: the shell's and src/custom/hooks.ts's", () => {
    expect(hookProblems(INBOUND_HOOKS)).toEqual([]);
    expect(() => assertInboundContract(INBOUND_HOOKS, {})).not.toThrow();
  });
});
