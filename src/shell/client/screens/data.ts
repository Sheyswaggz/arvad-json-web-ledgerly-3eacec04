import { showToast } from "@app/ds";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { AUDIT_ACTIVITY } from "../../../generated/registry";
import type { Path } from "../../api/registry-types";
import type { Trend } from "../../kit/StatCard";
import type { Tone } from "../../kit/StatusPill";
import { toastError } from "../errors";
import { t, type MessageKey } from "../i18n";
import { familyKey, queryKeyOf } from "../rpc";
import { holds, useScreenHost } from "./context";
import type {
  ActivitySourceEntry,
  AggregateSourceEntry,
  ListSourceEntry,
  SourceEntry,
} from "./registry";
import type { AggregateBinding, Binding, RowAction, Sort } from "./spec";

/** What a section shows: loading, failed, no rows, no rows for its search, rows, or nothing for this person. */
export type SectionState = "loading" | "error" | "empty" | "noResults" | "ready" | "denied";

/** A row of a list source: its id and its outputs by field. */
export interface SourceRow {
  id: string;
  [field: string]: unknown;
}

export interface ListState {
  state: SectionState;
  /** At most `limit` rows, in the source's order. */
  rows: readonly SourceRow[];
  /** The source holds more rows than `limit`. */
  more: boolean;
  /** The source as the registry describes it: outputs, selectors, row actions, move and list route. */
  source: ListSourceEntry;
  retry(): void;
}

export interface AggregateState {
  state: SectionState;
  /** The figure now; null until it loads. */
  value: number | null;
  /** The figure at the end of the previous period; null without a trend. */
  previous: number | null;
  /** Twelve points, one per period, oldest first; empty without a trend. */
  series: Trend["series"];
  /** One value per group of the source's groupBy field, with the group's label and tone. */
  breakdown: readonly {
    key: string;
    label: string;
    tone: Tone;
    value: number;
  }[];
  /** The figure as the source reads: money, a duration, a percentage or a number. */
  format(n: number): string;
  /** "vs last week": what the change compares against; empty without a trend. */
  comparison: string;
  /** Whether a rise is good news; false for a figure such as an overdue count. */
  higherIsBetter: boolean;
  retry(): void;
}

export interface ActivityLine {
  id: string;
  /** Who acted; null for the system. */
  actor: string | null;
  /** What they did, from the audit kind's copy. */
  what: string;
  /** The record's title; null when it has none. */
  record: string | null;
  at: string;
  /** The record's detail page, when the person may open it. */
  href?: string;
}

export interface ActivityState {
  state: SectionState;
  lines: readonly ActivityLine[];
  retry(): void;
}

interface ListAnswer {
  rows: SourceRow[];
  next: string | null;
}

/** The most rows a list section asks for: a board's or a calendar's whole read. */
export const LIST_LIMIT_MAX = 200;

function entryOf<K extends SourceEntry["kind"]>(
  sources: Readonly<Record<string, SourceEntry>>,
  id: string,
  kind: K,
): Extract<SourceEntry, { kind: K }> {
  const entry = sources[id];
  if (!entry || entry.kind !== kind) throw new Error(`${id} is not a present ${kind} source`);
  return entry as Extract<SourceEntry, { kind: K }>;
}

/** The input of one page of a list source: its selector only through its own procedure, empty values left out. */
export function listInputOf(
  entry: ListSourceEntry,
  binding: Binding,
  o: { q: string; sort: Sort | "none" },
  cursor: string | null,
): Record<string, unknown> {
  if (entry.input === "list" && binding.selector !== "all")
    throw new Error(`${binding.source} serves no selector but all`);
  const q = o.q.trim();
  return {
    ...(entry.input === "source" ? { selector: binding.selector } : {}),
    ...(q ? { q } : {}),
    ...(o.sort !== "none" ? { sort: o.sort } : {}),
    ...(cursor ? { cursor } : {}),
  };
}

/** A list section's state from its query: denied, loading, error, then empty or no results by its search. */
export function listStateOf(q: {
  allowed: boolean;
  pending: boolean;
  error: boolean;
  rows: number;
  search: string;
}): SectionState {
  if (!q.allowed) return "denied";
  if (q.error) return "error";
  if (q.pending) return "loading";
  if (q.rows > 0) return "ready";
  return q.search.trim() ? "noResults" : "empty";
}

/** Rows of a list source through a binding: the first `limit` in the source's order, for this person. */
export function useListSource(
  b: Binding,
  o: { q: string; sort: Sort | "none"; limit: number },
): ListState {
  const host = useScreenHost();
  const entry = entryOf(host.registry.sources, b.source, "list");
  const allowed = holds(host.permissions, entry.permission);
  const limit = Math.max(1, Math.min(o.limit, LIST_LIMIT_MAX));
  const first = listInputOf(entry, b, o, null);
  const query = useQuery({
    queryKey: [...queryKeyOf(entry.path, first), { limit }],
    enabled: allowed,
    // A changed search, sort or selector keeps the rows drawn until its answer lands, so the toolbar stays.
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) => {
      const rows: SourceRow[] = [];
      let cursor: string | null = null;
      do {
        const page = (await host.call(entry.path, listInputOf(entry, b, o, cursor))) as ListAnswer;
        rows.push(...page.rows);
        cursor = page.next;
      } while (cursor && rows.length <= limit && !signal.aborted);
      return {
        rows: rows.slice(0, limit),
        more: rows.length > limit || !!cursor,
      };
    },
  });
  const rows = query.data?.rows ?? [];
  return {
    state: listStateOf({
      allowed,
      pending: query.isPending,
      error: query.isError && !query.data,
      rows: rows.length,
      search: o.q,
    }),
    rows,
    more: query.data?.more ?? false,
    source: entry,
    retry: () => void query.refetch(),
  };
}

const UNITS: Record<NonNullable<AggregateSourceEntry["unit"]>, Intl.NumberFormatOptions["unit"]> = {
  seconds: "second",
  minutes: "minute",
  hours: "hour",
  days: "day",
};

/** How an aggregate's figure reads; money in whole currency units, so a stat card's figure never wraps. */
export function aggregateFormat(entry: AggregateSourceEntry): (n: number) => string {
  if (entry.show === "money" && entry.money) {
    const whole = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: entry.money.currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
    const scale = 10 ** entry.money.minorDigits;
    return (n) => whole.format(Math.round(n) / scale);
  }
  if (entry.show === "percent") {
    const percent = new Intl.NumberFormat("en-US", {
      style: "percent",
      maximumFractionDigits: 1,
    });
    return (n) => percent.format(n / 100);
  }
  if (entry.show === "duration") {
    const duration = new Intl.NumberFormat("en-US", {
      style: "unit",
      unit: UNITS[entry.unit ?? "minutes"],
      unitDisplay: "short",
      maximumFractionDigits: 0,
    });
    return (n) => duration.format(n);
  }
  const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
  return (n) => number.format(n);
}

interface AggregateAnswer {
  value: number;
  previous: number | null;
  series: Trend["series"];
  breakdown?: { key: string; value: number }[];
}

/** A section bound to an aggregate output: ready once the output has something to draw. */
export function aggregateStateOf(
  output: AggregateBinding["output"],
  q: {
    allowed: boolean;
    pending: boolean;
    error: boolean;
    answer: AggregateAnswer | undefined;
  },
): SectionState {
  if (!q.allowed) return "denied";
  if (q.error) return "error";
  if (q.pending || !q.answer) return "loading";
  if (output === "series") return q.answer.series.some((p) => p.value !== 0) ? "ready" : "empty";
  if (output === "breakdown") return q.answer.breakdown?.length ? "ready" : "empty";
  if (output === "change") return q.answer.previous === null ? "empty" : "ready";
  return "ready";
}

/** One output of an aggregate source, for this person. */
export function useAggregate(b: AggregateBinding): AggregateState {
  const host = useScreenHost();
  const entry = entryOf(host.registry.sources, b.source, "aggregate");
  const allowed = holds(host.permissions, entry.permission);
  const query = useQuery({
    queryKey: queryKeyOf(entry.path),
    enabled: allowed,
    queryFn: () => host.call(entry.path) as Promise<AggregateAnswer>,
  });
  const answer = query.data;
  const groupLabel = (key: string) => {
    const group = entry.groups?.[key];
    if (group) return { label: t(group.label as MessageKey), tone: group.tone };
    return {
      label: (entry.groupsArePeople && host.people.get(key)) || key,
      tone: "neutral" as const,
    };
  };
  return {
    state: aggregateStateOf(b.output, {
      allowed,
      pending: query.isPending,
      error: query.isError && !answer,
      answer,
    }),
    value: answer?.value ?? null,
    previous: answer?.previous ?? null,
    series: answer?.series ?? [],
    breakdown: (answer?.breakdown ?? []).map((g) => ({
      key: g.key,
      value: g.value,
      ...groupLabel(g.key),
    })),
    format: aggregateFormat(entry),
    comparison: entry.period ? t(`shell.dashboard.vs.${entry.period}` as MessageKey) : "",
    higherIsBetter: entry.higherIsBetter !== false,
    retry: () => void query.refetch(),
  };
}

interface ActivityAnswerLine {
  id: string;
  kind: string;
  title: string | null;
  actor: string | null;
  recordId: string | null;
  createdAt: string;
}

/** An app path with each `$param` filled. */
export function fillPath(to: string, params: Readonly<Record<string, string>>): string {
  return to.replace(/\$([A-Za-z0-9_]+)/g, (_, name: string) =>
    encodeURIComponent(params[name] ?? ""),
  );
}

/** The newest lines of an activity source's record histories, for this person. */
export function useActivity(source: string, limit: number): ActivityState {
  const host = useScreenHost();
  const entry: ActivitySourceEntry = entryOf(host.registry.sources, source, "activity");
  const allowed = holds(host.permissions, entry.permission);
  const query = useQuery({
    queryKey: queryKeyOf(entry.path, { limit }),
    enabled: allowed,
    queryFn: () => host.call(entry.path, { limit }) as Promise<ActivityAnswerLine[]>,
  });
  const route = entry.route && holds(host.permissions, entry.route.permission) ? entry.route : null;
  const lines = (query.data ?? []).slice(0, limit).map((e): ActivityLine => ({
    id: e.id,
    actor: e.actor,
    what: t((AUDIT_ACTIVITY[e.kind] ?? e.kind) as MessageKey),
    record: e.title,
    at: e.createdAt,
    ...(route && e.recordId ? { href: fillPath(route.to, { [route.param]: e.recordId }) } : {}),
  }));
  return {
    state: listStateOf({
      allowed,
      pending: query.isPending,
      error: query.isError && !query.data,
      rows: lines.length,
      search: "",
    }),
    lines,
    retry: () => void query.refetch(),
  };
}

/** Pressing a row or card: open its record, run one of the source's row actions (with undo), or nothing. */
export function useRowAction(
  source: string,
  a: RowAction,
): { run: (rowId: string) => Promise<void>; allowed: boolean } {
  const host = useScreenHost();
  const queryClient = useQueryClient();
  const entry = entryOf(host.registry.sources, source, "list");
  const route = a.kind === "open" ? host.registry.routes[a.route] : undefined;
  const action = a.kind === "run" ? entry.rowActions[a.api] : undefined;
  if (a.kind === "open" && !route) throw new Error(`${a.route} is not a present detail route`);
  if (a.kind === "run" && !action) throw new Error(`${a.api} is not a row action of ${source}`);
  const allowed =
    a.kind === "open"
      ? holds(host.permissions, route!.permission)
      : a.kind === "run"
        ? holds(host.permissions, action!.permission)
        : false;
  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: familyKey(entry.refresh) }),
    [queryClient, entry.refresh],
  );
  const call = host.call;
  const navigate = host.navigate;
  const run = useCallback(
    async (rowId: string) => {
      if (!allowed) return;
      if (route) return navigate(route.to, { [route.param]: rowId });
      if (!action) return;
      try {
        await call(action.path, { id: rowId });
      } catch (error) {
        toastError(error, undefined, undefined, { mutationKey: [action.path] });
        return;
      }
      await refresh();
      const undo: Path | undefined = action.undo;
      showToast({
        tone: "success",
        title: t("shell.screen.rowActionDone"),
        description: t(action.label as MessageKey),
        ...(undo
          ? {
              action: {
                label: t("shell.screen.undo"),
                onAction: () =>
                  void call(undo, { id: rowId })
                    .then(refresh)
                    .catch((error: unknown) =>
                      toastError(error, undefined, undefined, {
                        mutationKey: [undo],
                      }),
                    ),
              },
            }
          : {}),
      });
    },
    [allowed, route, action, call, navigate, refresh],
  );
  return { run, allowed };
}

/** The outputs of a list source by field: each one's kind, label key, and the enum values' labels and tones. */
export function useOutputs(source: string): ListSourceEntry["outputs"] {
  return entryOf(useScreenHost().registry.sources, source, "list").outputs;
}

/**
 * A board move through the source's declared move: its update API with `{ id, [field]: value }`, then a toast whose
 * Undo writes the lane the card left. Not allowed without a move or without the move's permission.
 */
export function useSourceMove(source: string): {
  move: (rowId: string, to: string, from: string) => Promise<void>;
  allowed: boolean;
} {
  const host = useScreenHost();
  const queryClient = useQueryClient();
  const entry = entryOf(host.registry.sources, source, "list");
  const declared = entry.move;
  const allowed = !!declared && holds(host.permissions, declared.permission);
  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: familyKey(entry.refresh) }),
    [queryClient, entry.refresh],
  );
  const call = host.call;
  const move = useCallback(
    async (rowId: string, to: string, from: string) => {
      if (!allowed || !declared) return;
      const write = (value: string) => call(declared.path, { id: rowId, [declared.field]: value });
      const failed = (error: unknown) =>
        toastError(error, undefined, undefined, {
          mutationKey: [declared.path],
        });
      try {
        await write(to);
      } catch (error) {
        failed(error);
        return;
      }
      await refresh();
      showToast({
        tone: "success",
        title: t("shell.screen.moved"),
        action: {
          label: t("shell.screen.undo"),
          onAction: () => void write(from).then(refresh).catch(failed),
        },
      });
    },
    [allowed, declared, call, refresh],
  );
  return { move, allowed };
}
