import { tables, type RuntimeContext, type Tx } from "../../../shell/api/server";
import { isBalanced, type PostingLine } from "../shared/ledger";

/** One journal entry a module posts: its lines and what they are about. */
export interface JournalEntry {
  /** The entry's key, shared by its lines: `<document id>:<event>`, so one event posts once. */
  entry: string;
  /** The source document's number, as people know it: INV-1042. */
  document: string;
  /** What happened, for the journal's memo column. */
  memo: string;
  currency: string;
  /** The customer the entry is about. */
  customer: string;
  lines: readonly PostingLine[];
}

/** Writes a balanced journal entry inside the caller's transaction; an unbalanced one is refused before any line lands. */
export async function postEntry(rt: RuntimeContext, tx: Tx, e: JournalEntry): Promise<void> {
  if (!isBalanced(e.lines)) throw new Error(`journal entry ${e.entry} does not balance`);
  const now = rt.now();
  await tx.insert(tables.accountingPosting).values(
    e.lines.map((l) => ({
      id: rt.newId("accounting-posting"),
      workspaceId: rt.workspaceId,
      entry: e.entry,
      account: l.account,
      debit: l.debit,
      credit: l.credit,
      currency: e.currency,
      memo: e.memo,
      document: e.document,
      customerId: e.customer,
      postedAt: now,
      createdAt: now,
      updatedAt: now,
    })),
  );
}
