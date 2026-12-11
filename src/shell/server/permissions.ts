import { ORPCError } from "@orpc/server";
import type { PermissionId } from "../../generated/registry";
import type { RuntimeContext } from "./runtime";

/** Refuses the call unless the person holds the permission; the id is checked against the app's own at compile. */
export function requirePermission(rt: RuntimeContext, permission: PermissionId): void {
  if (!rt.user) throw new ORPCError("UNAUTHORIZED");
  if (!rt.can(permission)) throw new ORPCError("FORBIDDEN", { message: "no-access" });
}
