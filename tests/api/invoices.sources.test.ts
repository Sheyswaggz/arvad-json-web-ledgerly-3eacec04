// Generated: the fast tier's checks of invoices's source procedures; regenerate instead of editing.
import { call } from "@orpc/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appRouter } from "../../src/generated/router";
import { createHarness, person } from "./harness";

const owner = person("u-owner");
const other = person("u-other");
/** Another member of ws-a: a person field naming them does not name the signed-in person. */
const mate = person("u-mate");

describe("invoices.invoices.all", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const valid = {
    title: "Brand identity, final payment",
    customer: "accounting-customer-ws-a",
    currency: "USD",
    issuedAt: "2026-05-18T09:30:00.000Z",
    dueAt: "2026-07-02T23:59:00.000Z",
    discountKind: "none",
    discountValue: 0,
    notes: "Thank you. Bank details are on the second page of the agreement.",
  };
  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(mate, "ws-a", "owner");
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

  it.each([["owner", true]])("a %s reads only with accounting.read: %s", async (role, ok) => {
    const who = role === "owner" ? owner : person(`u-${role}`);
    if (role !== "owner") await h.member(who, "ws-a", role);
    const attempt = call(
      appRouter.invoices.sources.invoices.all.list,
      { selector: "all" } as never,
      { context: await h.as(who, "ws-a") },
    );
    if (ok) await expect(attempt).resolves.toBeDefined();
    else await expect(attempt).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("keeps another workspace's rows out of reach", async () => {
    const made = (await call(
      appRouter.invoices.invoices.create,
      {
        title: "Brand identity, final payment",
        customer: "accounting-customer-ws-b",
        currency: "USD",
        issuedAt: "2026-05-18T09:30:00.000Z",
        dueAt: "2026-07-02T23:59:00.000Z",
        discountKind: "none",
        discountValue: 0,
        notes: "Thank you. Bank details are on the second page of the agreement.",
      } as never,
      { context: await h.as(other, "ws-b") },
    )) as { id: string };
    const page = (await call(
      appRouter.invoices.sources.invoices.all.list,
      { selector: "all" } as never,
      { context: await h.as(owner, "ws-a") },
    )) as unknown as { rows: { id: string }[] };
    expect(page.rows.map((r) => r.id)).not.toContain(made.id);
  });

  it("reads customer as the record it names, with its title", async () => {
    const as = { context: await h.as(owner, "ws-a") };
    const made = (await call(appRouter.invoices.invoices.create, { ...valid } as never, as)) as {
      id: string;
    };
    const page = (await call(
      appRouter.invoices.sources.invoices.all.list,
      { selector: "all" } as never,
      as,
    )) as unknown as { rows: Record<string, unknown>[] };
    expect(page.rows.find((r) => r.id === made.id)?.["customer"]).toEqual({
      id: valid["customer"],
      title: expect.any(String),
    });
  });
});

describe("invoices.invoices.byStatus", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(mate, "ws-a", "owner");
    await h.member(other, "ws-b", "owner");
  });
  afterAll(() => h.close());

  it("answers a value per group, every declared group first", async () => {
    const answer = (await call(appRouter.invoices.sources.invoices.byStatus, undefined as never, {
      context: await h.as(owner, "ws-a"),
    })) as unknown as { breakdown?: { key: string | null }[] };
    expect(answer.breakdown?.slice(0, 5).map((g) => g.key)).toEqual([
      "draft",
      "sent",
      "partial",
      "overdue",
      "paid",
    ]);
  });
});

describe("invoices.estimates.all", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const valid = {
    title: "Website design, phase one",
    customer: "accounting-customer-ws-a",
    currency: "USD",
    issuedAt: "2026-06-27T14:00:00.000Z",
    validUntil: "2026-07-27T23:59:00.000Z",
    discountKind: "none",
    discountValue: 0,
    notes: null,
  };
  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(mate, "ws-a", "owner");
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

  it.each([["owner", true]])("a %s reads only with accounting.read: %s", async (role, ok) => {
    const who = role === "owner" ? owner : person(`u-${role}`);
    if (role !== "owner") await h.member(who, "ws-a", role);
    const attempt = call(
      appRouter.invoices.sources.estimates.all.list,
      { selector: "all" } as never,
      { context: await h.as(who, "ws-a") },
    );
    if (ok) await expect(attempt).resolves.toBeDefined();
    else await expect(attempt).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("keeps another workspace's rows out of reach", async () => {
    const made = (await call(
      appRouter.invoices.estimates.create,
      {
        title: "Website design, phase one",
        customer: "accounting-customer-ws-b",
        currency: "USD",
        issuedAt: "2026-06-27T14:00:00.000Z",
        validUntil: "2026-07-27T23:59:00.000Z",
        discountKind: "none",
        discountValue: 0,
        notes: null,
      } as never,
      { context: await h.as(other, "ws-b") },
    )) as { id: string };
    const page = (await call(
      appRouter.invoices.sources.estimates.all.list,
      { selector: "all" } as never,
      { context: await h.as(owner, "ws-a") },
    )) as unknown as { rows: { id: string }[] };
    expect(page.rows.map((r) => r.id)).not.toContain(made.id);
  });

  it("reads customer as the record it names, with its title", async () => {
    const as = { context: await h.as(owner, "ws-a") };
    const made = (await call(appRouter.invoices.estimates.create, { ...valid } as never, as)) as {
      id: string;
    };
    const page = (await call(
      appRouter.invoices.sources.estimates.all.list,
      { selector: "all" } as never,
      as,
    )) as unknown as { rows: Record<string, unknown>[] };
    expect(page.rows.find((r) => r.id === made.id)?.["customer"]).toEqual({
      id: valid["customer"],
      title: expect.any(String),
    });
  });
});
