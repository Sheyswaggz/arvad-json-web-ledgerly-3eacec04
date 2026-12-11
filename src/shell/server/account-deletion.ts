import { APIError } from "better-auth/api";
import { and, count, eq, ne, sql } from "drizzle-orm";
import { PERSON_REQUIRED } from "../../generated/server-registry";
import * as schema from "../../server/db/schema";
import type { Db } from "./runtime";

/**
 * Before an account is deleted: a workspace they own with other people in it would be left without an owner, and
 * a record that must name a person would name nobody, so both refuse with the reason. A workspace they own alone
 * goes with them. Their own rows go by cascade; optional mentions of them are cleared.
 */
export async function beforeAccountDeletion(db: Db, userId: string): Promise<void> {
  const owned = await db
    .select({ workspaceId: schema.shellMember.workspaceId })
    .from(schema.shellMember)
    .where(and(eq(schema.shellMember.userId, userId), eq(schema.shellMember.role, "owner")));
  for (const { workspaceId } of owned) {
    const [others] = await db
      .select({ n: count() })
      .from(schema.shellMember)
      .where(
        and(eq(schema.shellMember.workspaceId, workspaceId), ne(schema.shellMember.userId, userId)),
      );
    if ((others?.n ?? 0) > 0)
      throw new APIError("BAD_REQUEST", { message: "owner-of-shared-workspace" });
  }
  for (const { table, column, scoped } of PERSON_REQUIRED) {
    // Identifiers come from the generated registry, never from a request. A workspace the person owns alone goes
    // with them, so its rows do not count.
    const outside = scoped
      ? sql` and workspace_id not in (select workspace_id from shell_member where user_id = ${userId} and role = 'owner')`
      : sql``;
    const result = (await db.execute(
      sql`select 1 from ${sql.identifier(table)} where ${sql.identifier(column)} = ${userId}${outside} limit 1`,
    )) as unknown as { rows: unknown[] };
    if (result.rows.length)
      throw new APIError("BAD_REQUEST", { message: "still-named-on-records" });
  }
  for (const { workspaceId } of owned) {
    await db.delete(schema.shellWorkspace).where(eq(schema.shellWorkspace.id, workspaceId));
    // Push rows carry no foreign key (their channel names the workspace), so no cascade removes them.
    await db.execute(sql`delete from shell_push_event where channel = ${`w:${workspaceId}`}`);
  }
  // Personal preferences carry no foreign key (workspace settings use an empty user id), so no cascade removes them.
  await db.delete(schema.shellPreference).where(eq(schema.shellPreference.userId, userId));
}
