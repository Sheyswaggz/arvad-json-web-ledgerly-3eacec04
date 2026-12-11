import { ROLES } from "../../../../generated/config";
import type { Db } from "../../../server/runtime";

/** The customRoles facet is off: every role holds its defaults. */
export async function applyRoleGrants(
  _db: Db,
  _workspaceId: string,
  _role: string,
  _permissions: Set<string>,
) {}

/** Without custom roles only the fixed roles exist. */
export async function baseRoleOf(
  _db: Db,
  _workspaceId: string,
  role: string,
): Promise<string | null> {
  return (ROLES as readonly string[]).includes(role) ? role : null;
}

export async function customRolesOf(
  _db: Db,
  _workspaceId: string,
): Promise<{ id: string; name: string; base: string }[]> {
  return [];
}
