// Generated: invoices.drafted when invoices.invoices.create succeeds; regenerate instead of editing.
import { call } from "@orpc/server";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { appRouter } from "../../src/generated/router";
import * as schema from "../../src/server/db/schema";
import { createHarness, person } from "./harness";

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
const KIND = "invoices.drafted";
const CHANNELS = ["inApp", "email"];

describe("invoices.drafted on invoices.invoices.create", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const owner = person("u-owner");
  const people = [owner, person("u-mate")];
  const inbox = (userId: string) =>
    h.db
      .select()
      .from(schema.shellNotification)
      .where(
        and(eq(schema.shellNotification.userId, userId), eq(schema.shellNotification.kind, KIND)),
      );
  const mailed = () =>
    h.db
      .select()
      .from(schema.shellOutbox)
      .where(eq(schema.shellOutbox.kind, `notification.${KIND}`));
  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(person("u-mate"), "ws-a", "owner");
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
    // Every channel on for everyone, so the test reads who is reached rather than the kind's default.
    for (const p of people)
      for (const channel of CHANNELS)
        await h.db.insert(schema.shellPreference).values({
          workspaceId: "ws-a",
          userId: p.id,
          key: `notify.${KIND}.${channel}`,
          value: true,
          updatedAt: h.services.now(),
        });
  }, 60_000);
  afterAll(() => h.close());

  it("reaches the workspace's admins, never the person who made the change", async () => {
    const made = (await call(appRouter.invoices.invoices.create, valid as never, {
      context: await h.as(owner, "ws-a"),
    })) as { id: string };
    const expected = ["u-mate"];
    for (const p of people) {
      const rows = await inbox(p.id);
      expect(rows.length, p.id).toBe(expected.includes(p.id) ? 1 : 0);
      if (rows[0])
        expect(rows[0]).toMatchObject({ workspaceId: "ws-a", target: made.id, readAt: null });
    }
    await vi.waitFor(async () =>
      expect((await mailed()).map((m) => m.recipient).sort()).toEqual(
        expected.map((id) => `${id}@example.com`).sort(),
      ),
    );
  });
});
