import { RAISED_BY_JOB } from "../../generated/server-registry";
import { notifyKind, type DeliveredKind } from "../facets/inbox/server/notify";
import type { RuntimeContext, Tx } from "./runtime";

/** A notification kind a present manifest declares as raised by one of its jobs. */
export type RaisedKindId = keyof typeof RAISED_BY_JOB;

/** A raised kind as delivery reads it: its delivery, and who receives it unless the caller names people. */
export interface RaisedKind extends DeliveredKind {
  to: { field: string } | "admins" | "members";
}

export interface RaiseOptions {
  /**
   * The record the notification is about: its id is the target (the kind's route param), its title, name or label
   * fills {{title}}, and a kind sent to `{ field }` reaches the person that field holds.
   */
  record?: Record<string, unknown>;
  /** People by user id (members of the workspace only), or the workspace's admins, or every member, in place of the kind's `to`. */
  to?: readonly string[] | "admins" | "members";
  /** The message's params: {{name}} (empty unless given, since a job acts for no person) and {{title}}. */
  params?: { name?: string; title?: string };
  /** The id the kind's route takes, in place of the record's; null for none. */
  target?: string | null;
}

const text = (v: unknown) => (typeof v === "string" ? v : undefined);

/**
 * Records a raised kind inside the job's write: the inbox row and the email per each person's choice, and the
 * digest after. Throws outside a job, since only job code raises a kind.
 */
export async function raiseKind(
  rt: RuntimeContext,
  tx: Tx,
  kind: RaisedKind,
  options: RaiseOptions = {},
): Promise<void> {
  if (rt.role !== "system" || rt.user !== null)
    throw new Error(`${kind.id} is raised only by a job`);
  const record = options.record ?? {};
  const to =
    options.to ??
    (typeof kind.to === "object"
      ? [text(record[kind.to.field])].filter((id): id is string => !!id)
      : kind.to);
  const params = {
    name: options.params?.name ?? "",
    title:
      options.params?.title ?? text(record.title) ?? text(record.name) ?? text(record.label) ?? "",
  };
  const target = options.target !== undefined ? options.target : (text(record.id) ?? null);
  await notifyKind(rt, tx, kind, to, params, target);
}

/**
 * Raises a notification kind a manifest declares with a job as its trigger, from job code inside `rt.write`:
 * `await rt.write((tx) => raise(rt, tx, "crm.dealStale", { record: deal }))`. The kind id is checked by tsc
 * against the present manifests.
 */
export async function raise(
  rt: RuntimeContext,
  tx: Tx,
  kind: RaisedKindId,
  options: RaiseOptions = {},
): Promise<void> {
  const def = (RAISED_BY_JOB as Record<string, Omit<RaisedKind, "id"> & { job: string }>)[kind];
  if (!def) throw new Error(`no manifest declares a raised kind ${String(kind)}`);
  await raiseKind(
    rt,
    tx,
    {
      id: kind,
      channels: def.channels,
      defaultOn: def.defaultOn,
      message: def.message,
      detail: def.detail,
      to: def.to,
    },
    options,
  );
}
