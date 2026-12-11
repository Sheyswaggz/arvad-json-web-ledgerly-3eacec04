import { drizzle } from "drizzle-orm/node-postgres";
import { randomUUID } from "node:crypto";
import { asc } from "drizzle-orm";
import pg from "pg";
import { PgBoss } from "pg-boss";
import * as schema from "../../server/db/schema";
import { AUTH } from "../../generated/config";
import { invitedEmail } from "../facets/invites/server/sign-up";
import { createAuth } from "./auth";
import { createOwnWorkspace } from "./own-workspace";
import { diskStore } from "./files";
import { beforeAccountDeletion } from "./account-deletion";
import { modeSecret, type ServerEnv } from "./env";
import { createAdapters } from "./adapters";
import { liveAdapters } from "./adapters-live";
import { createModeApp } from "./http";
import { assertInboundContract, createInboundApp, INBOUND_HOOKS } from "./inbound";
import { JOB_HANDLERS } from "../../generated/jobs";
import { startJobs } from "./jobs";
import { setRateMultiplier } from "./rates";
import type { ModeServices } from "./runtime";
import { createPostgresPush } from "./push";
import { assertMigrated, PGBOSS_SCHEMA } from "./schema-check";
import { mayCreateUser } from "./sign-up-policy";

/**
 * `migrationsDir`: the app's migrations folder, which the start check compares the database with; `draining`:
 * true once the process is stopping, which the inbound listener's readiness reports.
 */
export async function createProductionApp(
  env: ServerEnv,
  migrationsDir: string,
  draining: () => boolean = () => false,
) {
  setRateMultiplier(env.rateLimitMultiplier);
  const pool = new pg.Pool({ connectionString: env.databaseUrl! });
  const checkedOut = new Set<pg.PoolClient>();
  pool.on("acquire", (client) => checkedOut.add(client));
  pool.on("release", (_error, client) => checkedOut.delete(client));
  await assertMigrated(pool, migrationsDir);
  const db = drizzle(pool, { schema });
  const push = await createPostgresPush(pool);
  const newId = (prefix: string) => `${prefix}-${randomUUID()}`;
  const services: ModeServices = {
    mode: "production" as const,
    push,
    db,
    now: () => new Date(),
    newId,
    adapters: createAdapters("production", db, liveAdapters(env), newId),
  };
  const auth = createAuth({
    db,
    mode: "production",
    secret: modeSecret(env.authSecret, "production"),
    origin: env.origin,
    rateLimitMultiplier: env.rateLimitMultiplier,
    mayCreateUser: (email) => mayCreateUser(db, email, new Date()),
    // Someone who signed up on their own owns a new workspace; an invited person joins the inviter's instead.
    afterUserCreated: async (user) => {
      if (AUTH.signUp === "public" && !(await invitedEmail(db, user.email, new Date())))
        await createOwnWorkspace(db, user, new Date());
    },
    oauth: env.adapters.oauth,
    beforeDeleteUser:
      AUTH.signUp === "off" ? undefined : (userId) => beforeAccountDeletion(db, userId),
    sendAuthEmail: (m) =>
      services.adapters.send(
        {
          adapter: "email",
          kind: m.kind,
          recipient: m.to,
          payload: { subject: m.subject, text: m.text, path: m.path },
          redact: true,
        },
        { workspaceId: null, now: services.now() },
      ),
  });
  const checks = {
    database: async () => void (await pool.query("select 1")),
    migrations: () => assertMigrated(pool, migrationsDir),
  };
  // The provider's signing secret rotates as a HOOK_* variable does: several secrets separated by spaces.
  const secrets: Readonly<Record<string, readonly string[]>> = {
    ...env.hookSecrets,
    ...(env.adapters.stripe
      ? { STRIPE_WEBHOOK_SECRET: env.adapters.stripe.webhookSecret.trim().split(/\s+/) }
      : {}),
  };
  // Built before the job runners start, so a webhook or secret that breaks the contract stops the start cleanly.
  assertInboundContract(INBOUND_HOOKS, secrets);
  const inbound = env.inbound
    ? createInboundApp(services, INBOUND_HOOKS, { env, secrets, checks, draining })
    : null;
  if (!inbound && INBOUND_HOOKS.some((h) => secrets[h.signature.secretEnv]))
    console.warn(
      "inbound webhooks have secrets but INBOUND_PORT is unset, so no listener takes them",
    );
  // Jobs run on the shared database in every workspace; several instances share one schedule through pg-boss,
  // whose schema `npm run migrate` owns, so a starting server never creates or upgrades it.
  const boss = new PgBoss({
    connectionString: env.databaseUrl!,
    schema: PGBOSS_SCHEMA,
    migrate: false,
  });
  boss.on("error", (e: Error) => console.error("jobs:", e.message));
  await boss.start();
  await startJobs(
    boss,
    services,
    JOB_HANDLERS,
    async () =>
      (
        await db
          .select({ id: schema.shellWorkspace.id })
          .from(schema.shellWorkspace)
          .orderBy(asc(schema.shellWorkspace.id))
      ).map((w) => ({
        workspaceId: w.id,
        demoSessionId: null,
        enter: (fn) => fn(),
      })),
    (data) => ({
      workspaceId: data.workspaceId,
      demoSessionId: null,
      enter: (fn) => fn(),
    }),
  );
  services.enqueue = (queue, data) => boss.send(queue, data);
  const providers = AUTH.oauth.filter(
    (p) => env.adapters.oauth[p as keyof typeof env.adapters.oauth],
  );
  return {
    app: createModeApp(services, auth, diskStore(env.storageDir), providers),
    /** The inbound listener's app; null when INBOUND_PORT is unset. */
    inbound,
    db,
    /** What readiness checks: the database answers, and holds this build's migrations and job queue schema. */
    checks,
    /**
     * Stops the background work: the outbox sweep's timer, and pg-boss, which stops fetching jobs, waits up to
     * `timeoutMs` for running ones and closes its own connections.
     */
    stopJobs: async (timeoutMs: number) => {
      services.adapters.stop();
      await boss.stop({ graceful: true, timeout: timeoutMs });
    },
    /** Ends the pool once no request or job uses it. */
    close: async () => {
      const ended = pool.end();
      // Once requests and jobs are done, the one client still out is the push hub's LISTEN connection, which it
      // keeps for the process's life; ending it lets the pool finish.
      // A pool's client is a pg.Client; its type hides end() so callers release instead, which the hub does itself.
      for (const client of checkedOut)
        void (client as unknown as pg.Client).end().catch(() => undefined);
      await ended;
    },
  };
}
