// A record's activity on its detail page: only that record's events in the reader's workspace, newest first and a
// page at a time; only for someone the record's own read check lets in; and an update's changed fields with their
// earlier and new values.
import { call } from "@orpc/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SHELL_FACETS } from "../../src/generated/config";
import { appRouter } from "../../src/generated/router";
import { recordAudit, registerRecordReader } from "../../src/shell/facets/audit/server/record";
import { createHarness, person } from "./harness";

type Callable = Parameters<typeof call>[0];
interface Page {
  entries: {
    id: string;
    kind: string;
    actor: string | null;
    createdAt: string;
    changes: { field: string; to: unknown; from?: unknown }[];
  }[];
  next: string | null;
}

const ENTITY = "activitytest.thing";
const MINUTE = 60_000;

describe.skipIf(!SHELL_FACETS.audit)("record activity", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const record = () => (appRouter.shell as unknown as { audit: { record: Callable } }).audit.record;
  const owner = person("u-owner");
  const mate = person("u-mate");
  const outsider = person("u-outsider");
  /** The records the test's read check lets a person see. */
  const visible = new Map<string, Set<string>>([
    [owner.id, new Set(["rec-1", "rec-2", "rec-many", "rec-live"])],
    [mate.id, new Set(["rec-1"])],
    [outsider.id, new Set(["rec-1"])],
  ]);
  let n = 0;
  // Raw SQL, so the file type-checks in an app whose schema has no audit table (the suite skips there).
  const event = (over: {
    workspaceId?: string;
    actorId?: string;
    kind?: string;
    entity?: string;
    recordId?: string;
    summary: object;
    createdAt: Date;
  }) => {
    const e = {
      workspaceId: "ws-a",
      actorId: owner.id,
      kind: `${ENTITY}.updated`,
      entity: ENTITY,
      recordId: "rec-1",
      ...over,
    };
    return h.pg.query(
      "insert into shell_audit_event (id, workspace_id, actor_id, kind, entity, record_id, summary, created_at) values ($1, $2, $3, $4, $5, $6, $7, $8)",
      [
        `ev-${String(++n).padStart(4, "0")}`,
        e.workspaceId,
        e.actorId,
        e.kind,
        e.entity,
        e.recordId,
        JSON.stringify(e.summary),
        e.createdAt.toISOString(),
      ],
    );
  };
  const read = async (who: typeof owner, input: Record<string, unknown>, ws = "ws-a") =>
    (await call(record(), input, { context: await h.as(who, ws) })) as Page;

  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(mate, "ws-a", "owner");
    await h.member(outsider, "ws-b", "owner");
    registerRecordReader(
      ENTITY,
      async (rt, id) => !!rt.user && (visible.get(rt.user.id)?.has(id) ?? false),
    );
    const base = Date.parse("2026-01-05T09:00:00.000Z");
    await event({
      kind: `${ENTITY}.created`,
      summary: { title: "First" },
      createdAt: new Date(base),
    });
    await event({
      summary: { title: "First", status: "doing" },
      actorId: mate.id,
      createdAt: new Date(base + MINUTE),
    });
    // Neighbours that are not this record's: another record, another entity with the same id, another workspace.
    await event({
      recordId: "rec-2",
      summary: { title: "Second" },
      createdAt: new Date(base + 2 * MINUTE),
    });
    await event({
      entity: "activitytest.other",
      summary: { title: "Other" },
      createdAt: new Date(base + 3 * MINUTE),
    });
    await event({
      workspaceId: "ws-b",
      actorId: outsider.id,
      summary: { title: "Elsewhere" },
      createdAt: new Date(base + 4 * MINUTE),
    });
  });
  afterAll(() => h.close());

  it("lists only the record's own events in the reader's workspace, newest first, with each actor's name", async () => {
    const page = await read(owner, { entity: ENTITY, recordId: "rec-1" });
    expect(page.entries.map((e) => [e.kind, e.actor])).toEqual([
      [`${ENTITY}.updated`, mate.name],
      [`${ENTITY}.created`, owner.name],
    ]);
    expect(page.next).toBeNull();
    // The seeded history's update names its field and new value; its creation names none.
    expect(page.entries[0]!.changes).toEqual([{ field: "status", to: "doing" }]);
    expect(page.entries[1]!.changes).toEqual([]);
    // Another workspace's events for the same record id stay there.
    const elsewhere = await read(outsider, { entity: ENTITY, recordId: "rec-1" }, "ws-b");
    expect(elsewhere.entries.map((e) => e.actor)).toEqual([outsider.name]);
  });

  it("refuses a reader the record's read check does not let in, a record nobody registered, and a signed-out caller", async () => {
    await expect(read(mate, { entity: ENTITY, recordId: "rec-2" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(
      read(owner, { entity: "activitytest.unregistered", recordId: "rec-1" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      call(record(), { entity: ENTITY, recordId: "rec-1" }, { context: await h.as(null) }),
    ).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    await expect(read(owner, { entity: "no dots", recordId: "rec-1" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    await expect(
      read(owner, { entity: ENTITY, recordId: "rec-1", cursor: "not-a-cursor" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("pages through a long history with Show earlier: every event once, in order, sharing instants across pages", async () => {
    const base = Date.parse("2026-02-01T09:00:00.000Z");
    // 45 events, three to an instant, so a page ends inside a run of events at the same instant.
    for (let i = 0; i < 45; i++)
      await event({
        recordId: "rec-many",
        summary: { title: "Many", step: i },
        createdAt: new Date(base + Math.floor(i / 3) * MINUTE),
      });
    const seen: string[] = [];
    const sizes: number[] = [];
    let cursor: string | null = null;
    do {
      const page: Page = await read(owner, {
        entity: ENTITY,
        recordId: "rec-many",
        ...(cursor ? { cursor } : {}),
      });
      sizes.push(page.entries.length);
      seen.push(...page.entries.map((e) => e.id));
      cursor = page.next;
    } while (cursor);
    expect(sizes).toEqual([20, 20, 5]);
    expect(new Set(seen).size).toBe(45);
    const steps = await h.pg.query<{ id: string; at: Date }>(
      "select id, created_at as at from shell_audit_event",
    );
    const at = new Map(steps.rows.map((s) => [s.id, new Date(s.at).getTime()]));
    const expected = [...seen].sort((a, b) => at.get(b)! - at.get(a)! || (a < b ? 1 : -1));
    expect(seen).toEqual(expected);
  });

  it("records an update's changed fields with their earlier and new values, and nothing it left alone", async () => {
    const ctx = await h.as(mate, "ws-a");
    const before = {
      id: "rec-live",
      title: "Live",
      status: "open",
      assignee: null,
      labels: ["a"],
      createdAt: "x",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    const after = {
      ...before,
      status: "done",
      assignee: owner.id,
      labels: ["a"],
      updatedAt: "2026-01-02T00:00:00.000Z",
    };
    await ctx.rt.write((tx) =>
      recordAudit(ctx.rt, tx, {
        kind: `${ENTITY}.updated`,
        entity: ENTITY,
        recordId: "rec-live",
        summary: after,
        previous: before,
      }),
    );
    // A creation keeps its whole row, which names no change.
    await ctx.rt.write((tx) =>
      recordAudit(ctx.rt, tx, {
        kind: `${ENTITY}.created`,
        entity: ENTITY,
        recordId: "rec-live",
        summary: before,
      }),
    );
    const page = await read(owner, { entity: ENTITY, recordId: "rec-live" });
    const changes = Object.fromEntries(page.entries.map((e) => [e.kind, e.changes]));
    expect(changes[`${ENTITY}.updated`]).toEqual([
      { field: "status", from: "open", to: "done" },
      { field: "assignee", from: null, to: owner.id },
    ]);
    expect(changes[`${ENTITY}.created`]).toEqual([]);
    // The stored summary reads as the seeded history does: the title and each changed field's new value.
    const stored = await h.pg.query<{ summary: Record<string, unknown> }>(
      "select summary from shell_audit_event where record_id = $1 and kind = $2",
      ["rec-live", `${ENTITY}.updated`],
    );
    expect(stored.rows[0]!.summary).toMatchObject({
      title: "Live",
      status: "done",
      assignee: owner.id,
    });
    expect(stored.rows[0]!.summary).not.toHaveProperty("labels");
  });
});
