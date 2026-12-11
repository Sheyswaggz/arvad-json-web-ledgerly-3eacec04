import { and, eq, inArray, isNull } from "drizzle-orm";
import { tables, type RuntimeContext } from "../../../shell/api/server";
import { nextNumberFor, refreshInvoice } from "./documents";

// The module's jobs. A create goes through the shell's own handler, which leaves every server-owned field at its
// default (a draft with zero figures and no number); the job after it gives the new document its number.

interface AfterCreate {
  recordId: string | null;
}

/** After an invoice is created: its number, unless one was given meanwhile. */
export async function numberInvoice(rt: RuntimeContext, data?: AfterCreate) {
  const id = data?.recordId;
  if (!id) return;
  const t = tables.invoicesInvoice;
  await rt.write(async (tx) => {
    const number = await nextNumberFor(rt, tx, "invoice");
    await tx
      .update(t)
      .set({ number, updatedAt: rt.now() })
      .where(and(eq(t.workspaceId, rt.workspaceId), eq(t.id, id), isNull(t.number)));
  });
}

/** After an estimate is created: its number, unless one was given meanwhile. */
export async function numberEstimate(rt: RuntimeContext, data?: AfterCreate) {
  const id = data?.recordId;
  if (!id) return;
  const t = tables.invoicesEstimate;
  await rt.write(async (tx) => {
    const number = await nextNumberFor(rt, tx, "estimate");
    await tx
      .update(t)
      .set({ number, updatedAt: rt.now() })
      .where(and(eq(t.workspaceId, rt.workspaceId), eq(t.id, id), isNull(t.number)));
  });
}

/** Every night in each workspace: each open invoice's status and aging on the new day, so overdue ones turn overdue. */
export async function nightly(rt: RuntimeContext) {
  const t = tables.invoicesInvoice;
  const open = await rt.db
    .select({ id: t.id })
    .from(t)
    .where(
      and(eq(t.workspaceId, rt.workspaceId), inArray(t.status, ["sent", "partial", "overdue"])),
    );
  for (const { id } of open) await rt.write((tx) => refreshInvoice(rt, tx, id));
  return { workspaceId: rt.workspaceId, refreshed: open.length };
}
