import { setCustomRoles } from "./roles";
import { client, currentWorkspace } from "./rpc";

export type Me = Awaited<ReturnType<typeof client.shell.me>>;

/** Who the visitor is, in which workspace, with what permissions; the workspace choice is kept for the next visit. */
export async function loadMe(): Promise<Me> {
  const me = await client.shell.me();
  if (currentWorkspace.get() !== me.workspaceId) currentWorkspace.set(me.workspaceId);
  setCustomRoles(me.customRoles);
  return me;
}
