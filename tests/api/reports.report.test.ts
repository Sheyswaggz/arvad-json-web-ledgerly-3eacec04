// Generated: the fast tier's API checks for reports's report; regenerate instead of editing.
import { call } from "@orpc/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appRouter } from "../../src/generated/router";
import { createHarness, person } from "./harness";

const valid = {
  name: "Receivables aging",
  description: "What clients still owe, by how late it is.",
  source: "invoices.invoices",
  measure: "balance",
  groupBy: "aging",
  bucket: "month",
  splitBy: null,
  filters: ["status:sent", "status:partial", "status:overdue"],
  range: "all",
  rangeOn: null,
  chart: "bar",
  sort: "natural",
  pinned: true,
  result: null,
};
const theirs = {
  name: "Receivables aging",
  description: "What clients still owe, by how late it is.",
  source: "invoices.invoices",
  measure: "balance",
  groupBy: "aging",
  bucket: "month",
  splitBy: null,
  filters: ["status:sent", "status:partial", "status:overdue"],
  range: "all",
  rangeOn: null,
  chart: "bar",
  sort: "natural",
  pinned: true,
  result: null,
};

describe("reports.report", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const owner = person("u-owner");
  const other = person("u-other");
  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(other, "ws-b", "owner");
  });
  afterAll(() => h.close());

  it.each([["owner", true]])("a %s creates only with reports.write: %s", async (role, ok) => {
    const who = person(`u-${role}`);
    if (role !== "owner") await h.member(who, "ws-a", role);
    const attempt = call(appRouter.reports.reports.create, valid as never, {
      context: await h.as(role === "owner" ? owner : who, "ws-a"),
    });
    if (ok)
      await expect(attempt).resolves.toMatchObject({
        id: expect.any(String),
        author: (role === "owner" ? owner : who).id,
      });
    else await expect(attempt).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("refuses a signed-out caller on every procedure", async () => {
    await expect(
      call(appRouter.reports.reports.list, {} as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.reports.reports.get, { id: "x" } as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.reports.reports.create, valid as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.reports.reports.update, { id: "x" } as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("refuses a body its schema does not accept", async () => {
    await expect(
      call(
        appRouter.reports.reports.create,
        {
          name: "",
          description: "What clients still owe, by how late it is.",
          source: "invoices.invoices",
          measure: "balance",
          groupBy: "aging",
          bucket: "month",
          splitBy: null,
          filters: ["status:sent", "status:partial", "status:overdue"],
          range: "all",
          rangeOn: null,
          chart: "bar",
          sort: "natural",
          pinned: true,
          result: null,
        } as never,
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("stamps author with the person who creates it, and refuses a write naming it", async () => {
    const made = (await call(appRouter.reports.reports.create, valid as never, {
      context: await h.as(owner, "ws-a"),
    })) as unknown as Record<string, unknown>;
    expect(made["author"]).toBe(owner.id);
    await expect(
      call(appRouter.reports.reports.create, { ...valid, author: owner.id } as never, {
        context: await h.as(owner, "ws-a"),
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      call(appRouter.reports.reports.update, { id: made.id, author: other.id } as never, {
        context: await h.as(owner, "ws-a"),
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    const [stored] = (
      await h.pg.query<Record<string, unknown>>('select * from "reports_report" where id = $1', [
        made.id,
      ])
    ).rows;
    expect(stored?.["author"]).toBe(owner.id);
  });

  it("keeps another workspace's rows out of reach", async () => {
    const made = (await call(appRouter.reports.reports.create, theirs as never, {
      context: await h.as(other, "ws-b"),
    })) as { id: string };
    const mine = (await call(appRouter.reports.reports.list, {} as never, {
      context: await h.as(owner, "ws-a"),
    })) as { rows: { id: string }[] };
    expect(mine.rows.map((r) => r.id)).not.toContain(made.id);
    await expect(
      call(appRouter.reports.reports.get, { id: made.id } as never, {
        context: await h.as(owner, "ws-a"),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      call(appRouter.reports.reports.update, { id: made.id, name: "Changed" } as never, {
        context: await h.as(owner, "ws-a"),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
