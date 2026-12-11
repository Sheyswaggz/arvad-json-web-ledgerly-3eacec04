import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DEMO_NOW } from "../../../generated/config";
import * as schema from "../../../server/db/schema";
import { resolveAccess } from "../../../shell/server/access";
import { createAdapters } from "../../../shell/server/adapters";
import type { ShellContext } from "../../../shell/server/orpc";
import type { PushHub } from "../../../shell/server/push";
import {
  createRuntimeContext,
  type ModeServices,
  type SignedInUser,
} from "../../../shell/server/runtime";

// The domain's tests run against the app's own migrated database, in production mode on a fixed clock, with
// people in workspaces and each caller's RuntimeContext, as the app's generated API tests do.

/** A test database with the app's migrations, and the context a request from any member gets. */
export async function createHarness() {
  const pg = await PGlite.create();
  const dir = fileURLToPath(new URL("../../../../migrations/", import.meta.url));
  for (const f of readdirSync(dir)
    .filter((n) => n.endsWith(".sql"))
    .sort())
    for (const stmt of readFileSync(dir + f, "utf8").split("--> statement-breakpoint"))
      await pg.exec(stmt);
  const push: PushHub = {
    publish: async () => undefined,
    subscribe: async function* () {},
  };
  let n = 0;
  const db = drizzle(pg, { schema });
  const now = () => new Date(DEMO_NOW);
  const newId = (prefix: string) => `${prefix}-t${++n}`;
  const services: ModeServices = {
    mode: "production",
    db,
    now,
    newId,
    push,
    adapters: createAdapters("production", db, {}, newId),
  };

  /** A user who belongs to the workspace with the role; the workspace is made on first use. */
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

  /** A row written straight to `table`, keyed by column name. */
  async function row(table: string, values: Record<string, unknown>) {
    const columns = Object.keys(values);
    await pg.query(
      `insert into "${table}" (${columns.map((c) => `"${c}"`).join(", ")}) values (${columns.map((_, i) => `$${i + 1}`).join(", ")})`,
      Object.values(values),
    );
  }

  /** The context a request from `user` acting in `workspaceId` gets. */
  async function as(user: SignedInUser, workspaceId: string): Promise<ShellContext> {
    const access = await resolveAccess(db, user, workspaceId);
    const scope = {
      workspaceId: access?.workspaceId ?? "",
      demoSessionId: null,
    };
    return {
      rt: createRuntimeContext(services, scope, user, access, `test-${user.id}`),
      push: { subscribe: () => push.subscribe(scope, undefined, undefined) },
    };
  }

  return { pg, db, services, as, member, row, close: () => pg.close() };
}

/** A person whose name is their id. */
export const person = (id: string): SignedInUser => ({
  id,
  name: id,
  email: `${id}@example.com`,
});
