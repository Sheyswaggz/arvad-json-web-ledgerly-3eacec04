import { asc, eq } from "drizzle-orm";
import { GRANTS, PERMISSIONS } from "../../generated/server-registry";
import * as schema from "../../server/db/schema";
import { entitlementsOf, limitsOf } from "../facets/billing/server/entitlements";
import { applyRoleGrants, baseRoleOf } from "../facets/customRoles/server/grants";
import type { Access, Db, SignedInUser } from "./runtime";

/**
 * The workspace a request acts in (the one it names, if the user belongs to it, else their first) and
 * what they may do there: the owner holds every permission and that cannot be changed; other roles
 * hold their defaults, changed per workspace with customRoles on; plans grant entitlements with billing on.
 */
export async function resolveAccess(
  db: Db,
  user: SignedInUser,
  requested: string | null,
): Promise<Access | null> {
  const memberships = await db
    .select({ workspaceId: schema.shellMember.workspaceId, role: schema.shellMember.role })
    .from(schema.shellMember)
    .where(eq(schema.shellMember.userId, user.id))
    .orderBy(asc(schema.shellMember.createdAt), asc(schema.shellMember.workspaceId));
  const m = memberships.find((x) => x.workspaceId === requested) ?? memberships[0];
  if (!m) return null;
  // A custom role starts from its base role's defaults; a role that no longer exists holds nothing.
  const base = m.role === "owner" ? "owner" : await baseRoleOf(db, m.workspaceId, m.role);
  const permissions = new Set<string>(
    base === "owner" ? PERMISSIONS : base ? (GRANTS[base] ?? []) : [],
  );
  if (m.role !== "owner") await applyRoleGrants(db, m.workspaceId, m.role, permissions);
  return {
    workspaceId: m.workspaceId,
    role: m.role,
    permissions,
    entitlements: await entitlementsOf(db, m.workspaceId),
    limits: await limitsOf(db, m.workspaceId),
  };
}
