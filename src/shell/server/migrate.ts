import { fileURLToPath } from "node:url";
import pg from "pg";
import { getConstructionPlans, getMigrationPlans } from "pg-boss";
import { applyMigrations } from "./apply-migrations";
import { installedPgBossVersion, PGBOSS_SCHEMA, pgBossSchemaVersion } from "./schema-check";

/** Migrating needs the database only: no auth secret, no adapter keys. */
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("npm run migrate needs DATABASE_URL");
const pool = new pg.Pool({ connectionString: databaseUrl });
const client = await pool.connect();
try {
  // One lock for the app's tables, its data steps and the job queue's, so two instances starting a deploy migrate one at a time.
  await client.query("select pg_advisory_lock(727274)");
  const run = await applyMigrations(
    client,
    fileURLToPath(new URL("../../migrations", import.meta.url)),
  );
  const wanted = pgBossSchemaVersion();
  const installed = await installedPgBossVersion(client);
  if (installed === null) await client.query(getConstructionPlans(PGBOSS_SCHEMA));
  else if (installed < wanted) await client.query(getMigrationPlans(PGBOSS_SCHEMA, installed));
  else if (installed > wanted)
    throw new Error(
      `The job queue schema (pg-boss schema ${installed}) is newer than this build's (${wanted}); deploy the newer build.`,
    );
  for (const s of run.steps)
    console.log(`data step ${s.id} ${s.ran ? "ran" : "recorded (new database)"}`);
  console.log(`migrations applied (${run.ddl} new)`);
} finally {
  await client.query("select pg_advisory_unlock(727274)");
  client.release();
  await pool.end();
}
