import { readMigrationFiles } from "drizzle-orm/migrator";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** One connection's queries, one statement each: a pg client, or PGlite in a test. */
export interface SqlSession {
  query(text: string, params?: unknown[]): Promise<{ rows: unknown[] }>;
}

/** migrations/data/_journal.json, as the compiler writes it. */
export interface DataJournal {
  /** The engine that compiled the app. */
  engine: string;
  /** In run order; each runs after the DDL migration its `after` tags. */
  steps: { id: string; engine: string; after: string }[];
}

/** What one run did: DDL migrations applied, and the data steps recorded (`ran` is false on a new database). */
export interface MigrationRun {
  ddl: number;
  steps: { id: string; ran: boolean }[];
}

const BREAKPOINT = "--> statement-breakpoint";

const versionOf = (v: string) => v.split(".").map(Number);
/** Whether engine version `a` is newer than `b`. */
const newer = (a: string, b: string) => {
  const [x, y] = [versionOf(a), versionOf(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i]! > y[i]!;
  return false;
};

function readDataJournal(folder: string): DataJournal | null {
  const file = join(folder, "data", "_journal.json");
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as DataJournal) : null;
}

const statements = (sql: string) => sql.split(BREAKPOINT).filter((s) => s.trim());

/**
 * Applies the DDL migrations and the engine's data steps in one transaction, so a failure leaves the database as
 * it was and a retry starts over. Each data step runs once, right after the DDL migration it was written against,
 * and is recorded in shell_data_step beside drizzle's own record of the DDL. A database with no DDL applied yet
 * holds no rows an older engine wrote: its steps are recorded without running. A database that has a migration or
 * step this build does not know, or a step from a newer engine, is refused before anything changes. The caller
 * holds the advisory lock.
 */
export async function applyMigrations(db: SqlSession, folder: string): Promise<MigrationRun> {
  const journal = JSON.parse(readFileSync(join(folder, "meta", "_journal.json"), "utf8")) as {
    entries: { tag: string; when: number }[];
  };
  const ddl = readMigrationFiles({ migrationsFolder: folder });
  const data = readDataJournal(folder) ?? { engine: "0.0.0", steps: [] };
  const tags = new Set(journal.entries.map((e) => e.tag));
  for (const s of data.steps)
    if (!tags.has(s.after))
      throw new Error(`data step ${s.id} runs after ${s.after}, which this build does not have`);
  const stepSql = new Map(
    data.steps.map((s) => [s.id, readFileSync(join(folder, "data", `${s.id}.sql`), "utf8")]),
  );

  await db.query("begin");
  try {
    await db.query('create schema if not exists "drizzle"');
    await db.query(
      'create table if not exists "drizzle"."__drizzle_migrations" (id serial primary key, hash text not null, created_at bigint)',
    );
    await db.query(
      "create table if not exists shell_data_step (id text primary key, engine text not null, ran boolean not null, applied_at timestamptz not null)",
    );
    const last = (
      (await db.query('select max(created_at)::text as at from "drizzle"."__drizzle_migrations"'))
        .rows[0] as {
        at: string | null;
      }
    ).at;
    const lastApplied = last === null ? null : Number(last);
    const newest = Math.max(0, ...journal.entries.map((e) => e.when));
    if (lastApplied !== null && lastApplied > newest)
      throw new Error(
        `The database is newer than this build (migration ${lastApplied}, this build's newest is ${newest}); deploy the newer build.`,
      );
    const applied = (await db.query("select id, engine from shell_data_step")).rows as {
      id: string;
      engine: string;
    }[];
    const known = new Set(data.steps.map((s) => s.id));
    for (const a of applied)
      if (!known.has(a.id) || newer(a.engine, data.engine))
        throw new Error(
          `The database is newer than this build (data step ${a.id} from engine ${a.engine}, this build's engine is ${data.engine}); deploy the newer build.`,
        );
    const done = new Set(applied.map((a) => a.id));
    const fresh = lastApplied === null;
    const run: MigrationRun = { ddl: 0, steps: [] };
    for (const [i, entry] of journal.entries.entries()) {
      const migration = ddl[i]!;
      if (fresh || migration.folderMillis > lastApplied) {
        for (const stmt of statements(migration.sql.join(BREAKPOINT))) await db.query(stmt);
        await db.query(
          'insert into "drizzle"."__drizzle_migrations" (hash, created_at) values ($1, $2)',
          [migration.hash, migration.folderMillis],
        );
        run.ddl++;
      }
      for (const step of data.steps.filter((s) => s.after === entry.tag && !done.has(s.id))) {
        if (!fresh) for (const stmt of statements(stepSql.get(step.id)!)) await db.query(stmt);
        await db.query(
          "insert into shell_data_step (id, engine, ran, applied_at) values ($1, $2, $3, now())",
          [step.id, step.engine, !fresh],
        );
        run.steps.push({ id: step.id, ran: !fresh });
      }
    }
    await db.query("commit");
    return run;
  } catch (e) {
    await db.query("rollback").catch(() => undefined);
    throw e;
  }
}
