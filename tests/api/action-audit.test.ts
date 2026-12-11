// An action that declares an audit kind records one event when it succeeds, in the action's own transaction: the
// record's title and, for each field it changed, the earlier and new value. A failed action records none and keeps
// none of its writes; the handler's reads go through that transaction too. The action's permission and the record's
// workspace scope hold before the handler runs.
import { call, ORPCError } from "@orpc/server";
import { and, eq } from "drizzle-orm";
import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { SHELL_FACETS } from "../../src/generated/config";
import { AUDIT_BY_API } from "../../src/generated/server-registry";
import { api, defineEntity } from "../../src/shell/server/api";
import { createHarness, person } from "./harness";

type Callable = Parameters<typeof call>[0];

const thing = pgTable("action_audit_thing", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull(),
  title: text("title").notNull(),
  status: text("status").notNull(),
  pinned: boolean("pinned").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});
const thingEntity = defineEntity({
  name: "actionaudit.thing",
  table: thing,
  owner: "workspace",
  columns: { title: "title", status: "status", pinned: "pinned" },
  kinds: { title: "text", status: "enum", pinned: "boolean" },
  defaults: {},
  search: [],
  persons: [],
  refs: [],
  files: {},
  richText: {},
});
const output = z.object({
  id: z.string(),
  title: z.string(),
  status: z.string(),
});
const KIND = "actionaudit.thing.completed";
const ws = "ws-action";

describe.skipIf(!SHELL_FACETS.audit)("an audited action", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const owner = person("u-action-owner");
  const mate = person("u-action-member");
  const audit: Record<string, string> = AUDIT_BY_API;
  const ran: string[] = [];

  /**
   * Marks the thing done; with `fail`, throws after its write. Reads the row first through `rt.db`. With
   * `permission`, only a role holding it may run it.
   */
  const complete = (fail = false, permission?: string) =>
    api.action(
      {
        id: fail ? "actionaudit.things.failing" : "actionaudit.things.complete",
        rate: "default",
        ...(permission ? { permission } : {}),
        input: api.idInput,
        output,
      },
      async (rt, input) => {
        ran.push(input.id);
        const [found] = await rt.db
          .select({ id: thing.id })
          .from(thing)
          .where(and(eq(thing.workspaceId, rt.workspaceId), eq(thing.id, input.id)));
        if (!found) throw new ORPCError("NOT_FOUND");
        const [row] = await rt.write((tx) =>
          tx
            .update(thing)
            .set({ status: "done", updatedAt: rt.now() })
            .where(and(eq(thing.workspaceId, rt.workspaceId), eq(thing.id, input.id)))
            .returning(),
        );
        if (fail) throw new Error("the handler failed after its write");
        return { id: row!.id, title: row!.title, status: row!.status };
      },
      thingEntity,
    ) as unknown as Callable;

  const events = async () =>
    (
      await h.pg.query<{
        kind: string;
        entity: string;
        record_id: string;
        actor_id: string;
        summary: unknown;
      }>(
        "select kind, entity, record_id, actor_id, summary from shell_audit_event where entity = 'actionaudit.thing' order by created_at, id",
      )
    ).rows;
  const statusOf = async (id: string) =>
    (
      await h.pg.query<{ status: string }>("select status from action_audit_thing where id = $1", [
        id,
      ])
    ).rows[0]?.status;

  beforeAll(async () => {
    h = await createHarness();
    audit["actionaudit.things.complete"] = KIND;
    audit["actionaudit.things.failing"] = KIND;
    await h.pg.exec(
      "create table action_audit_thing (id text primary key, workspace_id text not null, title text not null, status text not null, pinned boolean not null, created_at timestamptz not null, updated_at timestamptz not null)",
    );
    await h.member(owner, ws, "owner");
    await h.member(mate, ws, "member");
    for (const [id, workspaceId] of [
      ["t-1", ws],
      ["t-2", ws],
      ["t-3", ws],
      ["t-4", ws],
      ["t-other", "ws-elsewhere"],
    ])
      await h.pg.query(
        "insert into action_audit_thing values ($1, $2, $3, 'open', false, now() - interval '1 day', now() - interval '1 day')",
        [id, workspaceId, `Thing ${id}`],
      );
  }, 30_000);
  afterAll(async () => {
    delete audit["actionaudit.things.complete"];
    delete audit["actionaudit.things.failing"];
    await h?.close();
  });

  it("records the record's title and the status before and after, once, as the person who acted", async () => {
    const result = await call(complete(), { id: "t-1" }, { context: await h.as(owner, ws) });
    expect(result).toEqual({ id: "t-1", title: "Thing t-1", status: "done" });
    expect(await events()).toEqual([
      {
        kind: KIND,
        entity: "actionaudit.thing",
        record_id: "t-1",
        actor_id: owner.id,
        summary: {
          title: "Thing t-1",
          status: "done",
          "~previous": { status: "open" },
        },
      },
    ]);
  });

  it("records nothing and keeps no write when the handler fails", async () => {
    const before = (await events()).length;
    await expect(
      call(complete(true), { id: "t-2" }, { context: await h.as(owner, ws) }),
    ).rejects.toThrow("the handler failed after its write");
    expect(await statusOf("t-2")).toBe("open");
    expect(await events()).toHaveLength(before);
  });

  it("records nothing and never runs for a record outside the caller's workspace", async () => {
    const before = (await events()).length;
    ran.length = 0;
    await expect(
      call(complete(), { id: "t-other" }, { context: await h.as(owner, ws) }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(ran).toEqual([]);
    expect(await statusOf("t-other")).toBe("open");
    expect(await events()).toHaveLength(before);
  });

  it("records nothing and never runs for a person without the action's permission", async () => {
    const before = (await events()).length;
    ran.length = 0;
    await expect(
      call(complete(false, "shell.audit.read"), { id: "t-3" }, { context: await h.as(mate, ws) }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(ran).toEqual([]);
    expect(await statusOf("t-3")).toBe("open");
    expect(await events()).toHaveLength(before);
    await call(
      complete(false, "shell.audit.read"),
      { id: "t-3" },
      { context: await h.as(owner, ws) },
    );
    expect(await events()).toHaveLength(before + 1);
  });

  it("records a deleted record's event as a remove does, with nothing about the record", async () => {
    const remove = api.action(
      { id: "actionaudit.things.complete", rate: "default", input: api.idInput, output: api.ok },
      async (rt, input) => {
        await rt.write((tx) => tx.delete(thing).where(eq(thing.id, input.id)));
        return { ok: true as const };
      },
      thingEntity,
    ) as unknown as Callable;
    await call(remove, { id: "t-4" }, { context: await h.as(owner, ws) });
    expect((await events()).at(-1)).toEqual({
      kind: KIND,
      entity: "actionaudit.thing",
      record_id: "t-4",
      actor_id: owner.id,
      summary: {},
    });
  });

  it("refuses at start an audited action whose input does not name its record", () => {
    expect(() =>
      api.action(
        {
          id: "actionaudit.things.complete",
          rate: "default",
          input: z.object({ ids: z.array(z.string()) }),
          output: api.ok,
        },
        async () => ({ ok: true as const }),
        thingEntity,
      ),
    ).toThrow(/must name the record by id/);
  });
});
