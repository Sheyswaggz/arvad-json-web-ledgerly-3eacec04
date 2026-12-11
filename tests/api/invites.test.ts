// Invitations: the email carries the only copy of the token and the outbox keeps none; accepting needs the invited
// email, confirms it and joins with the invited role; an invitation stops working once used, revoked or expired.
import { call } from "@orpc/server";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ROLES, SHELL_FACETS } from "../../src/generated/config";
import { appRouter } from "../../src/generated/router";
import { GRANTS } from "../../src/generated/server-registry";
import * as schema from "../../src/server/db/schema";
import { createAdapters, type OutboxMessage } from "../../src/shell/server/adapters";
import type { ModeServices } from "../../src/shell/server/runtime";
import { createHarness, person } from "./harness";

type Callable = Parameters<typeof call>[0];
const DAY = 86_400_000;
const role = ROLES.find((r) => r !== "owner");

describe.skipIf(!SHELL_FACETS.invites || !role)("invitations", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  let services: ModeServices;
  let clock: number;
  const mailed: OutboxMessage[] = [];
  const invites = (
    appRouter.shell as unknown as {
      invites: Record<"list" | "send" | "revoke" | "peek" | "accept", Callable>;
    }
  ).invites;
  const owner = person("u-owner");
  const as = (who: ReturnType<typeof person> | null, ws: string | null = "ws-a") =>
    h.as(who, ws, services);

  /** Sends an invitation and returns the token from the delivered email's link. */
  async function invite(email: string): Promise<string> {
    const before = mailed.length;
    await call(invites.send, { email, role: role! }, { context: await as(owner) });
    await expect.poll(() => mailed.length).toBe(before + 1);
    const path = String(mailed.at(-1)!.payload.path);
    expect(path).toMatch(/^\/invite\/[A-Za-z0-9_-]{20,}$/);
    return path.slice("/invite/".length);
  }
  // shell_invite exists only with the invites facet, so it is read by name rather than through the schema.
  const invitesTo = async (email: string) =>
    (
      await h.pg.query<{
        id: string;
        workspace_id: string;
        role: string;
        invited_by: string;
        token_hash: string;
        expires_at: Date;
        accepted_at: Date | null;
      }>("select * from shell_invite where email = $1", [email])
    ).rows;
  /** A person who signed up with `email` and no workspace yet, as an invitee is. */
  async function signedUp(id: string, email: string) {
    const at = new Date(clock);
    await h.db.insert(schema.user).values({
      id,
      name: id,
      email,
      emailVerified: false,
      image: null,
      createdAt: at,
      updatedAt: at,
    });
    return { id, name: id, email };
  }

  beforeAll(async () => {
    h = await createHarness();
    services = {
      ...h.services,
      now: () => new Date(clock),
      adapters: createAdapters(
        "production",
        h.db,
        { email: { live: true, deliver: async (m) => void mailed.push(m) } },
        h.services.newId,
      ),
    };
    await h.member(owner, "ws-a", "owner");
  }, 60_000);
  beforeEach(() => {
    clock = h.services.now().getTime();
  });
  afterAll(() => h.close());

  it("emails the link and keeps neither the token nor the link in the outbox or the database", async () => {
    const token = await invite("new.person@example.com");
    const rows = await h.db
      .select()
      .from(schema.shellOutbox)
      .where(eq(schema.shellOutbox.recipient, "new.person@example.com"));
    expect(rows).toHaveLength(1);
    expect(rows[0]!.redacted).toBe(true);
    expect(JSON.stringify(rows[0]!.payload)).not.toContain(token);
    const [stored] = await invitesTo("new.person@example.com");
    expect(JSON.stringify(stored)).not.toContain(token);
    expect(stored).toMatchObject({
      workspace_id: "ws-a",
      role,
      invited_by: owner.id,
      accepted_at: null,
    });
    expect(stored!.expires_at.getTime()).toBe(clock + 7 * DAY);
    const pending = (await call(invites.list, {}, { context: await as(owner) })) as {
      email: string;
    }[];
    expect(pending.map((p) => p.email)).toContain("new.person@example.com");
  });

  it("refuses the owner role, a role the workspace lacks, a current member and a caller without shell.invites.send", async () => {
    const ctx = await as(owner);
    for (const r of ["owner", "no-such-role"])
      await expect(
        call(invites.send, { email: "x@example.com", role: r }, { context: ctx }),
      ).rejects.toMatchObject({
        message: "unknown-role",
      });
    await expect(
      call(invites.send, { email: owner.email.toUpperCase(), role: role! }, { context: ctx }),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: "already-member",
    });
    const noSend = ROLES.find(
      (r) => r !== "owner" && !(GRANTS[r] ?? []).includes("shell.invites.send"),
    );
    const guest = person("u-no-send");
    if (noSend) {
      await h.member(guest, "ws-a", noSend);
      await expect(
        call(invites.send, { email: "y@example.com", role: role! }, { context: await as(guest) }),
      ).rejects.toMatchObject({
        code: "FORBIDDEN",
      });
    }
    await expect(
      call(invites.send, { email: "y@example.com", role: role! }, { context: await as(null) }),
    ).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it("the link names the workspace and the inviter to a signed-out visitor, never the email", async () => {
    const token = await invite("peek@example.com");
    const shown = await call(invites.peek, { token }, { context: await as(null, null) });
    expect(shown).toEqual({ workspace: "ws-a", by: owner.name });
  });

  it("accepts only for the invited email, confirms that email and joins with the invited role", async () => {
    const token = await invite("Invitee@Example.com");
    const someoneElse = await signedUp("u-else", "else@example.com");
    await expect(
      call(invites.accept, { token }, { context: await as(someoneElse, null) }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: "invite-other-email",
    });
    const invitee = await signedUp("u-invitee", "invitee@example.com");
    await expect(
      call(invites.accept, { token }, { context: await as(invitee, null) }),
    ).resolves.toEqual({ workspaceId: "ws-a" });
    const [membership] = await h.db
      .select()
      .from(schema.shellMember)
      .where(
        and(eq(schema.shellMember.workspaceId, "ws-a"), eq(schema.shellMember.userId, invitee.id)),
      );
    expect(membership?.role).toBe(role);
    const [account] = await h.db.select().from(schema.user).where(eq(schema.user.id, invitee.id));
    expect(account?.emailVerified).toBe(true);
    // A used link works once.
    await expect(
      call(invites.accept, { token }, { context: await as(invitee, null) }),
    ).rejects.toMatchObject({
      message: "invite-gone",
    });
    await expect(
      call(invites.peek, { token }, { context: await as(null, null) }),
    ).rejects.toMatchObject({ message: "invite-gone" });
  });

  it("an invitation expires after seven days", async () => {
    const token = await invite("late@example.com");
    const late = await signedUp("u-late", "late@example.com");
    clock += 7 * DAY;
    await expect(
      call(invites.peek, { token }, { context: await as(null, null) }),
    ).rejects.toMatchObject({ message: "invite-gone" });
    await expect(
      call(invites.accept, { token }, { context: await as(late, null) }),
    ).rejects.toMatchObject({ message: "invite-gone" });
    const pending = (await call(invites.list, {}, { context: await as(owner) })) as {
      email: string;
    }[];
    expect(pending.map((p) => p.email)).not.toContain("late@example.com");
  });

  it("a revoked invitation can't be accepted, and another workspace can't revoke it", async () => {
    const token = await invite("revoked@example.com");
    const [row] = await invitesTo("revoked@example.com");
    const stranger = person("u-stranger");
    await h.member(stranger, "ws-b", "owner");
    await call(invites.revoke, { id: row!.id }, { context: await as(stranger, "ws-b") });
    expect(await invitesTo("revoked@example.com")).toHaveLength(1);
    await call(invites.revoke, { id: row!.id }, { context: await as(owner) });
    const revoked = await signedUp("u-revoked", "revoked@example.com");
    await expect(
      call(invites.accept, { token }, { context: await as(revoked, null) }),
    ).rejects.toMatchObject({ message: "invite-gone" });
  });
});
