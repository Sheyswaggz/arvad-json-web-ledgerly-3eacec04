import type { RuntimeContext, Tx } from "../../../server/runtime";

/** The audit facet is off: writes leave no audit row. */
export async function recordAudit(
  _rt: RuntimeContext,
  _tx: Tx,
  _event: {
    kind: string;
    entity: string;
    recordId: string;
    summary: Record<string, unknown>;
    previous?: Record<string, unknown>;
  },
) {}

/** Whether a request may read one record of an entity: its read API's checks and the row's scope. */
export type RecordReader = (rt: RuntimeContext, recordId: string) => Promise<boolean>;

/** The audit facet is off: no record activity asks who may read a record. */
export function registerRecordReader(_entity: string, _reader: RecordReader) {}
