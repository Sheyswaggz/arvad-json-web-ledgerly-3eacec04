import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { RouterClient } from "@orpc/server";
import { createTanstackQueryUtils, generateOperationKey } from "@orpc/tanstack-query";
import type { QueryKey } from "@tanstack/react-query";
import type { AppRouter } from "../../generated/router";

const WORKSPACE_KEY = "app.workspace";

/** The workspace the visitor acts in; the server checks their membership on every request. */
export const currentWorkspace = {
  get: (): string | null =>
    typeof localStorage === "undefined" ? null : localStorage.getItem(WORKSPACE_KEY),
  set: (id: string) => localStorage.setItem(WORKSPACE_KEY, id),
};

const link = new RPCLink({
  url: () => `${window.location.origin}/rpc`,
  headers: () => {
    const ws = currentWorkspace.get();
    return { "x-csrf-token": "orpc", ...(ws ? { "x-app-workspace": ws } : {}) };
  },
});
export const client: RouterClient<AppRouter> = createORPCClient(link);

/** Whose cached answers these are: every query key starts with them, so no answer outlives its mode, workspace or person. */
export interface QueryScope {
  /** The mode the visitor sees. */
  mode: string;
  /** The workspace they act in. */
  workspaceId: string;
  /** The signed-in person. */
  userId: string;
}

let scope: QueryScope | null = null;

/** Set by the signed-in frame before its pages render; null when signed out, where answers belong to nobody. */
export function setQueryScope(next: QueryScope | null) {
  scope = next;
}

/** `[mode, workspaceId, userId]`: the start of every query key; nulls on a signed-out page. */
export function scopeKey(): readonly [string | null, string | null, string | null] {
  return scope ? [scope.mode, scope.workspaceId, scope.userId] : [null, null, null];
}

/**
 * The key of a procedure's answer: the scope, then oRPC's own key for the path and input. Shell code and module
 * code (through `orpc`) reach the same cache entry for the same call, so one invalidation refreshes both.
 */
export function queryKeyOf(path: readonly string[], input?: unknown): QueryKey {
  return [...scopeKey(), ...generateOperationKey(path, { type: "query", input })];
}

/** Every answer under a procedure path (`["probe"]`, `["shell", "inbox"]`) in the scope, to invalidate together. */
export function familyKey(path: readonly string[]): QueryKey {
  return [...scopeKey(), path];
}

const KEYS = new Set([
  "key",
  "queryKey",
  "infiniteKey",
  "experimental_streamedKey",
  "experimental_liveKey",
]);
const OPTIONS = new Set([
  "queryOptions",
  "infiniteOptions",
  "experimental_streamedOptions",
  "experimental_liveOptions",
]);

/** oRPC's query utilities with every key it builds prefixed by the scope at the moment it is built. */
function scoped<T extends object>(utils: T): T {
  return new Proxy(utils, {
    get(target, prop, receiver) {
      const value: unknown = Reflect.get(target, prop, receiver);
      if (
        typeof prop !== "string" ||
        value === null ||
        (typeof value !== "object" && typeof value !== "function")
      )
        return value;
      const nested = scoped(value);
      if (typeof value !== "function" || (!KEYS.has(prop) && !OPTIONS.has(prop))) return nested;
      // A procedure may share a utility's name (`key`), so the wrapper stays a router node for property reads.
      return new Proxy(nested as (...args: unknown[]) => unknown, {
        apply(fn, self, args) {
          const out = Reflect.apply(fn, self, args) as QueryKey | { queryKey: QueryKey };
          if (KEYS.has(prop)) return [...scopeKey(), ...(out as QueryKey)];
          const options = out as { queryKey: QueryKey };
          return { ...options, queryKey: [...scopeKey(), ...options.queryKey] };
        },
      });
    },
  });
}

export const orpc = scoped(createTanstackQueryUtils(client));

/** Calls a procedure by its path in the app router (registries name procedures by path). */
export function callPath(
  path: readonly string[],
  input?: unknown,
  options?: { signal?: AbortSignal },
): Promise<unknown> {
  let node: unknown = client;
  for (const key of path) node = (node as Record<string, unknown>)[key];
  return (node as (i?: unknown, o?: { signal?: AbortSignal }) => Promise<unknown>)(input, options);
}
