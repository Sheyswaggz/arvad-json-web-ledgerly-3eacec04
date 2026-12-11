import type { MessageKey } from "../../../shell/api/client";
import { resolveDefinition, type ReportDraft, type ResolvedReport } from "./definition";
import { type ReportSource, type TableName } from "./source";

// A source and drafts for the shared logic's tests. Its labels are plain strings the tests read back as keys.

const key = (k: string) => k as MessageKey;

export const SOURCE: ReportSource = {
  id: "test.deals",
  label: key("test.deals"),
  description: key("test.dealsLead"),
  module: key("test.module"),
  table: "testDeal" as TableName,
  owner: "workspace",
  permission: "test.read",
  measures: [
    { id: "count", label: key("test.count"), op: "count" },
    { id: "value", label: key("test.value"), op: "sum", column: "value", format: "money" },
    { id: "avg", label: key("test.avg"), op: "avg", column: "value", format: "money" },
    {
      id: "billed",
      label: key("test.billed"),
      op: "sum",
      column: "amount",
      format: "money",
      minorDigits: "currency",
      currency: { column: "currency" },
    },
    {
      id: "response",
      label: key("test.response"),
      op: "span",
      from: "openedAt",
      to: "answeredAt",
      format: "hours",
    },
  ],
  dimensions: [
    {
      id: "stage",
      label: key("test.stage"),
      kind: "enum",
      column: "stage",
      values: { lead: key("test.lead"), won: key("test.won"), lost: key("test.lost") },
    },
    { id: "owner", label: key("test.owner"), kind: "person", column: "owner" },
    {
      id: "hot",
      label: key("test.hot"),
      kind: "boolean",
      column: "hot",
      yes: key("test.yes"),
      no: key("test.no"),
    },
    { id: "created", label: key("test.created"), kind: "date", column: "createdAt" },
    { id: "aging", label: key("test.aging"), kind: "age", column: "dueAt", edges: [30, 60, 90] },
    {
      id: "phase",
      label: key("test.phase"),
      kind: "ref",
      column: "phaseId",
      table: "testPhase" as TableName,
      name: "name",
      permission: "test.read",
      order: ["position"],
    },
    {
      id: "region",
      label: key("test.region"),
      kind: "ref",
      column: "regionId",
      table: "testRegion" as TableName,
      name: "name",
      permission: "test.read",
      every: true,
    },
  ],
  templates: [
    {
      id: "byStage",
      name: key("test.byStage"),
      description: key("test.byStageLead"),
      measure: "count",
      groupBy: "stage",
      chart: "bar",
    },
  ],
};

export const draft = (over: Partial<ReportDraft> = {}): ReportDraft => ({
  source: "test.deals",
  measure: "count",
  groupBy: "stage",
  bucket: "month",
  splitBy: null,
  filters: [],
  range: "all",
  rangeOn: null,
  chart: "bar",
  sort: "natural",
  ...over,
});

/** A draft resolved against the test source; a draft that does not resolve fails the test. */
export function resolvedOf(over: Partial<ReportDraft> = {}): ResolvedReport {
  const r = resolveDefinition(draft(over), SOURCE);
  if (!r.ok) throw new Error(r.problem);
  return r.report;
}

/** A translator that answers with the key and its params, so a test reads which copy a label used. */
export const echo = (k: string, params: Record<string, string> = {}) =>
  Object.keys(params).length
    ? `${k}(${Object.entries(params)
        .map(([p, v]) => `${p}=${v}`)
        .join(",")})`
    : k;
