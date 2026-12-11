// The People page's server rules: the owner's role and membership are fixed, nobody changes their own role or
// removes themselves, a role change holds from the next request, and a removed person loses the workspace.
import { call } from "@orpc/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ROLES, SHELL_FACETS } from "../../src/generated/config";
import { appRouter } from "../../src/generated/router";
import { GRANTS } from "../../src/generated/server-registry";
import { createHarness, person } from "./harness";

type Callable = Parameters<typeof call>[0];
const MANAGE = "shell.members.manage";
/** A role other than the owner that manages people, and one that does not: the pair every rule here needs. */
const manager = ROLES.find((r) => r !== "owner" && (GRANTS[r] ?? []).includes(MANAGE));
const managed = ROLES.find((r) => r !== "owner" && !(GRANTS[r] ?? []).includes(MANAGE));

describe.skipIf(!SHELL_FACETS.workspaces)("workspace members", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const members = (
    appRouter.shell as unknown as {
      workspaces: Record<"members" | "setRole" | "remove", Callable>;
    }
  ).workspaces;
  const owner = person("u-owner");
  const mate = person("u-mate");
  const outsider = person("u-outsider");
  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(mate, "ws-a", managed ?? "owner");
    await h.member(outsider, "ws-b", "owner");
  }, 60_000);
  afterAll(() => h.close());

  it("refuses a change to the owner's role or membership, even from someone who manages people", async () => {
    const admin = person("u-admin");
    if (manager) await h.member(admin, "ws-a", manager);
    const by = await h.as(manager ? admin : owner, "ws-a");
    if (manager) {
      await expect(
        call(members.setRole, { userId: owner.id, role: managed ?? manager }, { context: by }),
      ).rejects.toMatchObject({
        code: "FORBIDDEN",
        message: "owner-fixed",
      });
      await expect(
        call(members.remove, { userId: owner.id }, { context: by }),
      ).rejects.toMatchObject({
        code: "FORBIDDEN",
        message: "owner-fixed",
      });
    }
    // Nobody is handed the owner role.
    await expect(
      call(
        members.setRole,
        { userId: mate.id, role: "owner" },
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "unknown-role",
    });
  });

  it("refuses a change to one's own role or membership", async () => {
    const ctx = await h.as(owner, "ws-a");
    await expect(
      call(members.setRole, { userId: owner.id, role: managed ?? "owner" }, { context: ctx }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "own-role",
    });
    await expect(
      call(members.remove, { userId: owner.id }, { context: ctx }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "own-membership",
    });
  });

  it("refuses someone without shell.members.manage, and a person of another workspace", async () => {
    if (managed)
      await expect(
        call(members.remove, { userId: owner.id }, { context: await h.as(mate, "ws-a") }),
      ).rejects.toMatchObject({
        code: "FORBIDDEN",
        message: "no-access",
      });
    await expect(
      call(members.remove, { userId: outsider.id }, { context: await h.as(owner, "ws-a") }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(call(members.members, {}, { context: await h.as(null) })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it.skipIf(!manager || !managed)("a role change holds from the next request", async () => {
    const before = await h.as(mate, "ws-a");
    expect(before.rt.role).toBe(managed);
    expect(before.rt.can(MANAGE)).toBe(false);
    await call(
      members.setRole,
      { userId: mate.id, role: manager! },
      { context: await h.as(owner, "ws-a") },
    );
    const after = await h.as(mate, "ws-a");
    expect(after.rt.role).toBe(manager);
    expect(after.rt.can(MANAGE)).toBe(true);
    // What the person may now do, they can do on that next request.
    await expect(call(members.members, {}, { context: after })).resolves.toContainEqual(
      expect.objectContaining({ id: owner.id, email: owner.email }),
    );
    await call(
      members.setRole,
      { userId: mate.id, role: managed! },
      { context: await h.as(owner, "ws-a") },
    );
    expect((await h.as(mate, "ws-a")).rt.can(MANAGE)).toBe(false);
  });

  it("emails show only to people who manage members", async () => {
    const rows = (await call(members.members, {}, { context: await h.as(mate, "ws-a") })) as {
      id: string;
      email: string | null;
    }[];
    expect(rows.find((r) => r.id === owner.id)?.email).toBe(managed ? null : owner.email);
  });

  it("removing a person ends their access to the workspace", async () => {
    const leaving = person("u-leaving");
    await h.member(leaving, "ws-a", managed ?? "owner");
    if (!managed) return;
    expect((await h.as(leaving, "ws-a")).rt.workspaceId).toBe("ws-a");
    await call(members.remove, { userId: leaving.id }, { context: await h.as(owner, "ws-a") });
    const next = await h.as(leaving, "ws-a");
    expect(next.rt.workspaceId).not.toBe("ws-a");
    expect(next.rt.role).toBeNull();
    const seen = (await call(members.members, {}, { context: next })) as {
      id: string;
    }[];
    expect(seen.map((r) => r.id)).not.toContain(owner.id);
    const left = (await call(members.members, {}, { context: await h.as(owner, "ws-a") })) as {
      id: string;
    }[];
    expect(left.map((r) => r.id)).not.toContain(leaving.id);
  });
});
