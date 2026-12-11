import { randomBytes, randomUUID } from "node:crypto";
import { APP, SHELL_FACETS } from "../../generated/config";
import * as schema from "../../server/db/schema";
import type { Db } from "./runtime";

/** A slug for a public page: lowercase words and a short random tail, within the published-route pattern. */
const slugOf = (name: string) => {
  const base =
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 30) || "workspace";
  return `${base}-${randomBytes(3).toString("hex")}`;
};

/**
 * The workspace a person who signed up on their own starts in, as its owner: named after them where an account
 * can hold several workspaces, after the app where it holds one.
 */
export async function createOwnWorkspace(
  db: Db,
  user: { id: string; name: string },
  now: Date,
): Promise<string> {
  const id = `workspace-${randomUUID()}`;
  const name = SHELL_FACETS.workspaces ? user.name : APP.name;
  await db.transaction(async (tx) => {
    await tx
      .insert(schema.shellWorkspace)
      .values({ id, name, slug: slugOf(name), createdAt: now, updatedAt: now });
    await tx
      .insert(schema.shellMember)
      .values({ workspaceId: id, userId: user.id, role: "owner", createdAt: now, updatedAt: now });
  });
  return id;
}
