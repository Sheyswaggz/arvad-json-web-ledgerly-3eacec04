// An action declared as a read records no event and publishes no push topic, so a screen that reads with it is not
// told to read again; its handler's own writes share its one transaction. The same action as a write publishes its
// entity's topic once it commits.
import { call } from "@orpc/server";
import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { api, defineEntity } from "../../src/shell/server/api";
import { createHarness, person } from "./harness";

type Callable = Parameters<typeof call>[0];

const TOPIC = "readaction.things";
const thing = pgTable("read_action_thing", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull(),
  title: text("title").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});
const thingEntity = defineEntity({
  name: "readaction.thing",
  table: thing,
  owner: "workspace",
  columns: { title: "title" },
  kinds: { title: "text" },
  defaults: {},
  search: [],
  persons: [],
  refs: [],
  files: {},
  richText: {},
  push: TOPIC,
});
const ws = "ws-read-action";

describe("a read action", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const owner = person("u-read-action-owner");

  /** Counts the workspace's things; as a read, or as a write when `reads` is false. */
  const count = (reads: boolean) =>
    api.action(
      {
        id: reads ? "readaction.things.count" : "readaction.things.countWrite",
        rate: "default",
        ...(reads ? { reads: true } : {}),
        input: z.strictObject({}),
        output: z.strictObject({ value: z.int() }),
      },
      async (rt) => ({ value: (await rt.db.select().from(thing)).length }),
      thingEntity,
    ) as unknown as Callable;

  beforeAll(async () => {
    h = await createHarness();
    await h.pg.exec(
      "create table read_action_thing (id text primary key, workspace_id text not null, title text not null, created_at timestamptz not null, updated_at timestamptz not null)",
    );
    await h.member(owner, ws, "owner");
  }, 30_000);
  afterAll(async () => {
    await h?.close();
  });

  it("answers without publishing its entity's topic", async () => {
    h.published.length = 0;
    const result = await call(count(true), {}, { context: await h.as(owner, ws) });
    expect(result).toEqual({ value: 0 });
    expect(h.published).not.toContain(TOPIC);
  });

  it("lets a read's handler use its context inside its own write, as an export storing its file does", async () => {
    const exportThing = api.action(
      {
        id: "readaction.things.export",
        rate: "default",
        reads: true,
        input: z.strictObject({}),
        output: z.strictObject({ value: z.int() }),
      },
      async (rt) =>
        rt.write(async (tx) => {
          await tx.insert(thing).values({
            id: rt.newId("read-action-thing"),
            workspaceId: rt.workspaceId,
            title: "Exported",
            createdAt: rt.now(),
            updatedAt: rt.now(),
          });
          return { value: (await rt.db.select().from(thing)).length };
        }),
      thingEntity,
    ) as unknown as Callable;
    h.published.length = 0;
    expect(await call(exportThing, {}, { context: await h.as(owner, ws) })).toEqual({ value: 1 });
    expect(h.published).not.toContain(TOPIC);
  });

  it("publishes the topic when the same action runs as a write", async () => {
    h.published.length = 0;
    await call(count(false), {}, { context: await h.as(owner, ws) });
    expect(h.published).toContain(TOPIC);
  });
});
