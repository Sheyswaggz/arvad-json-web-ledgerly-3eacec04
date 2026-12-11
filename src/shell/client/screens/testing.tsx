import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { ActionEntry, Path } from "../../api/registry-types";
import {
  ScreenProvider,
  SlotProvider,
  type Presence,
  type ScreenHostValue,
  type ScreenLayout,
} from "./context";
import type { ScreenRegistry } from "./registry";

/** A procedure's fixture answer: a value, a function of the input, or an error the call rejects with. */
export type FixtureAnswer = unknown | ((input: unknown) => unknown) | { reject: unknown };

/** What a test host recorded: the calls, the navigations and the URL state it holds. */
export interface TestHostLog {
  calls: { path: string; input: unknown }[];
  navigations: { to: string; params?: Readonly<Record<string, string>> }[];
  runs: string[];
  search: Map<string, unknown>;
  /** The presence each frame of slot 0 last reported. */
  presence: Map<string, Presence>;
}

/**
 * A screen host over fixtures, for a section's own tests: `answers` by procedure path (`crm.deals.list`), a call
 * with no answer rejecting with a server error; `permissions` the person holds (default every source's).
 */
export function screenTestHost(o: {
  registry: Partial<ScreenRegistry> & Pick<ScreenRegistry, "sources">;
  answers?: Readonly<Record<string, FixtureAnswer>>;
  permissions?: readonly string[];
  search?: Readonly<Record<string, unknown>>;
  actions?: Readonly<Record<string, ActionEntry>>;
  people?: Readonly<Record<string, string>>;
  home?: boolean;
  screen?: string;
  layout?: ScreenLayout;
}): { host: ScreenHostValue; log: TestHostLog } {
  const log: TestHostLog = {
    calls: [],
    navigations: [],
    runs: [],
    search: new Map(Object.entries(o.search ?? {})),
    presence: new Map(),
  };
  const registry: ScreenRegistry = {
    routes: {},
    screens: {},
    links: {},
    blocks: {},
    sections: {},
    home: "none",
    ...o.registry,
  };
  const permissions =
    o.permissions ??
    Object.values(registry.sources).flatMap((s) => (s.permission ? [s.permission] : []));
  const actions = o.actions ?? {};
  const host: ScreenHostValue = {
    registry,
    screen: o.screen ?? "screen",
    person: { name: "Ada Okafor" },
    permissions,
    actions: {
      entry: (id) => actions[id],
      allowed: (id) =>
        !!actions[id] && (!actions[id].permission || permissions.includes(actions[id].permission)),
      run: (id) => void log.runs.push(id),
    },
    navigate: (to, params) => void log.navigations.push({ to, ...(params ? { params } : {}) }),
    search: {
      read: (key) => log.search.get(key),
      write: (key, value) => void log.search.set(key, value),
    },
    call: async (path: Path, input?: unknown) => {
      const key = path.join(".");
      log.calls.push({ path: key, input });
      const answers = o.answers ?? {};
      if (!(key in answers)) throw Object.assign(new Error("no fixture"), { status: 500 });
      const answer = answers[key];
      if (answer && typeof answer === "object" && "reject" in answer)
        throw (answer as { reject: unknown }).reject;
      return typeof answer === "function" ? (answer as (input: unknown) => unknown)(input) : answer;
    },
    people: new Map(Object.entries(o.people ?? {})),
    home: o.home ?? false,
    layout: o.layout ?? { seeded: true, read: () => undefined, write: () => {} },
  };
  return { host, log };
}

/** A query client that never retries, so a failing fixture shows its error state at once. */
export const testQueryClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });

/** The providers a section renders under in a test: a query client, the host, and slot 0 that logs presence. */
export function ScreenTestFrame({
  host,
  log,
  client,
  children,
}: {
  host: ScreenHostValue;
  log?: TestHostLog;
  client: QueryClient;
  children?: ReactNode;
}) {
  return (
    <QueryClientProvider client={client}>
      <ScreenProvider value={host}>
        <SlotProvider
          value={{
            index: 0,
            report: (frame, presence) =>
              presence === null ? log?.presence.delete(frame) : log?.presence.set(frame, presence),
          }}
        >
          {children}
        </SlotProvider>
      </ScreenProvider>
    </QueryClientProvider>
  );
}
