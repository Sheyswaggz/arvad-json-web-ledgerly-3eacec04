import type { MessageKey } from "../../../shell/api/client";
import type { tables } from "../../../shell/api/server";

// ============================================================================
// REPORT SOURCES
//
// What a module offers the report builder: one entity's table, the numbers it
// can measure, the fields it can group and filter by, and the reports it
// suggests. A module exports `reportSources` from its
// `shared/report-sources.ts`; the domain finds every present module's file
// (catalog.ts), so a source exists exactly when its module does. Everything
// here is data: the client draws the builder from it and the server builds
// SQL from it, checking each column against the table at run time.
// ============================================================================

/** A table of the app's schema, by its export name (`crmDeal`). */
export type TableName = Extract<keyof typeof tables, string>;

/** How a measure's numbers read: plain, as an amount of money, or as a length of time. */
export type MeasureFormat = "number" | "money" | "minutes" | "hours" | "days";

/**
 * Where a money measure's currency comes from: a value of the module's config (`crm.currency` reads
 * `MODULE_CONFIG.crm.currency`), a workspace setting's key, or a column holding each row's ISO 4217 code. With a
 * column, a run counts the rows in one currency only: the workspace setting's when `setting` names one, else the
 * currency most counted rows are in. Without any, money is in the app's billing currency.
 */
export type CurrencyOf =
  { config: string } | { setting: string } | { column: string; setting?: string };

export type ReportMeasure =
  | {
      /** Unique within the source. */
      id: string;
      /** The measure's name in the builder and on the axis. */
      label: MessageKey;
      op: "count";
    }
  | {
      id: string;
      label: MessageKey;
      /** Sum, mean, least or greatest of a numeric column over the rows in each group. */
      op: "sum" | "avg" | "min" | "max";
      /** The table column (the drizzle property, `amount`). */
      column: string;
      format: MeasureFormat;
      /**
       * Decimal places the column stores below the figure's unit: 2 for money kept in cents, or "currency" for the
       * currency's own minor unit (2 for USD, 0 for JPY). None: the column holds whole units.
       */
      minorDigits?: number | "currency";
      /** For money: where its currency comes from. */
      currency?: CurrencyOf;
    }
  | {
      id: string;
      label: MessageKey;
      /** The mean time from one date column to another, over rows where both are set. */
      op: "span";
      from: string;
      to: string;
      format: "minutes" | "hours" | "days";
    };

export type ReportDimension =
  | {
      id: string;
      label: MessageKey;
      kind: "enum";
      column: string;
      /** Every value in the order the builder lists it, each with its label. */
      values: Record<string, MessageKey>;
    }
  | {
      id: string;
      label: MessageKey;
      kind: "boolean";
      column: string;
      yes: MessageKey;
      no: MessageKey;
    }
  | {
      id: string;
      label: MessageKey;
      /** A member of the workspace, shown by name. */
      kind: "person";
      column: string;
    }
  | {
      id: string;
      label: MessageKey;
      /** A date column, grouped by day, week, month, quarter or year, and the column a date range applies to. */
      kind: "date";
      column: string;
    }
  | {
      id: string;
      label: MessageKey;
      /**
       * Days since a date column, in buckets ending at each edge: [30, 60, 90] groups dates still ahead, 1 to 30
       * days past, 31 to 60, 61 to 90 and more than 90 (receivables aging).
       */
      kind: "age";
      column: string;
      edges: readonly number[];
    }
  | {
      id: string;
      label: MessageKey;
      /**
       * A reference to another record (a deal's stage), shown by that record's name. The server reads names only
       * of the reader's workspace's records, and only when the reader holds `permission`; any other reference
       * groups as "Other".
       */
      kind: "ref";
      /** The referencing column (`stageId`). */
      column: string;
      /** The referenced entity's table. */
      table: TableName;
      /** The referenced table's column that names a record. */
      name: string;
      /** The permission a person needs to read the referenced records (the owning module's read permission). */
      permission: string;
      /** The referenced table's columns its records are ordered by (`["pipelineId", "position"]`); else by name. */
      order?: readonly string[];
      /** Whether every readable referenced record is a row, zero when nothing refers to it (a pipeline's stages). */
      every?: boolean;
    };

export type DimensionKind = ReportDimension["kind"];

/** The groupings a dimension of each kind offers as a report's rows or its split. */
export const GROUPABLE: Record<
  DimensionKind,
  { groupBy: boolean; splitBy: boolean; filter: boolean }
> = {
  enum: { groupBy: true, splitBy: true, filter: true },
  boolean: { groupBy: true, splitBy: true, filter: true },
  person: { groupBy: true, splitBy: true, filter: true },
  date: { groupBy: true, splitBy: false, filter: false },
  age: { groupBy: true, splitBy: false, filter: false },
  ref: { groupBy: true, splitBy: true, filter: false },
};

/** A report the source suggests in the library: a name, a description and the choices it starts with. */
export interface ReportTemplate {
  /** Unique within the source. */
  id: string;
  name: MessageKey;
  description: MessageKey;
  measure: string;
  groupBy: string;
  bucket?: Bucket;
  splitBy?: string;
  chart: ChartKind;
  range?: RangePreset;
  rangeOn?: string;
  /** `<dimension>:<value>` filters. */
  filters?: readonly string[];
}

export interface ReportSource {
  /** `<module>.<name>`; saved reports name it. */
  id: string;
  label: MessageKey;
  description: MessageKey;
  /** The module whose records the source reads, for the library's grouping. */
  module: MessageKey;
  table: TableName;
  /** workspace: every row of the workspace; workspace-user: only the reader's own rows. */
  owner: "workspace" | "workspace-user";
  /** The permission a person needs to see this source's numbers (the module's read permission). */
  permission: string;
  /** Rows outside these column values are never counted (won deals only). */
  where?: Readonly<Record<string, string | boolean>>;
  measures: readonly ReportMeasure[];
  dimensions: readonly ReportDimension[];
  templates: readonly ReportTemplate[];
}

export type Bucket = "day" | "week" | "month" | "quarter" | "year";
export const BUCKETS: readonly Bucket[] = ["day", "week", "month", "quarter", "year"];

export type ChartKind = "bar" | "line" | "table";
export const CHART_KINDS: readonly ChartKind[] = ["bar", "line", "table"];

export type RangePreset =
  "all" | "last7" | "last30" | "last90" | "last365" | "thisMonth" | "thisQuarter" | "thisYear";
export const RANGE_PRESETS: readonly RangePreset[] = [
  "all",
  "last7",
  "last30",
  "last90",
  "last365",
  "thisMonth",
  "thisQuarter",
  "thisYear",
];

export type SortOrder = "natural" | "valueDesc" | "valueAsc";
export const SORT_ORDERS: readonly SortOrder[] = ["natural", "valueDesc", "valueAsc"];

/** A module's sources, checked for the mistakes types cannot catch: ids, references and unusable choices. */
export function defineReportSources<const S extends readonly ReportSource[]>(sources: S): S {
  for (const s of sources) {
    const problem = sourceProblem(s);
    if (problem) throw new Error(`report source ${s.id}: ${problem}`);
  }
  return sources;
}

/** Why a source cannot be offered, or null. */
export function sourceProblem(s: ReportSource): string | null {
  if (!/^[a-z][a-zA-Z0-9-]*\.[a-zA-Z0-9.-]+$/.test(s.id)) return "the id is not <module>.<name>";
  if (!s.measures.length) return "it has no measure";
  if (!s.dimensions.some((d) => GROUPABLE[d.kind].groupBy))
    return "it has no dimension to group by";
  const twice = (ids: string[]) => ids.find((id, i) => ids.indexOf(id) !== i);
  const measure = twice(s.measures.map((m) => m.id));
  if (measure) return `measure ${measure} is declared twice`;
  const dimension = twice(s.dimensions.map((d) => d.id));
  if (dimension) return `dimension ${dimension} is declared twice`;
  for (const d of s.dimensions) {
    if (d.kind === "enum" && !Object.keys(d.values).length)
      return `dimension ${d.id} has no values`;
    if (
      d.kind === "age" &&
      (!d.edges.length || d.edges.some((e, i) => e <= 0 || (i > 0 && e <= (d.edges[i - 1] ?? 0))))
    )
      return `dimension ${d.id} needs rising edges above zero`;
    if (d.kind === "ref" && !d.name) return `dimension ${d.id} names no column to label by`;
  }
  for (const m of s.measures) {
    if (m.op === "count" || m.op === "span") continue;
    if (m.format !== "money" && (m.currency || m.minorDigits === "currency"))
      return `measure ${m.id} is not money, so it has no currency`;
    if (
      typeof m.minorDigits === "number" &&
      !(Number.isInteger(m.minorDigits) && m.minorDigits >= 0 && m.minorDigits <= 6)
    )
      return `measure ${m.id} needs whole minor digits from 0 to 6`;
    if (m.minorDigits === "currency" && !m.currency)
      return `measure ${m.id} takes its currency's minor digits but names no currency`;
  }
  for (const tpl of s.templates) {
    const problem = templateProblem(s, tpl);
    if (problem) return `template ${tpl.id}: ${problem}`;
  }
  return null;
}

function templateProblem(s: ReportSource, tpl: ReportTemplate): string | null {
  if (!s.measures.some((m) => m.id === tpl.measure))
    return `measure ${tpl.measure} is not declared`;
  const dim = (id: string) => s.dimensions.find((d) => d.id === id);
  const group = dim(tpl.groupBy);
  if (!group || !GROUPABLE[group.kind].groupBy) return `${tpl.groupBy} cannot group`;
  if (tpl.splitBy !== undefined) {
    const split = dim(tpl.splitBy);
    if (!split || !GROUPABLE[split.kind].splitBy || split.id === group.id)
      return `${tpl.splitBy} cannot split`;
  }
  if (tpl.rangeOn !== undefined && dim(tpl.rangeOn)?.kind !== "date")
    return `${tpl.rangeOn} is not a date`;
  return null;
}
