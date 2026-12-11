import {
  and,
  asc,
  eq,
  getTableColumns,
  gte,
  inArray,
  is,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { alias, PgTable, type AnyPgColumn } from "drizzle-orm/pg-core";
import { BILLING, PREFERENCES } from "../../../generated/config";
import { MODULE_CONFIG, tables, type RuntimeContext } from "../../../shell/api/server";
import type { ResolvedReport } from "../shared/definition";
import { MAX_CATEGORIES } from "../shared/limits";
import { isCurrencyCode, minorDigitsOf } from "../shared/money";
import { ageCuts, ageKeys, bucketKey, previousWindow, rangeWindow } from "../shared/ranges";
import {
  OTHER,
  shapeResult,
  type GroupedRow,
  type RefRecords,
  type ReportResult,
} from "../shared/result";
import type { ReportDimension, ReportMeasure, ReportSource, TableName } from "../shared/source";

// ============================================================================
// THE REPORT QUERY
//
// One grouped SELECT per run over the source's table, in the caller's
// workspace (and, for a personal source, the reader's own rows), plus one for
// the total and one for the previous period's total. Every column name comes
// from the source and is checked against the table before any SQL is built;
// every value is a bound parameter; the only literal text is a date bucket
// from the closed set. A source whose table or columns do not exist fails
// closed with an error, never a query. A reference names a record only when
// that record is in the reader's workspace (and, for a personal table, theirs)
// and the reader holds the referenced entity's permission; any other
// reference counts under Other.
// ============================================================================

/** The most grouped rows one run reads; a run past it is marked truncated. */
export const MAX_GROUPED_ROWS = 5_000;

/** Who the figures are for: the workspace, the reader (for personal sources) and the clock. */
export interface QueryScope {
  /** The workspace whose rows count. */
  workspaceId: string;
  /** The reader; a personal source counts only their rows, and none without a reader. */
  userId: string | null;
  /** The app's clock, for periods and ages. */
  now: Date;
  /** Where to read: the request's database or its transaction. */
  db: RuntimeContext["db"];
  /** Whether the reader holds a permission: a referenced entity's names need its read permission. */
  can(permission: string): boolean;
}

export class SourceTableError extends Error {}

/** The source's table and a checked column lookup. */
export function sourceTable(source: ReportSource): {
  table: PgTable;
  column(name: string): AnyPgColumn;
} {
  return checkedTable(source.id, source.table);
}

/** A table of the app's schema by its export name, under an alias when given, with a checked column lookup. */
function checkedTable(
  owner: string,
  name: TableName,
  as?: string,
): {
  table: PgTable;
  /** The table as a FROM item in raw SQL, with its alias. */
  from: SQL;
  column(name: string): AnyPgColumn;
  has(name: string): boolean;
} {
  const found: unknown = (tables as Record<string, unknown>)[name];
  if (!is(found, PgTable)) throw new SourceTableError(`${owner}: ${name} is not a table`);
  const table = as ? alias(found, as) : found;
  const columns = getTableColumns(table) as Record<string, AnyPgColumn>;
  return {
    table,
    // An alias renders as its own name alone, so raw SQL names the table it stands for beside it.
    from: as ? sql`${found} as ${sql.identifier(as)}` : sql`${found}`,
    has: (c) => Object.hasOwn(columns, c),
    column(c) {
      const col = columns[c];
      if (!col) throw new SourceTableError(`${owner}: ${name} has no column ${c}`);
      return col;
    },
  };
}

type RefDimension = Extract<ReportDimension, { kind: "ref" }>;

/** The referenced table of a ref dimension, under its own alias, so a table may reference itself. */
export function refTable(source: ReportSource, d: RefDimension) {
  return checkedTable(`${source.id}.${d.id}`, d.table, `ref_${d.id.replace(/[^A-Za-z0-9]/g, "_")}`);
}

/** The referenced records the reader may see: the workspace's, and for a personal table only their own. */
function refScope(ref: ReturnType<typeof refTable>, scope: QueryScope): SQL[] {
  const out: SQL[] = [eq(ref.column("workspaceId"), scope.workspaceId)];
  if (ref.has("userId"))
    out.push(scope.userId ? eq(ref.column("userId"), scope.userId) : sql`false`);
  return out;
}

type Column = (name: string) => AnyPgColumn;

/** The SQL text of one dimension's key per row: text, or null when the record has none. */
function keyExpression(
  d: ReportDimension,
  column: Column,
  report: ResolvedReport,
  scope: QueryScope,
): SQL {
  const { now } = scope;
  const c = column(d.column);
  switch (d.kind) {
    case "enum":
    case "person":
      return sql`${c}::text`;
    case "boolean":
      return sql`case when ${c} then 'true' when not ${c} then 'false' end`;
    case "date":
      // The bucket is one of five words, checked by the draft's schema, so it is the one literal in the query.
      return sql`to_char(date_trunc(${sql.raw(`'${report.draft.bucket}'`)}, ${c} at time zone 'UTC'), 'YYYY-MM-DD')`;
    case "age": {
      const keys = ageKeys(d.edges);
      const cuts = ageCuts(d.edges, now);
      const whens = cuts.map((cut, i) => sql` when ${c} >= ${cut} then ${keys[i + 1]}`);
      return sql`case when ${c} is null then null when ${c} >= ${now} then ${keys[0]}${sql.join(whens, sql``)} else ${keys.at(-1)} end`;
    }
    case "ref": {
      if (!scope.can(d.permission)) return sql`case when ${c} is null then null else ${OTHER} end`;
      const ref = refTable(report.source, d);
      const readable = and(eq(ref.column("id"), c), ...refScope(ref, scope));
      return sql`case when ${c} is null then null when exists (select 1 from ${ref.from} where ${readable}) then ${c}::text else ${OTHER} end`;
    }
  }
}

/** A ref dimension's readable records for one run: every one, or those the keys name; none without the permission. */
async function refRecords(
  report: ResolvedReport,
  d: ReportDimension | null,
  keys: readonly (string | null)[],
  scope: QueryScope,
): Promise<RefRecords | undefined> {
  if (d?.kind !== "ref" || !scope.can(d.permission)) return undefined;
  const ref = refTable(report.source, d);
  const named = [...new Set(keys.filter((k): k is string => k !== null && k !== OTHER))];
  if (!d.every && !named.length) return { order: [], labels: {} };
  const id = ref.column("id");
  const rows = await scope.db
    .select({ id, name: ref.column(d.name) })
    .from(ref.table)
    .where(and(...refScope(ref, scope), ...(d.every ? [] : [inArray(id, named)])))
    .orderBy(...(d.order ?? []).map((o) => asc(ref.column(o))), asc(ref.column(d.name)), asc(id))
    .limit(d.every ? MAX_CATEGORIES : named.length);
  const order = rows.map((r) => String(r.id));
  const labels = Object.fromEntries(
    rows.map((r) => [String(r.id), String(r.name ?? "").slice(0, 200)]),
  );
  return { order, labels };
}

/** The SQL of the measure over a group: a number, or null when nothing in the group has a value. */
function measureExpression(m: ReportMeasure, column: Column, minorDigits: number): SQL {
  switch (m.op) {
    case "count":
      return sql`count(*)::float8`;
    case "sum":
    case "avg":
    case "min":
    case "max": {
      const c = column(m.column);
      const over = {
        sum: sql`coalesce(sum(${c}), 0)`,
        avg: sql`avg(${c})`,
        min: sql`min(${c})`,
        max: sql`max(${c})`,
      }[m.op];
      // A column in minor units (cents) reads in major units; the divisor is a power of ten from the source.
      return sql`(${over}::float8 / ${10 ** minorDigits})::float8`;
    }
    case "span": {
      const seconds = { minutes: 60, hours: 3_600, days: 86_400 }[m.format];
      return sql`(avg(extract(epoch from (${column(m.to)} - ${column(m.from)}))) / ${seconds})::float8`;
    }
  }
}

/** The rows a run counts: the workspace's (and reader's), the source's own conditions, the filters, the period. */
function conditions(
  report: ResolvedReport,
  column: Column,
  scope: QueryScope,
  window: { from: Date; to: Date } | null,
): SQL[] {
  const { source } = report;
  const out: SQL[] = [eq(column("workspaceId"), scope.workspaceId)];
  // A personal source without a reader counts nothing rather than everyone's rows.
  if (source.owner === "workspace-user")
    out.push(scope.userId ? eq(column("userId"), scope.userId) : sql`false`);
  for (const [name, value] of Object.entries(source.where ?? {})) out.push(eq(column(name), value));
  for (const f of report.filters) {
    const c = column(f.dimension.column);
    if (f.dimension.kind === "boolean") {
      if (f.values.length === 1) out.push(eq(c, f.values[0] === "true"));
    } else out.push(inArray(c, f.values));
  }
  if (window && report.rangeOn) {
    const c = column(report.rangeOn.column);
    out.push(gte(c, window.from), lte(c, window.to));
  }
  return out;
}

/** The currency a money measure counts in, its minor digits, and the condition keeping rows to that currency. */
interface MoneyChoice {
  currency: string;
  minorDigits: number;
  /** Rows in this currency only, for a source whose rows each name theirs. */
  only: SQL | null;
  /** The column naming each row's currency, when the rows do. */
  column: AnyPgColumn | null;
}

/** A workspace setting's value: the workspace's choice, else the setting's default; a setting the app lacks fails. */
async function settingOf(key: string, owner: string, scope: QueryScope): Promise<string> {
  const p = tables.shellPreference;
  const [row] = await scope.db
    .select({ value: p.value })
    .from(p)
    .where(and(eq(p.workspaceId, scope.workspaceId), eq(p.userId, ""), eq(p.key, key)));
  const value =
    row?.value ??
    PREFERENCES.settings.find((s) => s.key === key && s.scope === "workspace")?.default;
  if (!isCurrencyCode(value))
    throw new SourceTableError(`${owner}: no workspace currency setting ${key}`);
  return value;
}

/** A module config value by `<module>.<key>`; one the app lacks fails. */
function configOf(path: string, owner: string): string {
  const at = path.indexOf(".");
  const config = (MODULE_CONFIG as unknown as Record<string, Record<string, unknown> | undefined>)[
    path.slice(0, at)
  ];
  const value = at > 0 ? config?.[path.slice(at + 1)] : undefined;
  if (!isCurrencyCode(value)) throw new SourceTableError(`${owner}: no module currency ${path}`);
  return value;
}

/** Where a measure's money is: its currency, the digits its column keeps below the unit, and rows to count. */
async function moneyOf(
  report: ResolvedReport,
  column: Column,
  table: PgTable,
  counted: SQL | undefined,
  scope: QueryScope,
): Promise<MoneyChoice | null> {
  const m = report.measure;
  if (m.op === "count" || m.op === "span" || m.format !== "money") return null;
  const owner = `${report.source.id}.${m.id}`;
  const spec = m.currency;
  let currency = BILLING.currency;
  let only: SQL | null = null;
  let codes: AnyPgColumn | null = null;
  if (spec && "config" in spec) currency = configOf(spec.config, owner);
  else if (spec && "column" in spec) {
    codes = column(spec.column);
    if (spec.setting) currency = await settingOf(spec.setting, owner, scope);
    else {
      // The currency most counted rows are in; ties go to the first code alphabetically.
      const [top] = await scope.db
        .select({ code: sql<string>`${codes}` })
        .from(table)
        .where(and(counted, sql`${codes} is not null`))
        .groupBy(sql.raw("1"))
        .orderBy(sql`count(*) desc`, sql.raw("1"))
        .limit(1);
      if (isCurrencyCode(top?.code)) currency = top.code;
    }
    only = eq(codes, currency);
  } else if (spec) currency = await settingOf(spec.setting, owner, scope);
  const minorDigits = m.minorDigits === "currency" ? minorDigitsOf(currency) : (m.minorDigits ?? 0);
  return { currency, minorDigits, only, column: codes };
}

const toNumber = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));
const toKey = (v: unknown): string | null => (v === null || v === undefined ? null : String(v));

/** Runs a resolved report: the grouped figures, the total and the previous period's total. */
export async function runQuery(report: ResolvedReport, scope: QueryScope): Promise<ReportResult> {
  const { table, column } = sourceTable(report.source);
  const window = rangeWindow(report.draft.range, scope.now);
  const counted = and(...conditions(report, column, scope, window));
  const money = await moneyOf(report, column, table, counted, scope);
  const inCurrency = (w: SQL | undefined) => (money?.only ? and(w, money.only) : w);
  const where = inCurrency(counted);
  const group = keyExpression(report.groupBy, column, report, scope);
  const split = report.splitBy ? keyExpression(report.splitBy, column, report, scope) : sql`null`;
  const m = report.measure;
  const fixedDigits = "minorDigits" in m && typeof m.minorDigits === "number" ? m.minorDigits : 0;
  const measure = measureExpression(m, column, money?.minorDigits ?? fixedDigits);
  const grouped = await scope.db
    .select({ group, split, value: measure })
    .from(table)
    .where(where)
    .groupBy(...(report.splitBy ? [sql.raw("1"), sql.raw("2")] : [sql.raw("1")]))
    .limit(MAX_GROUPED_ROWS + 1);
  const rows: GroupedRow[] = grouped.slice(0, MAX_GROUPED_ROWS).map((r) => ({
    group: toKey(r.group),
    split: toKey(r.split),
    value: toNumber(r.value),
  }));
  const totalOver = async (w: { from: Date; to: Date } | null) => {
    const [row] = await scope.db
      .select({ value: measure })
      .from(table)
      .where(inCurrency(and(...conditions(report, column, scope, w))));
    return toNumber(row?.value);
  };
  const total = await totalOver(window);
  const previous = window && report.rangeOn ? await totalOver(previousWindow(window)) : null;
  const span =
    window && report.groupBy.kind === "date" && report.rangeOn?.id === report.groupBy.id
      ? {
          first: bucketKey(window.from, report.draft.bucket),
          last: bucketKey(window.to, report.draft.bucket),
        }
      : undefined;
  const refs = {
    group: await refRecords(
      report,
      report.groupBy,
      rows.map((r) => r.group),
      scope,
    ),
    split: await refRecords(
      report,
      report.splitBy,
      rows.map((r) => r.split),
      scope,
    ),
  };
  const shaped = shapeResult(report, rows, { total, previous }, span, refs);
  const result = money
    ? {
        ...shaped,
        money: {
          currency: money.currency,
          excluded: await excludedRows(money, table, counted, scope),
        },
      }
    : shaped;
  return grouped.length > MAX_GROUPED_ROWS ? { ...result, truncated: true } : result;
}

/** How many counted rows a money measure leaves out for being in another currency, or in none. */
async function excludedRows(
  money: MoneyChoice,
  table: PgTable,
  counted: SQL | undefined,
  scope: QueryScope,
): Promise<number> {
  if (!money.column) return 0;
  const c = money.column;
  const [row] = await scope.db
    .select({ n: sql<number>`count(*)::int` })
    .from(table)
    .where(and(counted, or(sql`${c} is null`, ne(c, money.currency))));
  return Number(row?.n ?? 0);
}
