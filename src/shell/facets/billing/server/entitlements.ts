import type { Db } from "../../../server/runtime";

/** The billing facet is off: every entitlement is granted. */
export async function entitlementsOf(_db: Db, _workspaceId: string): Promise<"all"> {
  return "all";
}

/** The billing facet is off: nothing is limited. */
export async function limitsOf(
  _db: Db,
  _workspaceId: string,
): Promise<ReadonlyMap<string, number>> {
  return new Map();
}
