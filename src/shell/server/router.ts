import { ORPCError, withEventMeta } from "@orpc/server";
import { customRolesOf } from "../facets/customRoles/server/grants";
import { checklistShown } from "../facets/onboarding/server/shown";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { PREFERENCES } from "../../generated/config";
import { ENTITLEMENTS } from "../../generated/server-registry";
import * as schema from "../../server/db/schema";
import { facetRouters } from "../../generated/shell-routers";
import { base } from "./orpc";
import type { RuntimeContext, SignedInUser } from "./runtime";

const signedIn = (rt: RuntimeContext) => {
  if (!rt.user || !rt.role) throw new ORPCError("UNAUTHORIZED");
  return rt as RuntimeContext & { user: SignedInUser; role: string };
};

/** The shell's own procedures: the change feed, who the visitor is, and their preferences. */
export const shellRouter = {
  events: base.handler(async function* ({ context: { rt, push }, lastEventId, signal }) {
    signedIn(rt);
    for await (const e of push.subscribe(lastEventId, signal))
      yield withEventMeta({ topic: e.topic }, { id: e.id });
  }),

  me: base.handler(async ({ context }) => {
    const { rt } = context;
    const me = signedIn(rt);
    const workspaces = await rt.db
      .select({
        id: schema.shellWorkspace.id,
        name: schema.shellWorkspace.name,
        slug: schema.shellWorkspace.slug,
        role: schema.shellMember.role,
      })
      .from(schema.shellMember)
      .innerJoin(
        schema.shellWorkspace,
        eq(schema.shellWorkspace.id, schema.shellMember.workspaceId),
      )
      .where(eq(schema.shellMember.userId, me.user.id))
      .orderBy(asc(schema.shellMember.createdAt), asc(schema.shellWorkspace.id));
    return {
      user: me.user,
      workspaceId: me.workspaceId,
      role: me.role,
      permissions: [...PREFERENCES.permissions].filter((p) => me.can(p)),
      entitlements: ENTITLEMENTS.filter((e) => me.entitled(e)),
      workspaces,
      // The workspace's own roles, so their names show wherever a role does.
      customRoles: (await customRolesOf(rt.db, me.workspaceId)).map(({ id, name }) => ({
        id,
        name,
      })),
      // Whether the dashboard opens with the getting-started checklist.
      onboarding: await checklistShown(context),
    };
  }),

  preferences: {
    list: base.handler(async ({ context: { rt } }) => {
      const me = signedIn(rt);
      const rows = await rt.db
        .select({
          userId: schema.shellPreference.userId,
          key: schema.shellPreference.key,
          value: schema.shellPreference.value,
        })
        .from(schema.shellPreference)
        .where(eq(schema.shellPreference.workspaceId, me.workspaceId));
      return Object.fromEntries(
        rows.filter((r) => r.userId === "" || r.userId === me.user.id).map((r) => [r.key, r.value]),
      );
    }),
    set: base
      .input(
        z.strictObject({
          key: z.string().min(1).max(80),
          value: z.union([z.string().max(80), z.boolean()]),
        }),
      )
      .handler(async ({ context: { rt }, input }) => {
        const me = signedIn(rt);
        const def = PREFERENCES.settings.find((s) => s.key === input.key);
        if (!def) throw new ORPCError("BAD_REQUEST", { message: "unknown-preference" });
        if (def.permission && !me.can(def.permission))
          throw new ORPCError("FORBIDDEN", { message: "no-access" });
        if (def.options && !def.options.includes(String(input.value)))
          throw new ORPCError("BAD_REQUEST", { message: "bad-value" });
        const userId = def.scope === "user" ? me.user.id : "";
        await me.write(async (tx) => {
          await tx
            .delete(schema.shellPreference)
            .where(
              and(
                eq(schema.shellPreference.workspaceId, me.workspaceId),
                eq(schema.shellPreference.userId, userId),
                eq(schema.shellPreference.key, input.key),
              ),
            );
          await tx.insert(schema.shellPreference).values({
            workspaceId: me.workspaceId,
            userId,
            key: input.key,
            value: input.value,
            updatedAt: me.now(),
          });
        });
        return { ok: true as const };
      }),
  },

  ...facetRouters,
};
