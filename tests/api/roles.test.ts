// A workspace's own roles and changed permissions: a custom role starts from its base role's defaults, a changed
// permission is what `can` answers on the next request, restoring the defaults undoes every change, a role in use
// is not removed, names are unique per workspace, and the owner and other workspaces' roles stay out of reach.
import { call } from "@orpc/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ROLES, SHELL_FACETS } from "../../src/generated/config";
import { appRouter } from "../../src/generated/router";
import { GRANTS, PERMISSIONS } from "../../src/generated/server-registry";
import { createHarness, person } from "./harness";

type Callable = Parameters<typeof call>[0];
const MANAGE_ROLES = "shell.roles.manage";
const base = ROLES.find((r) => r !== "owner");
/** A permission the base role lacks by default, which a workspace may grant it. */
const extra = PERMISSIONS.find(
  (p) => p !== MANAGE_ROLES && !(GRANTS[base ?? ""] ?? []).includes(p),
);

describe.skipIf(!SHELL_FACETS.customRoles || !base)("custom roles", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const roles = (
    appRouter.shell as unknown as {
      customRoles: Record<"matrix" | "set" | "reset" | "create" | "remove", Callable>;
    }
  ).customRoles;
  const owner = person("u-owner");
  const holder = person("u-holder");
  const ownerCtx = () => h.as(owner, "ws-a");
  // shell_role_grant exists only with the customRoles facet, so it is read by name rather than through the schema.
  const changedRows = async (role: string) =>
    (
      await h.pg.query("select 1 from shell_role_grant where workspace_id = 'ws-a' and role = $1", [
        role,
      ])
    ).rows.length;
  let custom: string;

  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(person("u-other"), "ws-b", "owner");
    custom = (
      (await call(
        roles.create,
        { name: "Reviewer", base: base! },
        { context: await ownerCtx() },
      )) as { id: string }
    ).id;
    await h.member(holder, "ws-a", custom);
  }, 60_000);
  afterAll(() => h.close());

  it("a new role holds its base role's defaults, in the matrix and for the person who holds it", async () => {
    const matrix = (await call(roles.matrix, {}, { context: await ownerCtx() })) as {
      roles: { id: string; name: string | null; base: string }[];
      granted: Record<string, string[]>;
      permissions: string[];
    };
    expect(matrix.roles).toContainEqual({ id: custom, name: "Reviewer", base });
    expect(matrix.roles.map((r) => r.id)).not.toContain("owner");
    expect(matrix.permissions).not.toContain(MANAGE_ROLES);
    expect([...matrix.granted[custom]!].sort()).toEqual([...(GRANTS[base!] ?? [])].sort());
    const ctx = await h.as(holder, "ws-a");
    expect(ctx.rt.role).toBe(custom);
    for (const p of PERMISSIONS) expect(ctx.rt.can(p), p).toBe((GRANTS[base!] ?? []).includes(p));
  });

  it.skipIf(!extra)(
    "a changed permission is what can() answers on the next request, and restoring the defaults undoes it",
    async () => {
      expect((await h.as(holder, "ws-a")).rt.can(extra!)).toBe(false);
      await call(
        roles.set,
        { role: custom, permission: extra!, granted: true },
        { context: await ownerCtx() },
      );
      expect((await h.as(holder, "ws-a")).rt.can(extra!)).toBe(true);
      // The fixed role it started from keeps its own defaults.
      const fixed = person("u-fixed");
      await h.member(fixed, "ws-a", base!);
      expect((await h.as(fixed, "ws-a")).rt.can(extra!)).toBe(false);
      await call(roles.reset, { role: custom }, { context: await ownerCtx() });
      expect((await h.as(holder, "ws-a")).rt.can(extra!)).toBe(false);
      expect(await changedRows(custom)).toBe(0);
    },
  );

  it.skipIf(!extra)("a change back to the default leaves no row behind", async () => {
    await call(
      roles.set,
      { role: base!, permission: extra!, granted: true },
      { context: await ownerCtx() },
    );
    expect(await changedRows(base!)).toBe(1);
    await call(
      roles.set,
      { role: base!, permission: extra!, granted: false },
      { context: await ownerCtx() },
    );
    expect(await changedRows(base!)).toBe(0);
  });

  it("managing roles stays with the owner: it is neither granted nor read from a stored change", async () => {
    await expect(
      call(
        roles.set,
        { role: custom, permission: MANAGE_ROLES, granted: true },
        { context: await ownerCtx() },
      ),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await h.pg.query(
      "insert into shell_role_grant (workspace_id, role, permission, granted, updated_at) values ('ws-a', $1, $2, true, now())",
      [custom, MANAGE_ROLES],
    );
    expect((await h.as(holder, "ws-a")).rt.can(MANAGE_ROLES)).toBe(false);
    await h.pg.query("delete from shell_role_grant where role = $1", [custom]);
    await expect(
      call(roles.matrix, {}, { context: await h.as(holder, "ws-a") }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("refuses the owner role and another workspace's role", async () => {
    const theirs = (
      (await call(
        roles.create,
        { name: "Theirs", base: base! },
        { context: await h.as(person("u-other"), "ws-b") },
      )) as {
        id: string;
      }
    ).id;
    const ctx = await ownerCtx();
    for (const role of ["owner", theirs]) {
      await expect(call(roles.reset, { role }, { context: ctx })).rejects.toMatchObject({
        message: "unknown-role",
      });
      if (extra)
        await expect(
          call(roles.set, { role, permission: extra, granted: true }, { context: ctx }),
        ).rejects.toMatchObject({
          message: "unknown-role",
        });
    }
    await expect(
      call(roles.create, { name: "Boss", base: "owner" }, { context: ctx }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    // A role of another workspace holds nothing here.
    const borrowed = person("u-borrowed");
    await h.member(borrowed, "ws-a", theirs);
    expect((await h.as(borrowed, "ws-a")).rt.role).toBe(theirs);
    for (const p of PERMISSIONS) expect((await h.as(borrowed, "ws-a")).rt.can(p), p).toBe(false);
  });

  it("names are unique per workspace, whatever their case", async () => {
    await expect(
      call(roles.create, { name: "reviewer", base: base! }, { context: await ownerCtx() }),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: "role-name-taken",
    });
    await expect(
      call(
        roles.create,
        { name: "Reviewer", base: base! },
        { context: await h.as(person("u-other"), "ws-b") },
      ),
    ).resolves.toMatchObject({ id: expect.any(String) });
  });

  it("a role is removed only once nobody holds it, and a fixed role never", async () => {
    await expect(
      call(roles.remove, { id: custom }, { context: await ownerCtx() }),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: "role-in-use",
    });
    await expect(
      call(roles.remove, { id: base! }, { context: await ownerCtx() }),
    ).rejects.toMatchObject({
      message: "fixed-role",
    });
    await h.pg.query("update shell_member set role = $1 where user_id = $2", [base, holder.id]);
    await call(roles.remove, { id: custom }, { context: await ownerCtx() });
    const matrix = (await call(roles.matrix, {}, { context: await ownerCtx() })) as {
      roles: { id: string }[];
    };
    expect(matrix.roles.map((r) => r.id)).not.toContain(custom);
  });
});
