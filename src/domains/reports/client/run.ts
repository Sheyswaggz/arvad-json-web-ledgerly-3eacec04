import { useQuery } from "@tanstack/react-query";
import { orpc } from "../../../shell/api/client";
import { sourceById } from "../shared/catalog";
import { resolveDefinition, type ReportDraft, type ResolvedReport } from "../shared/definition";
import { readOutcome, type Outcome } from "../shared/outcome";

/** A draft resolved against its source; null when it names something the app no longer offers. */
export function resolved(draft: ReportDraft | null): ResolvedReport | null {
  if (!draft) return null;
  const r = resolveDefinition(draft, sourceById(draft.source));
  return r.ok ? r.report : null;
}

/**
 * Runs a saved report (no draft) or a draft of it on the server. A run is recorded in the audit log, so it runs
 * once per definition and again only on a push or Retry, not on every focus.
 */
export function useRun(
  id: string,
  draft: ReportDraft | null,
): {
  outcome: Outcome | undefined;
  state: "loading" | "error" | "ready";
  retry(): void;
} {
  const input = draft
    ? {
        id,
        measure: draft.measure,
        groupBy: draft.groupBy,
        bucket: draft.bucket,
        splitBy: draft.splitBy,
        filters: draft.filters,
        range: draft.range,
        rangeOn: draft.rangeOn,
        chart: draft.chart,
        sort: draft.sort,
      }
    : { id };
  const run = useQuery({
    ...orpc.reports.reports.run.queryOptions({ input }),
    refetchOnWindowFocus: false,
    staleTime: 5 * 60_000,
  });
  return {
    outcome: run.data ? readOutcome(run.data.result) : undefined,
    state: run.isPending ? "loading" : run.isError ? "error" : "ready",
    retry: () => void run.refetch(),
  };
}
