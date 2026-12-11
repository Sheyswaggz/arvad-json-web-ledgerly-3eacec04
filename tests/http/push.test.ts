// Push: the demo's feed stays inside one demo session; production's reaches subscribers on another instance
// through NOTIFY, resumes after Last-Event-ID, drains a long backlog, and loses no event when publishers on two
// instances commit out of order. The production checks run against PostgreSQL when QA_DATABASE_URL names a
// migrated database.
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createDemoPush,
  createPostgresPush,
  type PushEvent,
  type PushHub,
  type PushScope,
} from "../../src/shell/server/push";

/** Collects a subscription's events until `count` arrive or `ms` pass, then stops it. */
async function take(
  hub: PushHub,
  scope: PushScope,
  count: number,
  lastEventId?: string,
  ms = 3000,
) {
  const controller = new AbortController();
  const got: PushEvent[] = [];
  const timer = setTimeout(() => controller.abort(), ms);
  const stream = hub.subscribe(scope, lastEventId, controller.signal);
  const iterator = stream[Symbol.asyncIterator]();
  for (let r = await iterator.next(); !r.done; r = await iterator.next()) {
    got.push(r.value);
    if (got.length >= count) break;
  }
  clearTimeout(timer);
  controller.abort();
  await iterator.return?.();
  return got;
}

const later = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("demo push", () => {
  it("delivers only inside the publishing session, and resumes after the last event id", async () => {
    const { hub } = createDemoPush();
    const a = { workspaceId: "w1", demoSessionId: "aaaaaaaaaaaaaaaa" };
    const b = { workspaceId: "w1", demoSessionId: "bbbbbbbbbbbbbbbb" };
    const inA = take(hub, a, 2, undefined, 500);
    const inB = take(hub, b, 1, undefined, 500);
    await later(20);
    await hub.publish(a, "t1");
    await hub.publish(a, "t2");
    expect((await inA).map((e) => e.topic)).toEqual(["t1", "t2"]);
    expect(await inB).toEqual([]);
    const [firstId] = (await take(hub, a, 2, "1-0", 200)).map((e) => e.id);
    expect((await take(hub, a, 5, firstId, 200)).map((e) => e.topic)).toEqual(["t2"]);
  });
});

const url = process.env.QA_DATABASE_URL;

describe.skipIf(!url)("production push across instances", () => {
  const pools: pg.Pool[] = [];
  const pool = () => {
    const p = new pg.Pool({ connectionString: url });
    pools.push(p);
    return p;
  };
  const hubs: { close(): void }[] = [];
  const hub = async (p: pg.Pool) => {
    const h = await createPostgresPush(p);
    hubs.push(h);
    return h;
  };
  let reader: PushHub;
  let writer: PushHub;
  const scope = (): PushScope => ({
    workspaceId: `push-check-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    demoSessionId: null,
  });

  beforeAll(async () => {
    reader = await hub(pool());
    writer = await hub(pool());
  });
  afterAll(async () => {
    await pools[0]!.query("delete from shell_push_event where channel like 'w:push-check-%'");
    for (const h of hubs) h.close();
    for (const p of pools) await p.end().catch(() => undefined);
  });

  it("delivers an event published on another instance", async () => {
    const s = scope();
    const got = take(reader, s, 1);
    await later(100);
    await writer.publish(s, "probe.items");
    expect((await got).map((e) => e.topic)).toEqual(["probe.items"]);
  });

  it("resumes after Last-Event-ID with what was missed, in order", async () => {
    const s = scope();
    const live = take(reader, s, 1);
    await later(100);
    await writer.publish(s, "first");
    const [seen] = await live;
    for (const topic of ["second", "third"]) await writer.publish(s, topic);
    expect((await take(reader, s, 2, seen!.id)).map((e) => e.topic)).toEqual(["second", "third"]);
  });

  it("drains a backlog longer than one page without waiting for another event", async () => {
    const s = scope();
    const [mark] = await Promise.all([
      take(reader, s, 1),
      later(100).then(() => writer.publish(s, "mark")),
    ]).then(([g]) => g);
    const p = pool();
    await p.query(
      "insert into shell_push_event (channel, topic, created_at) select $1, 'backlog', now() from generate_series(1, 650)",
      [`w:${s.workspaceId}`],
    );
    expect(await take(reader, s, 650, mark!.id, 4000)).toHaveLength(650);
  });

  it("loses no event when an earlier publisher on another instance commits after a later one", async () => {
    const s = scope();
    // A third instance whose commits wait until released.
    const slowPool = pool();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => (release = r));
    const connect = slowPool.connect.bind(slowPool);
    (slowPool as unknown as { connect: () => Promise<pg.PoolClient> }).connect = async () => {
      const client = await connect();
      const query = client.query.bind(client) as (
        text: string,
        values?: unknown[],
      ) => Promise<pg.QueryResult>;
      (client as unknown as { query: typeof query }).query = async (text, values) => {
        if (text === "commit") await gate;
        return query(text, values);
      };
      return client;
    };
    const slow = await hub(slowPool);
    const got = take(reader, s, 2, undefined, 5000);
    await later(100);
    const early = slow.publish(s, "early");
    await later(100);
    const late = writer.publish(s, "late");
    await later(200);
    release();
    await Promise.all([early, late]);
    expect((await got).map((e) => e.topic).sort()).toEqual(["early", "late"]);
  });
});
