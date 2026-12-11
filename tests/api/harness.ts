import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DEMO_NOW } from "../../src/generated/config";
import * as schema from "../../src/server/db/schema";
import { resolveAccess } from "../../src/shell/server/access";
import { createAdapters } from "../../src/shell/server/adapters";
import type { ShellContext } from "../../src/shell/server/orpc";
import type { PushHub } from "../../src/shell/server/push";
import {
  createRuntimeContext,
  type ModeServices,
  type SignedInUser,
} from "../../src/shell/server/runtime";

/**
 * The per-test timeout of the shell's tests that migrate a database or serve HTTP: under a full parallel run their
 * setup alone has taken 5 to 12 s, past vitest's 5 s default. A hung test still fails well inside the 60 s hook
 * timeout.
 */
export const LOADED_TEST_TIMEOUT_MS = 30_000;

/** A database with the app's migrations, people in workspaces, and the app's own RuntimeContext for any caller. */
export async function createHarness() {
  const pg = await PGlite.create();
  const dir = fileURLToPath(new URL("../../migrations/", import.meta.url));
  for (const f of readdirSync(dir)
    .filter((n) => n.endsWith(".sql"))
    .sort())
    for (const stmt of readFileSync(dir + f, "utf8").split("--> statement-breakpoint"))
      await pg.exec(stmt);
  const published: string[] = [];
  const push: PushHub = {
    publish: async (_scope, topic) => void published.push(topic),
    subscribe: async function* () {},
  };
  let n = 0;
  const db = drizzle(pg, { schema });
  const now = () => new Date(DEMO_NOW);
  const newId = (prefix: string) => `${prefix}-t${++n}`;
  const services: ModeServices = {
    mode: "production" as const,
    db,
    now,
    newId,
    push,
    adapters: createAdapters("production", db, {}, newId),
  };

  /** A user who belongs to the workspace with the role; the workspace is created on first use. */
  async function member(user: SignedInUser, workspaceId: string, role: string) {
    const at = now();
    await db
      .insert(schema.user)
      .values({
        ...user,
        emailVerified: true,
        image: null,
        createdAt: at,
        updatedAt: at,
      })
      .onConflictDoNothing();
    await db
      .insert(schema.shellWorkspace)
      .values({
        id: workspaceId,
        name: workspaceId,
        slug: workspaceId,
        createdAt: at,
        updatedAt: at,
      })
      .onConflictDoNothing();
    await db
      .insert(schema.shellMember)
      .values({
        workspaceId,
        userId: user.id,
        role,
        createdAt: at,
        updatedAt: at,
      })
      .onConflictDoNothing();
  }

  /**
   * The workspace runs `planId` from the next request on, as an active subscription. Billing's table exists only
   * with billing on, so it is written by name.
   */
  async function plan(workspaceId: string, planId: string) {
    const at = now().toISOString();
    await pg.query(
      "insert into shell_subscription (workspace_id, plan, status, created_at, updated_at) values ($1, $2, 'active', $3, $3) on conflict (workspace_id) do update set plan = excluded.plan, status = 'active', updated_at = excluded.updated_at",
      [workspaceId, planId, at],
    );
  }

  /** A row written straight to `table`, keyed by column name: a record a test's request then names. */
  async function row(table: string, values: Record<string, unknown>) {
    const columns = Object.keys(values);
    await pg.query(
      `insert into "${table}" (${columns.map((c) => `"${c}"`).join(", ")}) values (${columns.map((_, i) => `$${i + 1}`).join(", ")})`,
      Object.values(values),
    );
  }

  /**
   * The context a request from `user` acting in `workspaceId` gets; null for a signed-out request. `over` replaces
   * the services, for a test with its own clock or adapters.
   */
  async function as(
    user: SignedInUser | null,
    workspaceId: string | null = null,
    over: ModeServices = services,
  ): Promise<ShellContext> {
    const access = user ? await resolveAccess(db, user, workspaceId) : null;
    const scope = {
      workspaceId: access?.workspaceId ?? "",
      demoSessionId: null,
    };
    return {
      rt: createRuntimeContext(over, scope, user, access, `test-${user?.id ?? "anon"}`),
      push: { subscribe: () => push.subscribe(scope, undefined, undefined) },
    };
  }
  return {
    pg,
    db,
    services,
    as,
    member,
    plan,
    row,
    published,
    close: () => pg.close(),
  };
}

export const person = (id: string): SignedInUser => ({
  id,
  name: id,
  email: `${id}@example.com`,
});
