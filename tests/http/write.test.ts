// ctx.write: adapter sends, push events and jobs queued inside a write go out once it commits, and never when it
// rolls back.
import { count } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "../../src/server/db/schema";
import { createAdapters, type OutboxMessage } from "../../src/shell/server/adapters";
import { createRuntimeContext, type ModeServices } from "../../src/shell/server/runtime";
import { createHarness } from "../api/harness";

const MESSAGE: OutboxMessage = {
  adapter: "email",
  kind: "test.notice",
  recipient: "a@example.com",
  payload: { subject: "s", text: "t" },
  redact: false,
};

describe("ctx.write", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  let services: ModeServices;
  const delivered: OutboxMessage[] = [];
  const enqueued: string[] = [];
  beforeAll(async () => {
    h = await createHarness();
    services = {
      ...h.services,
      adapters: createAdapters(
        "production",
        h.db,
        { email: { live: true, deliver: async (m) => void delivered.push(m) } },
        h.services.newId,
      ),
      enqueue: async (queue) => void enqueued.push(queue),
    };
  });
  afterAll(() => h.close());

  const rt = () =>
    createRuntimeContext(services, { workspaceId: "w1", demoSessionId: null }, null, null);
  const outboxRows = async () => (await h.db.select({ n: count() }).from(schema.shellOutbox))[0]!.n;
  const settle = () => new Promise((r) => setTimeout(r, 50));

  it("never sends an adapter call, a push event or a job made in a write that rolls back", async () => {
    const ctx = rt();
    await expect(
      ctx.write(async () => {
        ctx.send(MESSAGE);
        ctx.push.publish("probe.items");
        ctx.enqueue("probe.after", {});
        throw new Error("rolled back");
      }),
    ).rejects.toThrow("rolled back");
    await settle();
    expect(delivered).toEqual([]);
    expect(await outboxRows()).toBe(0);
    expect(h.published).toEqual([]);
    expect(enqueued).toEqual([]);
  });

  it("sends each of them once the write commits", async () => {
    const ctx = rt();
    await ctx.write(async () => {
      ctx.send(MESSAGE);
      ctx.push.publish("probe.items");
      ctx.enqueue("probe.after", {});
    });
    await settle();
    expect(delivered).toEqual([MESSAGE]);
    expect(await outboxRows()).toBe(1);
    expect(h.published).toEqual(["probe.items"]);
    expect(enqueued).toEqual(["probe.after"]);
  });
});
