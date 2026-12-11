import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_NOW } from "../../../generated/config";
import * as schema from "../../../server/db/schema";
import { createAdapters } from "../../../shell/server/adapters";
import { memoryStore } from "../../../shell/server/files";
import { systemAccess } from "../../../shell/server/jobs";
import {
  createRuntimeContext,
  type ModeServices,
  type RuntimeContext,
  type SignedInUser,
} from "../../../shell/server/runtime";
import { estimates_pdf, invoices_pdf } from "./pdf";

// The invoice and estimate PDFs on the app's migrated database: built from the stored records, kept in the
// workspace's files for members who may read invoices, and refused for another workspace's document.

const WS = "ws-pdf";
const AT = "2026-11-01T09:00:00.000Z";
const stamps = { workspace_id: WS, created_at: AT, updated_at: AT };
const figures = {
  discount_kind: "none",
  discount_value: 0,
  subtotal: 120000,
  discount_total: 0,
  tax_total: 0,
  total: 120000,
};

const latin1 = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join("");

describe("invoices' PDFs", () => {
  let pg: PGlite;
  const files = memoryStore(1024 * 1024);
  let rt: RuntimeContext & { user: SignedInUser };
  const row = async (table: string, values: Record<string, unknown>) => {
    const columns = Object.keys(values);
    await pg.query(
      `insert into "${table}" (${columns.map((c) => `"${c}"`).join(", ")}) values (${columns.map((_, i) => `$${i + 1}`).join(", ")})`,
      Object.values(values),
    );
  };

  beforeAll(async () => {
    pg = await PGlite.create();
    const dir = fileURLToPath(new URL("../../../../migrations/", import.meta.url));
    for (const f of readdirSync(dir)
      .filter((n) => n.endsWith(".sql"))
      .sort())
      for (const stmt of readFileSync(dir + f, "utf8").split("--> statement-breakpoint"))
        await pg.exec(stmt);
    const db = drizzle(pg, { schema });
    let n = 0;
    const newId = (prefix: string) => `${prefix}-t${++n}`;
    const services: ModeServices = {
      mode: "production",
      db,
      now: () => new Date(DEMO_NOW),
      newId,
      push: { publish: async () => {}, subscribe: async function* () {} },
      adapters: createAdapters("production", db, {}, newId),
      files,
    };
    const user = { id: "u-pdf", name: "Ana", email: "ana@pdf.example" };
    rt = createRuntimeContext(
      services,
      { workspaceId: WS, demoSessionId: null },
      user,
      systemAccess(WS),
      "test",
    ) as RuntimeContext & { user: SignedInUser };
    await db.insert(schema.user).values({
      ...user,
      emailVerified: true,
      image: null,
      createdAt: new Date(AT),
      updatedAt: new Date(AT),
    });
    for (const id of [WS, "ws-other"])
      await row("shell_workspace", {
        id,
        name: id === WS ? "Northwind Studio" : "Other",
        slug: id,
        created_at: AT,
        updated_at: AT,
      });
    await row("accounting_customer", {
      ...stamps,
      workspace_id: "ws-other",
      id: "c-other",
      name: "Other customer",
      email: "accounts@other.example",
      currency: "USD",
      terms: 14,
      archived: false,
    });
    await row("accounting_customer", {
      ...stamps,
      id: "c-1",
      name: "Fernhill Bakery",
      email: "accounts@fernhill.example",
      contact: "Ada Brennan",
      currency: "USD",
      terms: 14,
      archived: false,
    });
    await row("invoices_invoice", {
      ...stamps,
      ...figures,
      id: "inv-1",
      number: "INV-1044",
      title: "Brand identity",
      customer_id: "c-1",
      currency: "USD",
      status: "sent",
      issued_at: AT,
      due_at: "2026-11-15T09:00:00.000Z",
      paid: 20000,
      credited: 0,
      balance: 100000,
      aging: "notDue",
      reminders: 0,
      late_fee: false,
    });
    await row("invoices_invoice", {
      ...stamps,
      ...figures,
      workspace_id: "ws-other",
      id: "inv-other",
      title: "Not yours",
      customer_id: "c-other",
      currency: "USD",
      status: "draft",
      paid: 0,
      credited: 0,
      balance: 0,
      aging: "notDue",
      reminders: 0,
      late_fee: false,
    });
    await row("invoices_estimate", {
      ...stamps,
      ...figures,
      id: "est-1",
      number: "EST-0007",
      title: "Website refresh",
      customer_id: "c-1",
      currency: "USD",
      status: "sent",
      issued_at: AT,
      valid_until: "2026-12-01T09:00:00.000Z",
    });
    const line = {
      ...stamps,
      quantity: "2",
      unit_price: 60000,
      discount_bps: 0,
      tax_bps: 0,
      amount: 120000,
      tax: 0,
    };
    await row("invoices_line", {
      ...line,
      id: "l-1",
      invoice_id: "inv-1",
      kind: "item",
      description: "Logo design",
      position: 1,
    });
    await row("invoices_line", {
      ...line,
      id: "l-2",
      invoice_id: "inv-1",
      kind: "lateFee",
      description: null,
      position: 2,
    });
    await row("invoices_line", {
      ...line,
      id: "l-3",
      estimate_id: "est-1",
      kind: "item",
      description: "Page templates",
      position: 1,
    });
  });
  afterAll(() => pg.close());

  it("stores the invoice as a PDF named by its number, for members who may read invoices", async () => {
    const file = await invoices_pdf(rt, { id: "inv-1" });
    expect(file).toMatchObject({
      name: "INV-1044.pdf",
      type: "application/pdf",
    });
    expect(file.href).toContain(file.key);
    const stored = await pg.query<{ permission: string; workspace_id: string }>(
      'select permission, workspace_id from "shell_file" where key = $1',
      [file.key],
    );
    expect(stored.rows).toEqual([{ permission: "accounting.read", workspace_id: WS }]);
    const text = latin1((await files.get(file.key))!);
    expect(text.startsWith("%PDF-")).toBe(true);
    for (const word of [
      "Invoice",
      "INV-1044",
      "Northwind Studio",
      "Fernhill Bakery",
      "Logo design",
      "Late fee",
      "Paid",
      "Balance",
    ])
      expect(text).toContain(`(${word}`);
  });

  it("stores the estimate with the day it is valid until and no balance", async () => {
    const file = await estimates_pdf(rt, { id: "est-1" });
    expect(file.name).toBe("EST-0007.pdf");
    const text = latin1((await files.get(file.key))!);
    for (const word of ["Estimate", "Valid until", "Page templates"])
      expect(text).toContain(`(${word}`);
    expect(text).not.toContain("(Balance");
  });

  it("refuses another workspace's invoice and stores nothing", async () => {
    const count = async () =>
      (await pg.query<{ n: number }>('select count(*)::int as n from "shell_file"')).rows[0]!.n;
    const before = await count();
    await expect(invoices_pdf(rt, { id: "inv-other" })).rejects.toMatchObject({
      message: "not-found",
    });
    expect(await count()).toBe(before);
  });
});
