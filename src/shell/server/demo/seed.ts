import type { PGlite, Transaction } from "@electric-sql/pglite";
import { hashPassword } from "better-auth/crypto";
import { RICH_TEXT_COLUMNS, sanitizeStoredRichText } from "../../../generated/rich-text";
import { DEMO_PEOPLE, SEED_LINKS, SEED_ROWS } from "../../../../seed/demo";
import { buildSeedSchema } from "./sessions";

/** Demo people sign in through the demo panel; the password never leaves the server. */
export const DEMO_PASSWORD = "demo-password-not-secret";

async function insertRows(db: Transaction, table: string, rows: Record<string, unknown>[]) {
  // Fixtures come from the app's definition, so their rich text passes the same sanitiser as a write.
  const richText = RICH_TEXT_COLUMNS[table] ?? [];
  for (const given of rows) {
    const row = { ...given };
    for (const col of richText)
      if (typeof row[col] === "string") row[col] = sanitizeStoredRichText(row[col]);
    const cols = Object.keys(row);
    await db.query(
      `insert into "${table}" (${cols.map((c) => `"${c}"`).join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")})`,
      Object.values(row),
    );
  }
}

export async function buildSeed(db: PGlite, migrations: string[]) {
  const hash = await hashPassword(DEMO_PASSWORD);
  await buildSeedSchema(db, migrations, async (tx) => {
    for (const [table, rows] of Object.entries(SEED_ROWS)) {
      await insertRows(tx, table, rows);
      if (table === "user") {
        await insertRows(
          tx,
          "account",
          DEMO_PEOPLE.map((p) => ({
            id: `account-${p.id}`,
            account_id: p.id,
            provider_id: "credential",
            user_id: p.id,
            password: hash,
            created_at: rows.find((r) => r.id === p.id)!.created_at,
            updated_at: rows.find((r) => r.id === p.id)!.created_at,
          })),
        );
      }
    }
    // A reference no table order could hold went in as null; every row it names exists now.
    for (const link of SEED_LINKS) {
      const cols = Object.keys(link.set);
      await tx.query(
        `update "${link.table}" set ${cols.map((c, i) => `"${c}" = $${i + 2}`).join(", ")} where id = $1`,
        [link.id, ...Object.values(link.set)],
      );
    }
  });
}
