// Generated: the fast tier's API checks for accounting's payment; regenerate instead of editing.
import { call } from "@orpc/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appRouter } from "../../src/generated/router";
import { createHarness, person } from "./harness";

const valid = {
  customer: "accounting-customer-ws-a",
  amount: 300000,
  currency: "USD",
  method: "bankTransfer",
  receivedAt: "2026-06-07T11:20:00.000Z",
  reference: "MLLP-88213",
};
const theirs = {
  customer: "accounting-customer-ws-b",
  amount: 300000,
  currency: "USD",
  method: "bankTransfer",
  receivedAt: "2026-06-07T11:20:00.000Z",
  reference: "MLLP-88213",
};

describe("accounting.payment", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const owner = person("u-owner");
  const other = person("u-other");
  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(other, "ws-b", "owner");
    await h.row("accounting_customer", {
      id: "accounting-customer-ws-a",
      workspace_id: "ws-a",
      name: "Fernhill Bakery",
      email: "accounts@fernhill-bakery.example",
      contact: "Ada Brennan",
      phone: "+1 212 555 0148",
      address: "41 Mercer Street, New York, NY 10013",
      tax_number: null,
      currency: "USD",
      terms: 14,
      tax_rate_id: null,
      notes: "Pays by card within the week.",
      archived: false,
      created_at: "2026-10-15T09:00:00.000Z",
      updated_at: "2026-10-15T09:00:00.000Z",
    });
    await h.row("accounting_customer", {
      id: "accounting-customer-ws-b",
      workspace_id: "ws-b",
      name: "Fernhill Bakery",
      email: "accounts@fernhill-bakery.example",
      contact: "Ada Brennan",
      phone: "+1 212 555 0148",
      address: "41 Mercer Street, New York, NY 10013",
      tax_number: null,
      currency: "USD",
      terms: 14,
      tax_rate_id: null,
      notes: "Pays by card within the week.",
      archived: false,
      created_at: "2026-10-15T09:00:00.000Z",
      updated_at: "2026-10-15T09:00:00.000Z",
    });
  });
  afterAll(() => h.close());

  it.each([["owner", true]])("a %s creates only with accounting.manage: %s", async (role, ok) => {
    const who = person(`u-${role}`);
    if (role !== "owner") await h.member(who, "ws-a", role);
    const attempt = call(appRouter.accounting.payments.create, valid as never, {
      context: await h.as(role === "owner" ? owner : who, "ws-a"),
    });
    if (ok) await expect(attempt).resolves.toMatchObject({ id: expect.any(String) });
    else await expect(attempt).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("refuses a signed-out caller on every procedure", async () => {
    await expect(
      call(appRouter.accounting.payments.list, {} as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.accounting.payments.get, { id: "x" } as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.accounting.payments.create, valid as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("refuses a body its schema does not accept", async () => {
    await expect(
      call(
        appRouter.accounting.payments.create,
        {
          customer: "accounting-customer-ws-a",
          amount: 300000,
          currency: "",
          method: "bankTransfer",
          receivedAt: "2026-06-07T11:20:00.000Z",
          reference: "MLLP-88213",
        } as never,
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("refuses a write naming another workspace's record or person, or a missing record, and writes nothing", async () => {
    const count = async () =>
      (await h.pg.query<{ n: number }>('select count(*)::int as n from "accounting_payment"'))
        .rows[0]!.n;
    const before = await count();
    await expect(
      call(
        appRouter.accounting.payments.create,
        { ...valid, customer: "accounting-customer-ws-b" } as never,
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({ code: "CONFLICT", message: "foreign-key" });
    await expect(
      call(
        appRouter.accounting.payments.create,
        { ...valid, customer: "missing-record" } as never,
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({ code: "CONFLICT", message: "foreign-key" });
    expect(await count()).toBe(before);
  });

  it("keeps another workspace's rows out of reach", async () => {
    const made = (await call(appRouter.accounting.payments.create, theirs as never, {
      context: await h.as(other, "ws-b"),
    })) as { id: string };
    const mine = (await call(appRouter.accounting.payments.list, {} as never, {
      context: await h.as(owner, "ws-a"),
    })) as { rows: { id: string }[] };
    expect(mine.rows.map((r) => r.id)).not.toContain(made.id);
    await expect(
      call(appRouter.accounting.payments.get, { id: made.id } as never, {
        context: await h.as(owner, "ws-a"),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
