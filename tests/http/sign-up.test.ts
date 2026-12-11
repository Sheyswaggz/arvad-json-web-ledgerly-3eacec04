// The sign-up policy at Better Auth's create hook, over its HTTP endpoint: `off` creates no account, `public` creates
// any, and `invite` exactly an email with a pending, unexpired invitation.
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AUTH, SHELL_FACETS } from "../../src/generated/config";
import * as schema from "../../src/server/db/schema";
import { invitedEmail } from "../../src/shell/facets/invites/server/sign-up";
import { createAuth } from "../../src/shell/server/auth";
import { mayCreateUser } from "../../src/shell/server/sign-up-policy";
import { createHarness } from "../api/harness";

const ORIGIN = "https://app.example";
const DAY = 86_400_000;
type Policy = (typeof AUTH)["signUp"];

describe("the sign-up policy", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  beforeAll(async () => {
    h = await createHarness();
    await h.member({ id: "u-owner", name: "Owner", email: "owner@example.com" }, "ws-a", "owner");
  }, 60_000);
  afterAll(() => h.close());

  /** The decision production.ts hands createAuth, under each policy. */
  const decide = (policy: Policy) => (email: string) =>
    mayCreateUser(h.db, email, h.services.now(), policy);
  const authFor = (policy: Policy) =>
    createAuth({
      db: h.db,
      mode: "production",
      secret: "sign-up-policy-secret-0123456789abcdef",
      origin: ORIGIN,
      rateLimitMultiplier: 50,
      mayCreateUser: decide(policy),
      sendAuthEmail: async () => undefined,
    });
  const signUp = (policy: Policy, email: string) =>
    authFor(policy).handler(
      new Request(`${ORIGIN}/api/auth/sign-up/email`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: ORIGIN },
        body: JSON.stringify({
          email,
          password: "sign-up-pass-12345",
          name: "Sign Up",
        }),
      }),
    );
  const exists = async (email: string) =>
    (await h.db.select().from(schema.user).where(eq(schema.user.email, email))).length === 1;
  // shell_invite exists only with the invites facet, so it is written by name rather than through the schema.
  const invite = (id: string, email: string, expiresAt: Date, acceptedAt: Date | null = null) =>
    h.pg.query(
      "insert into shell_invite (id, workspace_id, email, role, token_hash, invited_by, expires_at, accepted_at, created_at, updated_at) values ($1, 'ws-a', $2, 'owner', $1, 'u-owner', $3, $4, $5, $5)",
      [id, email, expiresAt, acceptedAt, h.services.now()],
    );

  it("off: refuses every sign-up and creates no account", async () => {
    const res = await signUp("off", "off@example.com");
    expect(res.status).toBe(403);
    expect(await res.text()).toContain("sign-up-closed");
    expect(await exists("off@example.com")).toBe(false);
  });

  it("public: creates the account", async () => {
    expect((await signUp("public", "public@example.com")).status).toBe(200);
    expect(await exists("public@example.com")).toBe(true);
  });

  it.skipIf(!SHELL_FACETS.invites)(
    "invite: creates the account for a pending invitation's email only",
    async () => {
      const now = h.services.now().getTime();
      await invite("i-pending", "invited@example.com", new Date(now + DAY));
      await invite("i-expired", "expired@example.com", new Date(now - 1));
      await invite("i-used", "used@example.com", new Date(now + DAY), new Date(now - DAY));
      for (const email of ["stranger@example.com", "expired@example.com", "used@example.com"]) {
        expect((await signUp("invite", email)).status, email).toBe(403);
        expect(await exists(email), email).toBe(false);
      }
      expect((await signUp("invite", "Invited@Example.com")).status).toBe(200);
      expect(await exists("invited@example.com")).toBe(true);
    },
  );

  it.skipIf(SHELL_FACETS.invites)("without invitations no email counts as invited", async () => {
    expect(await invitedEmail(h.db, "owner@example.com", h.services.now())).toBe(false);
  });
});
