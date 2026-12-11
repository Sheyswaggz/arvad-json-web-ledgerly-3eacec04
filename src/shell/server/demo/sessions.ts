import type { PGlite, Transaction } from "@electric-sql/pglite";

export const SEED_SCHEMA = "demo_seed";

export function schemaOf(sessionId: string): string {
  if (!/^[a-z0-9]{16}$/.test(sessionId)) throw new Error("invalid demo session id");
  return `demo_${sessionId}`;
}

/**
 * Every multi-statement change goes through `pg.transaction()`: PGlite holds other callers' queries
 * until it ends, while a raw `begin` lets them run inside it (pg-boss polls on the same connection).
 */
async function runMigrations(tx: Transaction, schema: string, migrations: string[]) {
  await tx.exec(`create schema "${schema}"; set local search_path to "${schema}";`);
  for (const sql of migrations)
    for (const stmt of sql.split("--> statement-breakpoint")) await tx.exec(stmt);
}

export async function buildSeedSchema(
  db: PGlite,
  migrations: string[],
  fill: (tx: Transaction) => Promise<void>,
) {
  await db.transaction(async (tx) => {
    await runMigrations(tx, SEED_SCHEMA, migrations);
    await fill(tx);
  });
}

/** A session's own copy of the seed: the same DDL, then every seed table's rows; a Reset replaces it in one transaction. */
export async function copySeed(db: PGlite, schema: string, migrations: string[], replace = false) {
  await db.transaction(async (tx) => {
    if (replace) await tx.exec(`drop schema if exists "${schema}" cascade`);
    await runMigrations(tx, schema, migrations);
    await tx.exec("set local session_replication_role = replica");
    const { rows } = await tx.query<{ t: string }>(
      "select tablename as t from pg_tables where schemaname = $1 order by tablename",
      [SEED_SCHEMA],
    );
    for (const { t } of rows)
      await tx.exec(`insert into "${schema}"."${t}" select * from "${SEED_SCHEMA}"."${t}"`);
  });
}

export async function dropSchema(db: PGlite, schema: string) {
  await db.exec(`drop schema if exists "${schema}" cascade`);
}
