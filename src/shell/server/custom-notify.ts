import { copy } from "../../custom/copy";
import { notificationKinds } from "../../custom/notifications";
import type { NotificationKindExtension } from "../api/extensions";
import { notifyKind } from "../facets/inbox/server/notify";
import type { RuntimeContext, Tx } from "./runtime";

/** The operator's copy by key; the kinds name only its keys, as tsc checks. */
const words: Readonly<Record<string, { text: string }>> = copy;

type Kind = (typeof notificationKinds)[number];
/** A notification kind src/custom/notifications.ts declares. */
export type CustomKindId = Kind["id"];
/** The params a kind's message takes, from its copy entry. */
export type CustomKindParams<K extends CustomKindId> = Record<
  (typeof copy)[Extract<Kind, { id: K }>["message"]]["params"][number],
  string
>;

export interface NotifyOptions<K extends CustomKindId> {
  /** People by user id (members of the workspace only), or the workspace's admins, or every member. */
  to: readonly string[] | "admins" | "members";
  params: CustomKindParams<K>;
  /** The id the kind's detail page takes; null for a kind whose page takes none. */
  target?: string | null;
}

/**
 * Records a src/custom/ notification inside the caller's write: the inbox row and the email per each person's
 * choice, and the digest after. The kind and its params are checked against src/custom/ by tsc.
 */
export async function notify<K extends CustomKindId>(
  rt: RuntimeContext,
  tx: Tx,
  kind: K,
  options: NotifyOptions<K>,
): Promise<void> {
  const def: NotificationKindExtension | undefined = (
    notificationKinds as readonly NotificationKindExtension[]
  ).find((k) => k.id === kind);
  if (!def) throw new Error(`src/custom/notifications.ts declares no kind ${kind}`);
  await notifyKind(
    rt,
    tx,
    {
      id: def.id,
      channels: def.channels,
      defaultOn: def.defaultOn,
      message: words[def.message]!.text,
      detail: def.detail ?? null,
    },
    options.to,
    options.params,
    options.target ?? null,
  );
}
