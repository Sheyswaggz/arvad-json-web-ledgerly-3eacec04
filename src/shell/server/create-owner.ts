// npm run create-owner -- --email <email> --name <name> [--password <password>] [--role <role> [--workspace <slug>]]
// The first production account: created through Better Auth (so the password is hashed by its scrypt), then
// the workspace and the owner's membership. With --role (admin, member or guest, where the app has roles) it makes
// another person instead, who joins the owner's workspace (--workspace, the app's slug by default) in that role.
// The password comes from OWNER_PASSWORD when not given, so it need not appear in shell history. Running it again
// for an existing email changes nothing and says so.
import { randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import pg from "pg";
import { APP, ROLES } from "../../generated/config";
import * as schema from "../../server/db/schema";
import { createAuth } from "./auth";
import { modeSecret, readEnv } from "./env";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const email = arg("email");
const name = arg("name");
const password = arg("password") ?? process.env.OWNER_PASSWORD;
const role = arg("role") ?? "owner";
const slug = arg("workspace") ?? APP.slug;
if (!email || !name || !password) {
  console.error(
    "usage: npm run create-owner -- --email <email> --name <name> [--password <password> | OWNER_PASSWORD=…] [--role <role> [--workspace <slug>]]",
  );
  process.exit(2);
}
if (!(ROLES as readonly string[]).includes(role)) {
  console.error(`this app has no role ${role}; its roles are ${ROLES.join(", ")}`);
  process.exit(2);
}
if (password.length < 10) {
  console.error("the password needs at least 10 characters");
  process.exit(2);
}

const env = readEnv({ ...process.env, APP_MODES: "production" });
const pool = new pg.Pool({ connectionString: env.databaseUrl! });
const db = drizzle(pool, { schema });
try {
  const [existing] = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.email, email))
    .limit(1);
  // Another person joins a workspace the owner's run made, so the workspace must exist first.
  const [workspace] =
    role === "owner"
      ? []
      : await db
          .select({ id: schema.shellWorkspace.id, name: schema.shellWorkspace.name })
          .from(schema.shellWorkspace)
          .where(eq(schema.shellWorkspace.slug, slug))
          .limit(1);
  if (existing) {
    console.log(`${email} already has an account; nothing changed`);
  } else if (role !== "owner" && !workspace) {
    console.error(`no workspace ${slug}; run create-owner for the owner first`);
    process.exitCode = 1;
  } else {
    const auth = createAuth({
      db,
      mode: "production",
      secret: modeSecret(env.authSecret, "production"),
      origin: env.origin,
      rateLimitMultiplier: env.rateLimitMultiplier,
      // The operator's own command creates accounts whatever the sign-up policy.
      mayCreateUser: async () => true,
      // The operator's command sends no authentication email.
      sendAuthEmail: async () => undefined,
    });
    const { user } = await auth.api.signUpEmail({
      body: { email, password, name },
    });
    const now = new Date();
    const workspaceId = workspace?.id ?? `workspace-${randomUUID()}`;
    await db.transaction(async (tx) => {
      // The operator names the address, so it counts as confirmed.
      await tx
        .update(schema.user)
        .set({ emailVerified: true, updatedAt: now })
        .where(eq(schema.user.id, user.id));
      if (!workspace)
        await tx.insert(schema.shellWorkspace).values({
          id: workspaceId,
          name: APP.name,
          slug: APP.slug,
          createdAt: now,
          updatedAt: now,
        });
      await tx
        .insert(schema.shellMember)
        .values({ workspaceId, userId: user.id, role, createdAt: now, updatedAt: now });
    });
    console.log(
      role === "owner"
        ? `created ${email} as the owner of ${APP.name}`
        : `created ${email} as ${role} of ${workspace!.name}`,
    );
  }
} finally {
  await pool.end();
}
