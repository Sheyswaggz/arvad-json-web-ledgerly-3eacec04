// Generated: the fast tier's API checks for accounting's customer; regenerate instead of editing.
import { call } from "@orpc/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appRouter } from "../../src/generated/router";
import { createHarness, person } from "./harness";

const valid = {
  name: "Fernhill Bakery",
  email: "accounts@fernhill-bakery.example",
  contact: "Ada Brennan",
  phone: "+1 212 555 0148",
  address: "41 Mercer Street, New York, NY 10013",
  taxNumber: null,
  currency: "USD",
  terms: 14,
  notes: "Pays by card within the week.",
  archived: false,
};
const theirs = {
  name: "Fernhill Bakery",
  email: "accounts@fernhill-bakery.example",
  contact: "Ada Brennan",
  phone: "+1 212 555 0148",
  address: "41 Mercer Street, New York, NY 10013",
  taxNumber: null,
  currency: "USD",
  terms: 14,
  notes: "Pays by card within the week.",
  archived: false,
};

describe("accounting.customer", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const owner = person("u-owner");
  const other = person("u-other");
  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(other, "ws-b", "owner");
    await h.row("accounting_tax_rate", {
      id: "accounting-tax-rate-ws-a",
      workspace_id: "ws-a",
      name: "State sales tax",
      rate: 800,
      region: "New York",
      archived: false,
      created_at: "2026-10-15T09:00:00.000Z",
      updated_at: "2026-10-15T09:00:00.000Z",
    });
    await h.row("accounting_tax_rate", {
      id: "accounting-tax-rate-ws-b",
      workspace_id: "ws-b",
      name: "State sales tax",
      rate: 800,
      region: "New York",
      archived: false,
      created_at: "2026-10-15T09:00:00.000Z",
      updated_at: "2026-10-15T09:00:00.000Z",
    });
  });
  afterAll(() => h.close());

  it.each([["owner", true]])("a %s creates only with accounting.manage: %s", async (role, ok) => {
    const who = person(`u-${role}`);
    if (role !== "owner") await h.member(who, "ws-a", role);
    const attempt = call(appRouter.accounting.customers.create, valid as never, {
      context: await h.as(role === "owner" ? owner : who, "ws-a"),
    });
    if (ok) await expect(attempt).resolves.toMatchObject({ id: expect.any(String) });
    else await expect(attempt).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("refuses a signed-out caller on every procedure", async () => {
    await expect(
      call(appRouter.accounting.customers.list, {} as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.accounting.customers.get, { id: "x" } as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.accounting.customers.create, valid as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.accounting.customers.update, { id: "x" } as never, {
        context: await h.as(null),
      }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("refuses a body its schema does not accept", async () => {
    await expect(
      call(
        appRouter.accounting.customers.create,
        {
          name: "",
          email: "accounts@fernhill-bakery.example",
          contact: "Ada Brennan",
          phone: "+1 212 555 0148",
          address: "41 Mercer Street, New York, NY 10013",
          taxNumber: null,
          currency: "USD",
          terms: 14,
          notes: "Pays by card within the week.",
          archived: false,
        } as never,
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("refuses a write naming another workspace's record or person, or a missing record, and writes nothing", async () => {
    const count = async () =>
      (await h.pg.query<{ n: number }>('select count(*)::int as n from "accounting_customer"'))
        .rows[0]!.n;
    const before = await count();
    await expect(
      call(
        appRouter.accounting.customers.create,
        { ...valid, taxRate: "accounting-tax-rate-ws-b" } as never,
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({ code: "CONFLICT", message: "foreign-key" });
    await expect(
      call(
        appRouter.accounting.customers.create,
        { ...valid, taxRate: "missing-record" } as never,
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({ code: "CONFLICT", message: "foreign-key" });
    expect(await count()).toBe(before);
    const mine = (await call(appRouter.accounting.customers.create, valid as never, {
      context: await h.as(owner, "ws-a"),
    })) as unknown as Record<string, unknown>;
    await expect(
      call(
        appRouter.accounting.customers.update,
        { id: mine.id, taxRate: "accounting-tax-rate-ws-b" } as never,
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({ code: "CONFLICT", message: "foreign-key" });
    await expect(
      call(
        appRouter.accounting.customers.update,
        { id: mine.id, taxRate: "missing-record" } as never,
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({ code: "CONFLICT", message: "foreign-key" });
    const [stored] = (
      await h.pg.query<Record<string, unknown>>(
        'select * from "accounting_customer" where id = $1',
        [mine.id],
      )
    ).rows;
    expect(stored?.["tax_rate_id"]).toBe(mine["taxRate"]);
  });

  it("keeps another workspace's rows out of reach", async () => {
    const made = (await call(appRouter.accounting.customers.create, theirs as never, {
      context: await h.as(other, "ws-b"),
    })) as { id: string };
    const mine = (await call(appRouter.accounting.customers.list, {} as never, {
      context: await h.as(owner, "ws-a"),
    })) as { rows: { id: string }[] };
    expect(mine.rows.map((r) => r.id)).not.toContain(made.id);
    await expect(
      call(appRouter.accounting.customers.get, { id: made.id } as never, {
        context: await h.as(owner, "ws-a"),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      call(appRouter.accounting.customers.update, { id: made.id, name: "Changed" } as never, {
        context: await h.as(owner, "ws-a"),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
