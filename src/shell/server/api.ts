import { ORPCError } from "@orpc/server";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  gt,
  inArray,
  isNull,
  lt,
  ne,
  or,
  sql,
  sum,
  type SQL,
  type SQLWrapper,
} from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import { z } from "zod";
import { sanitizeStoredRichText } from "../../generated/rich-text";
import { AUDIT_BY_API, JOBS_AFTER_API } from "../../generated/server-registry";
import * as schema from "../../server/db/schema";
import { recordAudit, registerRecordReader } from "../facets/audit/server/record";
import { notifyAfter } from "../facets/inbox/server/notify";
import { base, type ShellContext } from "./orpc";
import { checkRate, type RateClass } from "./rates";
import { spamGuardInput, spamVerdict } from "./spam";
import type { RuntimeContext, SignedInUser, Tx } from "./runtime";

// ============================================================================
// PROCEDURES FROM API DEFINITIONS
//
// Every module API becomes one oRPC procedure built here, never by hand:
// signed in (except public reads), the rate class, the permission, then the
// entitlement (a distinct "upgrade" error), and the workspace and user scope
// on every query, including every id the request references. Inputs and
// outputs go through the derived schemas, so nothing leaves the server that
// the Row or PublicRow schema does not describe.
// ============================================================================

type Owner = "workspace" | "user" | "workspace-user" | "global";
type Kind =
  | "text"
  | "integer"
  | "decimal"
  | "boolean"
  | "datetime"
  | "enum"
  | "tags"
  | "ref"
  | "person"
  | "file"
  | "richText";

export interface EntityTable {
  name: string;
  table: PgTable;
  owner: Owner;
  /** API field → table column property. */
  columns: Record<string, string>;
  kinds: Record<string, Kind>;
  /** The values a create leaves out takes: the column kinds' declared defaults (never a time). */
  defaults: Record<string, unknown>;
  search: readonly string[];
  persons: readonly string[];
  refs: readonly string[];
  /** File fields and what each takes; a value must name a file this workspace uploaded. */
  files: Record<string, { accept: readonly string[]; maxBytes: number }>;
  /** Rich-text fields and the most characters of sanitised HTML each stores. */
  richText: Record<string, number>;
  push?: string;
  published?: string;
  /** Published rows are reached only by their id; a public read without one is NOT_FOUND. */
  publishedById?: boolean;
  /** The fields the list API may order by. */
  sortable?: readonly string[];
  /** Each sortable enum field's values in their declared order, which the list sorts by. */
  ranks?: Record<string, readonly string[]>;
  /** Person fields the create stamps with the signed-in person; no write sets them. */
  actors?: readonly string[];
  /** Fields only server code writes: a create stores each one's default (null without one), an update none. */
  serverOwned?: readonly string[];
}

export const defineEntity = <const E extends EntityTable>(e: E) => e;

export interface ApiSpec {
  id: string;
  rate: RateClass;
  permission?: string;
  entitlement?: string;
  /** A demo-only feature's API: it does not exist in production (404). */
  demoOnly?: boolean;
  /** An action that only reads: it records no event and publishes no push topic. */
  reads?: boolean;
  /** A create counted by a plan meter: refused with 402 "limit" once the workspace holds the plan's maximum. */
  meter?: string;
}

type Authed = RuntimeContext & { user: SignedInUser };
const colOf = (e: EntityTable, field: string) =>
  (e.table as unknown as Record<string, AnyPgColumn>)[e.columns[field] ?? field]!;
const tableCol = (e: EntityTable, key: string) =>
  (e.table as unknown as Record<string, AnyPgColumn>)[key]!;

/** The rows a request may see: its workspace, and its user for personal entities. */
function scopeOf(e: Pick<EntityTable, "table" | "owner">, rt: Authed): SQL | undefined {
  const t = e.table as unknown as Record<string, AnyPgColumn>;
  const parts: SQL[] = [];
  if (e.owner === "workspace" || e.owner === "workspace-user")
    parts.push(eq(t.workspaceId!, rt.workspaceId));
  if (e.owner === "user" || e.owner === "workspace-user") parts.push(eq(t.userId!, rt.user.id));
  return parts.length ? and(...parts) : undefined;
}

/** A window on the app's clock a selector names: `overdue` is before now. */
export type DateWindow = "today" | "next7days" | "past30days" | "overdue";

/**
 * A selector's value for one field: equals, not equals, one of, the signed-in person (`$me`, on a person field) or a
 * window on the app's clock. Resolved here from the request, never from the browser.
 */
export type SelectorValue =
  string | boolean | { not: string } | { in: readonly string[] } | { window: DateWindow };

const DAY = 86_400_000;

/** A window's bounds at `now`, the start inclusive and the end exclusive; `today` is the UTC day holding now. */
export function windowBounds(w: DateWindow, now: Date): { from?: Date; to: Date } {
  const t = now.getTime();
  switch (w) {
    case "today": {
      const start = Math.floor(t / DAY) * DAY;
      return { from: new Date(start), to: new Date(start + DAY) };
    }
    case "next7days":
      return { from: now, to: new Date(t + 7 * DAY) };
    case "past30days":
      return { from: new Date(t - 30 * DAY), to: now };
    case "overdue":
      return { to: now };
  }
}

/** The conditions a selector's `where` puts on the request's rows. */
function selectorWhere(
  e: EntityTable,
  rt: Authed,
  where: Readonly<Record<string, SelectorValue>>,
): SQL[] {
  return Object.entries(where).map(([field, v]) => {
    const column = colOf(e, field);
    if (v === "$me" && e.kinds[field] === "person") return eq(column, rt.user.id);
    if (typeof v === "string" || typeof v === "boolean") return eq(column, v);
    if ("not" in v) return or(ne(column, v.not), isNull(column))!;
    if ("in" in v) return v.in.length ? inArray(column, [...v.in]) : sql`false`;
    const { from, to } = windowBounds(v.window, rt.now());
    return and(...(from ? [gte(column, from)] : []), lt(column, to))!;
  });
}

function toRow(e: EntityTable, record: Record<string, unknown>): Record<string, unknown> {
  const row: Record<string, unknown> = { id: record.id };
  for (const [field, key] of Object.entries(e.columns)) {
    const v = record[key];
    row[field] = v instanceof Date ? v.toISOString() : (v ?? null);
  }
  row.createdAt = (record.createdAt as Date).toISOString();
  row.updatedAt = (record.updatedAt as Date).toISOString();
  return row;
}

function toColumns(e: EntityTable, input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [field, value] of Object.entries(input)) {
    // An actor field holds whoever created the record, and a server-owned one what server code wrote, whatever a
    // handler's own input schema lets through.
    if (
      field === "id" ||
      !(field in e.columns) ||
      e.actors?.includes(field) ||
      e.serverOwned?.includes(field)
    )
      continue;
    out[e.columns[field]!] =
      e.kinds[field] === "datetime" && typeof value === "string" ? new Date(value) : value;
  }
  return out;
}

/** People named in the input are members of the request's workspace. */
/**
 * Every file a write names must be one this workspace uploaded, of a type and size the field takes; the stored
 * name, type and size replace what the request claims.
 */
async function checkFiles(e: EntityTable, rt: Authed, tx: Tx, input: Record<string, unknown>) {
  for (const [field, rule] of Object.entries(e.files)) {
    const v = input[field] as { key?: unknown } | null | undefined;
    if (!v || typeof v.key !== "string") continue;
    const [stored] = await tx
      .select({
        key: schema.shellFile.key,
        name: schema.shellFile.name,
        type: schema.shellFile.type,
        size: schema.shellFile.size,
        width: schema.shellFile.width,
        height: schema.shellFile.height,
      })
      .from(schema.shellFile)
      .where(and(eq(schema.shellFile.workspaceId, rt.workspaceId), eq(schema.shellFile.key, v.key)))
      .limit(1);
    if (!stored) throw new ORPCError("BAD_REQUEST", { message: "unknown-file" });
    if (!rule.accept.includes(stored.type) || stored.size > rule.maxBytes)
      throw new ORPCError("BAD_REQUEST", { message: "file-not-allowed" });
    input[field] = stored;
  }
}

/** A rich-text value keeps only the editor's markup, whatever the request sent; past the field's bound it is refused. */
function cleanRichText(e: EntityTable, input: Record<string, unknown>) {
  for (const [field, max] of Object.entries(e.richText)) {
    const v = input[field];
    if (typeof v !== "string") continue;
    const clean = sanitizeStoredRichText(v);
    if (clean.length > max) throw new ORPCError("BAD_REQUEST", { message: "rich-text-too-long" });
    input[field] = clean;
  }
}

async function checkPersons(e: EntityTable, rt: Authed, tx: Tx, input: Record<string, unknown>) {
  const ids = e.persons.map((f) => input[f]).filter((v): v is string => typeof v === "string");
  if (!ids.length) return;
  const found = await tx
    .select({ id: schema.shellMember.userId })
    .from(schema.shellMember)
    .where(
      and(
        eq(schema.shellMember.workspaceId, rt.workspaceId),
        inArray(schema.shellMember.userId, ids),
      ),
    );
  if (found.length !== new Set(ids).size)
    throw new ORPCError("BAD_REQUEST", { message: "unknown-person" });
}

function guard(spec: ApiSpec, rt: RuntimeContext): Authed {
  if (spec.demoOnly && rt.mode === "production") throw new ORPCError("NOT_FOUND");
  checkRate(spec.rate, rt);
  if (!rt.user) throw new ORPCError("UNAUTHORIZED");
  if (spec.permission && !rt.can(spec.permission))
    throw new ORPCError("FORBIDDEN", { message: "no-access" });
  if (spec.entitlement && !rt.entitled(spec.entitlement))
    throw new ORPCError("PAYMENT_REQUIRED", {
      status: 402,
      message: "upgrade",
    });
  return rt as Authed;
}

const PAGE = 50;
/** A list cursor: the last row's creation instant and id, so pages follow the list's order exactly. */
function parseCursor(cursor: string): { at: Date; id: string } | null {
  const [at, id] = cursor.split("|");
  const date = new Date(at ?? "");
  return id && !Number.isNaN(date.getTime()) ? { at: date, id } : null;
}

type SortDir = "asc" | "desc";
type SortValue = string | number | boolean | null;
/** A sorted list's cursor: the order it pages, and the last row's sort value (as the Row holds it), creation instant and id. */
interface SortCursor {
  field: string;
  dir: SortDir;
  value: SortValue;
  at: Date;
  id: string;
}
const SORT_CURSOR = "s.";
const encodeSortCursor = (field: string, dir: SortDir, value: SortValue, at: string, id: string) =>
  SORT_CURSOR + Buffer.from(JSON.stringify([field, dir, value, at, id])).toString("base64url");
function parseSortCursor(cursor: string): SortCursor | null {
  if (!cursor.startsWith(SORT_CURSOR)) return null;
  let parts: unknown;
  try {
    parts = JSON.parse(Buffer.from(cursor.slice(SORT_CURSOR.length), "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!Array.isArray(parts) || parts.length !== 5) return null;
  const [field, dir, value, at, id] = parts as unknown[];
  const date = new Date(typeof at === "string" ? at : "");
  const scalar = value === null || ["string", "number", "boolean"].includes(typeof value);
  return typeof field === "string" &&
    (dir === "asc" || dir === "desc") &&
    scalar &&
    typeof id === "string" &&
    id &&
    !Number.isNaN(date.getTime())
    ? { field, dir, value: value as SortValue, at: date, id }
    : null;
}

// A sorted cursor carries a text value of up to 500 characters (SORTABLE_TEXT_MAX), JSON-escaped and base64url-encoded.
const cursorInput = z.string().max(6000).optional();
const filtersInput = z
  .record(z.string().max(40), z.union([z.string().max(80), z.boolean()]))
  .optional();

/** A list's order: one of the entity's sortable fields, ascending or descending. */
export const sortQuery = <F extends string>(fields: readonly F[]) =>
  z.strictObject({ field: z.enum(fields), dir: z.enum(["asc", "desc"]) });

/** A list API's input over an entity whose list may order by `fields`. */
export const listQueryOf = <F extends string>(fields: readonly F[]) =>
  z
    .strictObject({
      q: z.string().max(80).optional(),
      cursor: cursorInput,
      filters: filtersInput,
      sort: sortQuery(fields).optional(),
    })
    .default({});

export const listQuery = z
  .strictObject({
    q: z.string().max(80).optional(),
    cursor: cursorInput,
    filters: filtersInput,
  })
  .default({});

/** The expression a sorted list orders by: the column, or an enum's position among its declared values. */
function sortExpression(e: EntityTable, field: string): SQL | AnyPgColumn {
  const column = colOf(e, field);
  const ranks = e.ranks?.[field];
  if (!ranks) return column;
  return sql`(case ${column} ${sql.join(
    ranks.map((v, i) => sql`when ${v} then ${i}`),
    sql` `,
  )} end)`;
}

/** The cursor's sort value as the sort expression compares it; undefined when the field cannot hold it. */
function sortOperand(e: EntityTable, field: string, value: SortValue): unknown {
  if (value === null) return null;
  const ranks = e.ranks?.[field];
  if (ranks) {
    const at = ranks.indexOf(String(value));
    return at < 0 ? undefined : at;
  }
  switch (e.kinds[field]) {
    case "datetime": {
      const d = new Date(typeof value === "string" ? value : "");
      return Number.isNaN(d.getTime()) ? undefined : d;
    }
    case "integer":
    case "decimal":
      return typeof value === "number" && Number.isFinite(value) ? value : undefined;
    case "boolean":
      return typeof value === "boolean" ? value : undefined;
    default:
      return typeof value === "string" ? value : undefined;
  }
}

/**
 * The rows after a sorted cursor in the list's order: the sort value (absent values last in both directions), then
 * the newest creation instant, then the greatest id.
 */
function afterSortCursor(e: EntityTable, c: SortCursor): SQL | undefined {
  const column = colOf(e, c.field);
  const created = tableCol(e, "createdAt");
  const id = tableCol(e, "id");
  const tie = or(lt(created, c.at), and(eq(created, c.at), lt(id, c.id)));
  if (c.value === null) return and(isNull(column), tie);
  const operand = sortOperand(e, c.field, c.value);
  if (operand === undefined) throw new ORPCError("BAD_REQUEST", { message: "bad-cursor" });
  const expr = sortExpression(e, c.field);
  // A column compares through its own encoder (a Date, a numeric); an enum's rank is a plain integer.
  const [after, same] =
    expr === column
      ? [c.dir === "asc" ? gt(column, operand) : lt(column, operand), eq(column, operand)]
      : [
          c.dir === "asc" ? gt(expr as SQL, operand) : lt(expr as SQL, operand),
          eq(expr as SQL, operand),
        ];
  return or(after, isNull(column), and(same, tie));
}
/** What a list request names: a search, filters, an order and the cursor of the page before. */
interface ListInput {
  q?: string | undefined;
  cursor?: string | undefined;
  filters?: Record<string, string | boolean> | undefined;
  sort?: { field: string; dir: SortDir } | undefined;
}

/**
 * One page of the request's rows: the search, the filters and `extra.where`, ordered by the request's sort, else
 * `extra.sort`, else newest first.
 */
async function listPage(
  e: EntityTable,
  rt: Authed,
  input: ListInput,
  extra: { where?: SQL[]; sort?: { field: string; dir: SortDir } } = {},
): Promise<{ rows: Record<string, unknown>[]; next: string | null }> {
  const where: (SQL | undefined)[] = [scopeOf(e, rt), ...(extra.where ?? [])];
  if (input.q && e.search.length)
    where.push(
      or(...e.search.map((f) => ilike(colOf(e, f), `%${input.q!.replace(/[%_\\]/g, "\\$&")}%`))),
    );
  for (const [field, value] of Object.entries(input.filters ?? {}))
    if (field in e.columns) where.push(eq(colOf(e, field), value));
  const sort = input.sort ?? extra.sort;
  // The schema names only sortable fields; this holds for a caller that reaches the handler another way.
  if (sort && !(e.sortable ?? []).includes(sort.field))
    throw new ORPCError("BAD_REQUEST", { message: "unsortable" });
  if (input.cursor && sort) {
    const cursor = parseSortCursor(input.cursor);
    // A cursor pages only the order that made it.
    if (!cursor || cursor.field !== sort.field || cursor.dir !== sort.dir)
      throw new ORPCError("BAD_REQUEST", { message: "bad-cursor" });
    where.push(afterSortCursor(e, cursor));
  } else if (input.cursor) {
    if (input.cursor.startsWith(SORT_CURSOR))
      throw new ORPCError("BAD_REQUEST", { message: "bad-cursor" });
    const cursor = parseCursor(input.cursor);
    if (cursor)
      where.push(
        or(
          lt(tableCol(e, "createdAt"), cursor.at),
          and(eq(tableCol(e, "createdAt"), cursor.at), lt(tableCol(e, "id"), cursor.id)),
        ),
      );
  }
  const newest = [desc(tableCol(e, "createdAt")), desc(tableCol(e, "id"))];
  const rows = (await rt.db
    .select()
    .from(e.table)
    .where(and(...where))
    .orderBy(
      ...(sort
        ? [
            sql`${sortExpression(e, sort.field)} ${sort.dir === "asc" ? sql`asc` : sql`desc`} nulls last`,
          ]
        : []),
      ...newest,
    )
    .limit(PAGE + 1)) as Record<string, unknown>[];
  const page = rows.slice(0, PAGE).map((r) => toRow(e, r));
  const last = rows.length > PAGE ? page.at(-1)! : null;
  const next = !last
    ? null
    : sort
      ? encodeSortCursor(
          sort.field,
          sort.dir,
          (last[sort.field] ?? null) as SortValue,
          last.createdAt as string,
          last.id as string,
        )
      : `${last.createdAt as string}|${last.id as string}`;
  return { rows: page, next };
}

const idInput = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
});
const ok = z.strictObject({ ok: z.literal(true) });
/** An action's `None` input: a body that names nothing. */
const none = z.strictObject({});
/** An action's `File` output: what `storeFile` returns, the download the client opens at `href`. */
const file = z.strictObject({
  key: z.string(),
  name: z.string(),
  type: z.string(),
  size: z.int().min(0),
  width: z.int().nullable(),
  height: z.int().nullable(),
  href: z.string().startsWith("/api/shell/files/"),
});

async function afterWrite(
  spec: ApiSpec,
  e: EntityTable,
  rt: Authed,
  tx: Tx,
  op: "create" | "update" | "remove" | "action",
  row: Record<string, unknown>,
  previous?: Record<string, unknown>,
) {
  const audit = AUDIT_BY_API[spec.id];
  if (audit)
    await recordAudit(rt, tx, {
      kind: audit,
      entity: e.name,
      recordId: String(row.id),
      summary: op === "remove" ? {} : row,
      previous,
    });
  await notifyAfter(rt, tx, spec.id, row);
  for (const queue of JOBS_AFTER_API[spec.id] ?? [])
    rt.enqueue(queue, {
      recordId: typeof row.id === "string" ? row.id : null,
      before: previous ?? null,
    });
  if (e.push) rt.push.publish(e.push);
}

/** Whether a request may read one record through the entity's get API: the same checks and row scope, no rate. */
function mayGet(spec: ApiSpec, e: EntityTable) {
  return async (rt: RuntimeContext, id: string) => {
    if (!rt.user || (spec.demoOnly && rt.mode === "production")) return false;
    if (
      (spec.permission && !rt.can(spec.permission)) ||
      (spec.entitlement && !rt.entitled(spec.entitlement))
    )
      return false;
    const [row] = await rt.db
      .select({ id: tableCol(e, "id") })
      .from(e.table)
      .where(and(scopeOf(e, rt as Authed), eq(tableCol(e, "id"), id)))
      .limit(1);
    return !!row;
  };
}

/** A public route's tenant: a workspace slug. */
const tenantSlug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/);

/**
 * The workspace a signed-out call on a public route reaches: its rate class first, then the workspace by slug, then
 * the record by id among that workspace's published rows; NOT_FOUND when either is missing.
 */
async function publishedWorkspace(
  spec: ApiSpec,
  rt: RuntimeContext,
  e: EntityTable,
  tenant: string,
  id: string,
): Promise<string> {
  if (spec.demoOnly && rt.mode === "production") throw new ORPCError("NOT_FOUND");
  checkRate(spec.rate, rt);
  const [workspace] = await rt.db
    .select({ id: schema.shellWorkspace.id })
    .from(schema.shellWorkspace)
    .where(eq(schema.shellWorkspace.slug, tenant))
    .limit(1);
  if (!workspace || !e.published) throw new ORPCError("NOT_FOUND");
  const [published] = await rt.db
    .select({ id: tableCol(e, "id") })
    .from(e.table)
    .where(
      and(
        eq(tableCol(e, "workspaceId"), workspace.id),
        eq(colOf(e, e.published), true),
        eq(tableCol(e, "id"), id),
      ),
    )
    .limit(1);
  if (!published) throw new ORPCError("NOT_FOUND");
  return workspace.id;
}

export const api = {
  idInput,
  ok,
  none,
  file,
  listQuery,

  list<O extends z.ZodType, const E extends EntityTable>(spec: ApiSpec & { output: O }, e: E) {
    return base
      .input(listQueryOf<NonNullable<E["sortable"]>[number]>(e.sortable ?? []))
      .output(
        z.strictObject({
          rows: z.array(spec.output),
          next: z.string().nullable(),
        }),
      )
      .handler(async ({ context, input }) => {
        const rt = guard(spec, context.rt);
        const { rows, next } = await listPage(e, rt, input);
        return { rows: rows as never[], next };
      });
  },

  get<O extends z.ZodType>(spec: ApiSpec & { output: O }, e: EntityTable) {
    registerRecordReader(e.name, mayGet(spec, e));
    return base
      .input(idInput)
      .output(spec.output)
      .handler(async ({ context, input }) => {
        const rt = guard(spec, context.rt);
        const [row] = (await rt.db
          .select()
          .from(e.table)
          .where(and(scopeOf(e, rt), eq(tableCol(e, "id"), input.id)))
          .limit(1)) as Record<string, unknown>[];
        if (!row) throw new ORPCError("NOT_FOUND");
        return toRow(e, row) as never;
      });
  },

  create<I extends z.ZodType, O extends z.ZodType>(
    spec: ApiSpec & { input: I; output: O },
    e: EntityTable,
  ) {
    return base
      .input(spec.input)
      .output(spec.output)
      .handler(async ({ context, input }) => {
        const rt = guard(spec, context.rt);
        const data = input as Record<string, unknown>;
        return rt.write(async (tx) => {
          await checkPersons(e, rt, tx, data);
          await checkFiles(e, rt, tx, data);
          cleanRichText(e, data);
          const max = spec.meter ? rt.limit(spec.meter) : null;
          if (max !== null) {
            const [held] = await tx
              .select({ n: count() })
              .from(e.table)
              .where(eq(tableCol(e, "workspaceId"), rt.workspaceId));
            if ((held?.n ?? 0) >= max)
              throw new ORPCError("PAYMENT_REQUIRED", {
                status: 402,
                message: "limit",
              });
          }
          const now = rt.now();
          const values: Record<string, unknown> = {
            id: rt.newId(e.name.replace(".", "-")),
            ...toColumns(e, { ...e.defaults, ...data }),
            createdAt: now,
            updatedAt: now,
          };
          for (const field of e.actors ?? []) values[e.columns[field] ?? field] = rt.user.id;
          for (const field of e.serverOwned ?? [])
            values[e.columns[field] ?? field] = e.defaults[field] ?? null;
          if (e.owner === "workspace" || e.owner === "workspace-user")
            values.workspaceId = rt.workspaceId;
          if (e.owner === "user" || e.owner === "workspace-user") values.userId = rt.user.id;
          const [created] = (await tx
            .insert(e.table)
            .values(values as never)
            .returning()) as Record<string, unknown>[];
          const row = toRow(e, created!);
          await afterWrite(spec, e, rt, tx, "create", row);
          return row as never;
        });
      });
  },

  update<I extends z.ZodType, O extends z.ZodType>(
    spec: ApiSpec & { input: I; output: O },
    e: EntityTable,
  ) {
    return base
      .input(spec.input)
      .output(spec.output)
      .handler(async ({ context, input }) => {
        const rt = guard(spec, context.rt);
        const data = input as Record<string, unknown> & { id: string };
        return rt.write(async (tx) => {
          await checkPersons(e, rt, tx, data);
          await checkFiles(e, rt, tx, data);
          cleanRichText(e, data);
          // The record as it was, locked until the write commits, so the audit row holds each change's earlier value.
          const [before] = (await tx
            .select()
            .from(e.table)
            .where(and(scopeOf(e, rt), eq(tableCol(e, "id"), data.id)))
            .limit(1)
            .for("update")) as Record<string, unknown>[];
          const [updated] = (await tx
            .update(e.table)
            .set({ ...toColumns(e, data), updatedAt: rt.now() } as never)
            .where(and(scopeOf(e, rt), eq(tableCol(e, "id"), data.id)))
            .returning()) as Record<string, unknown>[];
          if (!updated) throw new ORPCError("NOT_FOUND");
          const row = toRow(e, updated);
          await afterWrite(spec, e, rt, tx, "update", row, before ? toRow(e, before) : undefined);
          return row as never;
        });
      });
  },

  remove(spec: ApiSpec, e: EntityTable) {
    return base
      .input(idInput)
      .output(ok)
      .handler(async ({ context, input }) => {
        const rt = guard(spec, context.rt);
        return rt.write(async (tx) => {
          const [removed] = (await tx
            .delete(e.table)
            .where(and(scopeOf(e, rt), eq(tableCol(e, "id"), input.id)))
            .returning()) as Record<string, unknown>[];
          if (!removed) throw new ORPCError("NOT_FOUND");
          await afterWrite(spec, e, rt, tx, "remove", { id: input.id });
          return { ok: true as const };
        });
      });
  },

  /**
   * A public route's rows: the workspace by its slug, published rows only, PublicRow fields only; given an id, that
   * one row, or NOT_FOUND when it is missing, unpublished or another workspace's. An entity published by id answers
   * only a call that names one.
   */
  published<O extends z.ZodType>(spec: ApiSpec & { output: O }, e: EntityTable) {
    return base
      .input(
        z.strictObject({
          tenant: z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/),
          id: z
            .string()
            .regex(/^[A-Za-z0-9_-]{1,64}$/)
            .optional(),
        }),
      )
      .output(z.strictObject({ rows: z.array(spec.output) }))
      .handler(async ({ context, input }) => {
        checkRate(spec.rate, context.rt);
        if (e.publishedById && !input.id) throw new ORPCError("NOT_FOUND");
        const [workspace] = await context.rt.db
          .select({ id: schema.shellWorkspace.id })
          .from(schema.shellWorkspace)
          .where(eq(schema.shellWorkspace.slug, input.tenant))
          .limit(1);
        if (!workspace || !e.published) throw new ORPCError("NOT_FOUND");
        const rows = (await context.rt.db
          .select()
          .from(e.table)
          .where(
            and(
              eq(tableCol(e, "workspaceId"), workspace.id),
              eq(colOf(e, e.published), true),
              ...(input.id ? [eq(tableCol(e, "id"), input.id)] : []),
            ),
          )
          .orderBy(asc(tableCol(e, "createdAt")))
          .limit(input.id ? 1 : 200)) as Record<string, unknown>[];
        if (input.id && rows.length === 0) throw new ORPCError("NOT_FOUND");
        return {
          rows: rows.map((r) => spec.output.parse(pick(toRow(e, r), spec.output)) as never),
        };
      });
  },

  /**
   * A signed-out visitor's write on a public route: the public-write rate class, the workspace by its slug, the
   * record by id among that workspace's published rows (NOT_FOUND otherwise), then the spam guard. A send the guard
   * catches is answered as accepted and reaches no handler. The handler runs in one write as a signed-out writer
   * of the workspace, and the jobs that follow the API run there after it commits.
   */
  submit<S extends z.ZodRawShape & { id: z.ZodType<string> }>(
    spec: ApiSpec & { input: z.ZodObject<S> },
    handler: (rt: RuntimeContext, input: z.output<z.ZodObject<S>>) => Promise<unknown>,
    e: EntityTable,
  ) {
    return base
      .input(spec.input.extend({ tenant: tenantSlug, guard: spamGuardInput }))
      .output(ok)
      .handler(async ({ context, input }) => {
        const { tenant, guard, ...body } = input as Record<string, unknown> & {
          tenant: string;
          guard: z.output<typeof spamGuardInput>;
          id: string;
        };
        const workspaceId = await publishedWorkspace(spec, context.rt, e, tenant, body.id);
        if (spamVerdict(guard) !== "pass") return { ok: true as const };
        const rt = context.rt.forWorkspace(workspaceId);
        await rt.write(async (tx) => {
          const inTx: RuntimeContext = {
            ...rt,
            db: tx as unknown as RuntimeContext["db"],
            write: <T>(fn: (t: Tx) => Promise<T>) => fn(tx),
          };
          await handler(inTx, body as unknown as z.output<z.ZodObject<S>>);
          for (const queue of JOBS_AFTER_API[spec.id] ?? [])
            rt.enqueue(queue, { recordId: body.id, before: null });
          if (e.push) rt.push.publish(e.push);
        });
        return { ok: true as const };
      });
  },

  /**
   * A signed-out visitor's read through a handler on a public route (a submit that reads): the rate class, the
   * workspace by its slug and the record by id among its published rows (NOT_FOUND otherwise), then the handler as a
   * signed-out reader of that workspace, its answer parsed by the output schema. No spam guard, no write, no job.
   */
  submitRead<S extends z.ZodRawShape & { id: z.ZodType<string> }, O extends z.ZodType>(
    spec: ApiSpec & { input: z.ZodObject<S>; output: O },
    handler: (rt: RuntimeContext, input: z.output<z.ZodObject<S>>) => Promise<z.input<O>>,
    e: EntityTable,
  ) {
    return base
      .input(spec.input.extend({ tenant: tenantSlug }))
      .output(spec.output)
      .handler(async ({ context, input }) => {
        const { tenant, ...body } = input as Record<string, unknown> & {
          tenant: string;
          id: string;
        };
        const workspaceId = await publishedWorkspace(spec, context.rt, e, tenant, body.id);
        return (await handler(
          context.rt.forWorkspace(workspaceId),
          body as unknown as z.output<z.ZodObject<S>>,
        )) as never;
      });
  },

  /**
   * A count or a sum over the request's rows: sidebar counts, dashboard stats, onboarding and meters; with `groupBy`,
   * also one value per group (`breakdown`): every value of `groups` in its order, zero where no row holds it, then
   * any other value the rows hold, largest first.
   */
  aggregate(
    spec: ApiSpec & {
      op: "count" | "sum";
      field?: string;
      where?: Record<string, SelectorValue>;
      trend?: { period: "day" | "week" | "month"; on?: string };
      groupBy?: string;
      /** An enum groupBy's values in their declared order. */
      groups?: readonly string[];
    },
    e: EntityTable,
  ) {
    const point = z.strictObject({ start: z.string(), value: z.number() });
    return base
      .output(
        z.strictObject({
          value: z.number(),
          previous: z.number().nullable(),
          series: z.array(point),
          breakdown: z
            .array(z.strictObject({ key: z.string().nullable(), value: z.number() }))
            .optional(),
        }),
      )
      .handler(async ({ context }) => {
        const rt = guard(spec, context.rt);
        const filters = [scopeOf(e, rt), ...selectorWhere(e, rt, spec.where ?? {})];
        const measure = () =>
          spec.op === "sum" && spec.field ? sum(colOf(e, spec.field)) : count();
        const created = spec.trend?.on ? colOf(e, spec.trend.on) : tableCol(e, "createdAt");
        const valueAt = async (before: Date | null) => {
          const [row] = await rt.db
            .select({ value: measure() })
            .from(e.table)
            .where(and(...filters, ...(before ? [lt(created, before)] : [])));
          return Number(row?.value ?? 0);
        };
        const value = await valueAt(null);
        async function breakdownOf(column: AnyPgColumn) {
          const rows = await rt.db
            .select({ key: column, value: measure() })
            .from(e.table)
            .where(and(...filters))
            .groupBy(column);
          const held = new Map(
            rows.map((r) => [r.key === null ? null : String(r.key), Number(r.value ?? 0)]),
          );
          const declared = spec.groups ?? [];
          const rest = [...held]
            .filter(([k]) => k === null || !declared.includes(k))
            .sort(
              ([a, x], [b, y]) =>
                y - x || (a === b ? 0 : a === null ? 1 : b === null ? -1 : a < b ? -1 : 1),
            );
          return [
            ...declared.map((key) => ({ key, value: held.get(key) ?? 0 })),
            ...rest.map(([key, v]) => ({ key, value: v })),
          ];
        }
        const grouped = spec.groupBy
          ? { breakdown: await breakdownOf(colOf(e, spec.groupBy)) }
          : {};
        if (!spec.trend) return { value, previous: null, series: [], ...grouped };
        // Periods end at the app's clock (the demo clock in demo mode): the last 12, oldest first.
        const ends = periodEnds(rt.now(), spec.trend.period, 12);
        const starts = [shift(ends[0]!, spec.trend.period, -1), ...ends.slice(0, -1)];
        const series = await Promise.all(
          ends.map(async (end, i) => {
            const [row] = await rt.db
              .select({ value: measure() })
              .from(e.table)
              .where(and(...filters, gte(created, starts[i]!), lt(created, end)));
            return {
              start: starts[i]!.toISOString(),
              value: Number(row?.value ?? 0),
            };
          }),
        );
        return {
          value,
          previous: await valueAt(starts.at(-1)!),
          series,
          ...grouped,
        };
      });
  },

  /**
   * A list source's rows: the list API's checks, scope and search, the named selector's `where` and order resolved
   * here (the signed-in person, the app's clock), and each link output as `{ id, title }`: the referenced record's
   * title, read within the request's scope of the referenced table (null when it is gone or out of reach).
   */
  sourceList<O extends z.ZodObject, const E extends EntityTable, const S extends string>(
    spec: ApiSpec & {
      output: O;
      selectors: Record<
        S,
        {
          where: Record<string, SelectorValue>;
          sort?: { field: string; dir: SortDir };
        }
      >;
      /** Link field → the referenced table, its owner and the property of its title column. */
      titles: Record<string, { table: PgTable; owner: Owner; column: string }>;
    },
    e: E,
  ) {
    const ids = Object.keys(spec.selectors) as S[];
    const link = z.strictObject({ id: z.string(), title: z.string().nullable() }).nullable();
    const row = spec.output.extend(
      Object.fromEntries(Object.keys(spec.titles).map((f) => [f, link])),
    );
    return base
      .input(
        z
          .strictObject({
            selector: z.enum(["all", ...ids] as [string, ...string[]]).default("all"),
            q: z.string().max(80).optional(),
            cursor: cursorInput,
            sort: sortQuery<NonNullable<E["sortable"]>[number]>(e.sortable ?? []).optional(),
          })
          .default({ selector: "all" }),
      )
      .output(z.strictObject({ rows: z.array(row), next: z.string().nullable() }))
      .handler(async ({ context, input }) => {
        const rt = guard(spec, context.rt);
        const chosen = input.selector === "all" ? undefined : spec.selectors[input.selector as S];
        const { rows, next } = await listPage(
          e,
          rt,
          { q: input.q, cursor: input.cursor, sort: input.sort },
          {
            where: chosen ? selectorWhere(e, rt, chosen.where) : [],
            ...(chosen?.sort ? { sort: chosen.sort } : {}),
          },
        );
        for (const [field, ref] of Object.entries(spec.titles)) {
          const wanted = [
            ...new Set(
              rows.flatMap((r) => (typeof r[field] === "string" ? [r[field] as string] : [])),
            ),
          ];
          const t = ref.table as unknown as Record<string, AnyPgColumn>;
          const found = wanted.length
            ? await rt.db
                .select({ id: t.id!, title: t[ref.column]! })
                .from(ref.table)
                .where(and(scopeOf(ref, rt), inArray(t.id!, wanted)))
            : [];
          const titleOf = new Map(
            found.map((f) => [String(f.id), f.title === null ? null : String(f.title)]),
          );
          for (const r of rows)
            r[field] =
              typeof r[field] === "string"
                ? { id: r[field], title: titleOf.get(r[field]) ?? null }
                : null;
        }
        return { rows: rows as never[], next };
      });
  },

  /**
   * An activity source: the newest audit events of one entity in the request's workspace, read with the entity's
   * list API checks. A personal entity's events are those of records in the request's scope.
   */
  activity(spec: ApiSpec, e: EntityTable, read: ActivityReader) {
    const change = z.strictObject({
      field: z.string(),
      to: z.unknown(),
      from: z.unknown().optional(),
    });
    return base
      .input(z.strictObject({ limit: z.int().min(1).max(20).default(20) }).default({ limit: 20 }))
      .output(
        z.array(
          z.strictObject({
            id: z.string(),
            kind: z.string(),
            recordId: z.string(),
            title: z.string().nullable(),
            actor: z.string().nullable(),
            createdAt: z.string(),
            changes: z.array(change),
          }),
        ),
      )
      .handler(async ({ context, input }) => {
        const rt = guard(spec, context.rt);
        const personal = e.owner === "user" || e.owner === "workspace-user";
        return read(rt, {
          entity: e.name,
          limit: input.limit,
          ...(personal
            ? {
                visible: rt.db
                  .select({ id: tableCol(e, "id") })
                  .from(e.table)
                  .where(scopeOf(e, rt)),
              }
            : {}),
        });
      });
  },

  /**
   * A module's own procedure: the checks first, then the handler with the narrowed context. The handler's writes,
   * the action's audit event, its notifications and its jobs commit in one transaction: the handler's `write` and
   * `db` are that transaction (PGlite runs one query at a time, so a read beside an open transaction never returns).
   * An audited action names its record by `id`; its event holds the record as the action left it, with each
   * changed field's earlier value, read under a lock until the action commits.
   */
  action<I extends z.ZodType, O extends z.ZodType>(
    spec: ApiSpec & { input: I; output: O },
    handler: (rt: Authed, input: z.output<I>) => Promise<z.input<O>>,
    e: EntityTable,
  ) {
    const audited = AUDIT_BY_API[spec.id] !== undefined;
    if (audited && !("id" in ((spec.input as unknown as { shape?: object }).shape ?? {})))
      throw new Error(`${spec.id} records an audit event, so its input must name the record by id`);
    return base
      .input(spec.input)
      .output(spec.output)
      .handler(async ({ context, input }) => {
        const rt = guard(spec, context.rt);
        // A read records no event and publishes no topic: a push would refresh the screen that read, which would read
        // again without end. It still runs in one transaction, so a handler that stores a file (an export) writes it there.
        if (spec.reads)
          return (await rt.write((tx) =>
            handler(
              {
                ...rt,
                db: tx as unknown as Authed["db"],
                write: <T>(fn: (t: Tx) => Promise<T>) => fn(tx),
              },
              input as z.output<I>,
            ),
          )) as never;
        const recordId = audited ? String((input as { id: unknown }).id) : null;
        return rt.write(async (tx) => {
          const read = async (lock: boolean) => {
            const query = tx
              .select()
              .from(e.table)
              .where(and(scopeOf(e, rt), eq(tableCol(e, "id"), recordId!)))
              .limit(1);
            const [row] = (await (lock ? query.for("update") : query)) as Record<string, unknown>[];
            return row ? toRow(e, row) : undefined;
          };
          const before = recordId === null ? undefined : await read(true);
          // The record's own scope decides first, so an action never runs on, or records, a record the caller cannot see.
          if (recordId !== null && !before) throw new ORPCError("NOT_FOUND");
          const inTx: Authed = {
            ...rt,
            db: tx as unknown as Authed["db"],
            write: <T>(fn: (t: Tx) => Promise<T>) => fn(tx),
          };
          const result = (await handler(inTx, input as z.output<I>)) as Record<string, unknown>;
          const after = recordId === null ? undefined : await read(false);
          // An action that deleted its record leaves it as a remove does: the event names the record and holds nothing.
          if (recordId !== null && !after)
            await afterWrite(spec, e, rt, tx, "remove", { id: recordId });
          else await afterWrite(spec, e, rt, tx, "action", after ?? result, before);
          return result as never;
        });
      });
  },
};

/** One line of an activity source: an audit event of the entity, with its actor and what it changed. */
export interface ActivityEntry {
  id: string;
  kind: string;
  recordId: string;
  title: string | null;
  actor: string | null;
  createdAt: string;
  changes: { field: string; to: unknown; from?: unknown }[];
}

/**
 * Reads an entity's newest `limit` audit events in the request's workspace; with `visible`, only events of the
 * records that query selects. The audit facet's server serves it.
 */
export type ActivityReader = (
  rt: RuntimeContext,
  query: { entity: string; limit: number; visible?: SQLWrapper },
) => Promise<ActivityEntry[]>;

const shift = (d: Date, period: "day" | "week" | "month", n: number) => {
  const out = new Date(d);
  if (period === "month") out.setUTCMonth(out.getUTCMonth() + n);
  else out.setUTCDate(out.getUTCDate() + n * (period === "week" ? 7 : 1));
  return out;
};
/** The ends of the last `count` periods, oldest first; the newest ends now. */
const periodEnds = (now: Date, period: "day" | "week" | "month", count: number) =>
  Array.from({ length: count }, (_, i) => shift(now, period, i - count + 1));

/** Only the keys a strict object schema declares. */
function pick(row: Record<string, unknown>, schemaOf: z.ZodType): Record<string, unknown> {
  const shape = (schemaOf as unknown as { shape?: Record<string, unknown> }).shape ?? {};
  return Object.fromEntries(Object.keys(shape).map((k) => [k, row[k]]));
}

export type { ShellContext };
