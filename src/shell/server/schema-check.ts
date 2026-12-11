import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import type pg from "pg";

/** The schema pg-boss keeps its tables in; `npm run migrate` creates it, a server only checks it. */
export const PGBOSS_SCHEMA = "pgboss";

const latest = new Map<string, number>();

/**
 * The newest migration this build ships, from drizzle's journal in `migrationsDir` (its `when` is the migration's
 * order). The caller names the folder from its entry file: a bundler may put this module in a chunk elsewhere.
 */
export function latestMigration(migrationsDir: string): number {
  const known = latest.get(migrationsDir);
  if (known !== undefined) return known;
  const journal = JSON.parse(
    readFileSync(join(migrationsDir, "meta", "_journal.json"), "utf8"),
  ) as { entries: { when: number }[] };
  const newest = Math.max(0, ...journal.entries.map((e) => e.when));
  latest.set(migrationsDir, newest);
  return newest;
}

/** The pg-boss schema version the installed pg-boss runs on, from its package.json. */
export function pgBossSchemaVersion(): number {
  const pkg = createRequire(import.meta.url)("pg-boss/package.json") as {
    pgboss: { schema: number };
  };
  return pkg.pgboss.schema;
}

/** The pg-boss schema version a database holds; null when pg-boss was never installed there. */
export async function installedPgBossVersion(
  db: Pick<pg.ClientBase, "query">,
): Promise<number | null> {
  const { rows } = await db.query<{ found: string | null }>(
    "select to_regclass($1)::text as found",
    [`${PGBOSS_SCHEMA}.version`],
  );
  if (!rows[0]?.found) return null;
  const version = await db.query<{ version: number }>(
    `select max(version) as version from ${PGBOSS_SCHEMA}.version`,
  );
  return version.rows[0]?.version ?? null;
}

/**
 * Refuses to serve a database older than this build: every request touching a new column would fail, and a job
 * queue without its schema cannot start, so the server stops at start with the one command that fixes it.
 */
export async function assertMigrated(pool: pg.Pool, migrationsDir: string): Promise<void> {
  const wanted = latestMigration(migrationsDir);
  let applied = 0;
  try {
    const { rows } = await pool.query<{ at: string | null }>(
      'select max(created_at)::text as at from drizzle."__drizzle_migrations"',
    );
    applied = Number(rows[0]?.at ?? 0);
  } catch {
    // No migrations table: the database was never migrated.
  }
  if (applied < wanted)
    throw new Error(
      `The database is behind this build (migration ${applied} of ${wanted}). Run \`npm run migrate\` with this DATABASE_URL, then start again.`,
    );
  // Every data step this build ships must have run (or been recorded on a new database) before the server starts.
  const dataJournal = join(migrationsDir, "data", "_journal.json");
  const steps = existsSync(dataJournal)
    ? (JSON.parse(readFileSync(dataJournal, "utf8")) as { steps: { id: string }[] }).steps.map(
        (s) => s.id,
      )
    : [];
  if (steps.length) {
    const { rows } = await pool
      .query<{ id: string }>("select id from shell_data_step where id = any($1)", [steps])
      .catch(() => ({ rows: [] as { id: string }[] }));
    if (rows.length < steps.length)
      throw new Error(
        "The database is missing this build's data steps. Run `npm run migrate` with this DATABASE_URL, then start again.",
      );
  }
  const jobs = await installedPgBossVersion(pool);
  if (jobs !== pgBossSchemaVersion())
    throw new Error(
      `The job queue schema does not match this build (pg-boss schema ${jobs ?? "missing"} of ${pgBossSchemaVersion()}). Run \`npm run migrate\` with this DATABASE_URL, then start again.`,
    );
}
