import { and, eq } from "drizzle-orm";
import { formatMoney } from "../../../domains/accounting/shared/money";
import { tables, type RuntimeContext, type Tx } from "../../../shell/api/server";

// The words the module's emails and files fill their copy with. Dates print in UTC, the app's clock.

export const day = (at: Date | null): string =>
  at
    ? at.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";

export const money = formatMoney;

/** The workspace's name, which signs the emails. */
export async function workspaceName(rt: RuntimeContext, tx: Tx): Promise<string> {
  const w = tables.shellWorkspace;
  const [row] = await tx
    .select({ name: w.name })
    .from(w)
    .where(and(eq(w.id, rt.workspaceId)))
    .limit(1);
  return row?.name ?? "";
}

/** Queues an email to a customer, sent through the email adapter once the surrounding write commits. */
export function emailCustomer(
  rt: RuntimeContext,
  kind: string,
  to: string,
  subject: string,
  text: string,
): void {
  rt.send({
    adapter: "email",
    kind: `invoices.${kind}`,
    recipient: to,
    payload: { subject, text },
    redact: false,
  });
}
