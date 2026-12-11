import { useQuery } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { SHELL_FACETS } from "../../generated/config";
import { callPath, queryKeyOf } from "./rpc";

/** The workspace's people by user id, for showing a person field as a name: the members, or just the visitor. */
export function usePeople(): Map<string, string> {
  const { me } = useRouteContext({ from: "/_app" });
  const members = useQuery({
    queryKey: queryKeyOf(["shell", "workspaces", "members"]),
    enabled: SHELL_FACETS.workspaces,
    queryFn: () =>
      callPath(["shell", "workspaces", "members"]) as Promise<{ id: string; name: string }[]>,
  });
  return new Map([
    [me.user.id, me.user.name],
    ...(members.data ?? []).map((m) => [m.id, m.name] as [string, string]),
  ]);
}
