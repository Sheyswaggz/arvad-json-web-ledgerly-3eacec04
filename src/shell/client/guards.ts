import { notFound } from "@tanstack/react-router";
import type { Me } from "./me";

/** A route needs a permission: without it the route does not exist for this person (the server answers 403 too). */
export function requirePermission(context: { me?: Me }, permission: string) {
  if (!context.me?.permissions.includes(permission)) throw notFound();
}

/** A demo-only feature's route: in production it does not exist. */
export function requireDemo(context: { runtime?: { mode: string } }) {
  if (context.runtime?.mode === "production") throw notFound();
}

export const can = (me: Me | undefined, permission: string | undefined) =>
  !permission || !!me?.permissions.includes(permission);

/** A navigation item this person may see: its permission, and one of its `anyOf` when it has them. */
export const canSee = (
  me: Me | undefined,
  item: { permission?: string; anyOf?: readonly string[] },
) => can(me, item.permission) && (!item.anyOf || item.anyOf.some((p) => can(me, p)));
