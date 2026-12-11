// Closing an account over Better Auth's endpoint, with the checks production runs before it: an owner of a workspace
// other people use is refused with the reason and keeps everything; a member goes and the workspace stays; an owner
// alone goes with their workspace and its rows.
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AUTH } from "../../src/generated/config";
import * as schema from "../../src/server/db/schema";
import { beforeAccountDeletion } from "../../src/shell/server/account-deletion";
import { createAuth } from "../../src/shell/server/auth";
import { createOwnWorkspace } from "../../src/shell/server/own-workspace";
import { createHarness } from "../api/harness";

const ORIGIN = "https://app.example";

describe.skipIf(AUTH.signUp === "off")("account deletion", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  let auth: ReturnType<typeof createAuth>;
  const post = (path: string, body: object, cookie = "") =>
    auth.handler(
      new Request(`${ORIGIN}/api/auth${path}`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: ORIGIN, cookie },
        body: JSON.stringify(body),
      }),
    );
  /** Signs a new person up and returns their id and session cookie. */
  async function signUp(email: string, name: string) {
    const res = await post("/sign-up/email", {
      email,
      password: "delete-pass-12345",
      name,
    });
    expect(res.status, email).toBe(200);
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    const [row] = await h.db
      .select({ id: schema.user.id })
      .from(schema.user)
      .where(eq(schema.user.email, email));
    return { id: row!.id, cookie };
  }
  const count = async (table: string, column: string, value: string) =>
    (await h.pg.query(`select 1 from ${table} where ${column} = $1`, [value])).rows.length;

  beforeAll(async () => {
    h = await createHarness();
    auth = createAuth({
      db: h.db,
      mode: "production",
      secret: "account-deletion-secret-0123456789abcdef",
      origin: ORIGIN,
      rateLimitMultiplier: 50,
      mayCreateUser: async () => true,
      afterUserCreated: async (user) =>
        void (await createOwnWorkspace(h.db, user, h.services.now())),
      beforeDeleteUser: (userId) => beforeAccountDeletion(h.db, userId),
      sendAuthEmail: async () => undefined,
    });
  }, 60_000);
  afterAll(() => h.close());

  it("refuses an owner whose workspace other people use, then removes a member and keeps the workspace, then the owner alone with it", async () => {
    const ana = await signUp("ana@example.com", "Ana Owner");
    const ben = await signUp("ben@example.com", "Ben Member");
    const [owned] = await h.db
      .select()
      .from(schema.shellMember)
      .where(eq(schema.shellMember.userId, ana.id));
    const workspace = owned!.workspaceId;
    await h.db.insert(schema.shellMember).values({
      workspaceId: workspace,
      userId: ben.id,
      role: "member",
      createdAt: h.services.now(),
      updatedAt: h.services.now(),
    });

    const refused = await post("/delete-user", {}, ana.cookie);
    expect(refused.status).toBe(400);
    expect(await refused.text()).toContain("owner-of-shared-workspace");
    expect(await count('"user"', "id", ana.id)).toBe(1);
    expect(await count("shell_workspace", "id", workspace)).toBe(1);

    await h.db.insert(schema.shellPreference).values({
      workspaceId: workspace,
      userId: ben.id,
      key: "notify.digest.email",
      value: true,
      updatedAt: h.services.now(),
    });
    expect((await post("/delete-user", {}, ben.cookie)).status).toBe(200);
    expect(await count('"user"', "id", ben.id)).toBe(0);
    expect(await count("shell_preference", "user_id", ben.id)).toBe(0);
    expect(await count("session", "user_id", ben.id)).toBe(0);
    expect(await count("account", "user_id", ben.id)).toBe(0);
    expect(await count("shell_member", "user_id", ben.id)).toBe(0);
    expect(await count("shell_workspace", "id", workspace)).toBe(1);

    expect((await post("/delete-user", {}, ana.cookie)).status).toBe(200);
    expect(await count('"user"', "id", ana.id)).toBe(0);
    expect(await count("shell_workspace", "id", workspace)).toBe(0);
    expect(await count("shell_member", "workspace_id", workspace)).toBe(0);
  });
});
