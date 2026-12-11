import { Hono } from "hono";
import type { ModeBindings } from "../http";

/** Rows in one table of a session's copy. */
export interface TableRows {
  table: string;
  rows: number;
}

/** What the QA panel shows of the visitor's own session. */
export interface DemoToolsState {
  sessionId: string;
  /** The session's clock, ISO 8601. */
  now: string;
  /** Every table of the session's copy, by name. */
  tables: TableRows[];
  /** Rows the session holds beyond its seed copy, and the most it may. */
  rows: { added: number; max: number };
  /** Bytes of uploads the session holds, and the most it may. */
  uploads: { bytes: number; max: number };
}

const literal = (s: string) => `'${s.replaceAll("'", "''")}'`;
const identifier = (s: string) => `"${s.replaceAll('"', '""')}"`;

/** One statement counting each table's rows in the schema the search_path names, in the order given. */
export function tableRowsSql(tables: readonly string[]): string {
  if (tables.length === 0) return 'select null::text as "table", 0 as rows where false';
  return tables
    .map(
      (t, i) =>
        `select ${i} as i, ${literal(t)} as "table", count(*)::int as rows from ${identifier(t)}`,
    )
    .join(" union all ")
    .concat(" order by i");
}

/**
 * GET /api/demo/tools: the visitor's session id, clock, rows per table and how much of its caps it uses. Mounted
 * only with the demo tools on, which the server allows only when production is off; otherwise the path is absent.
 */
export function demoToolsRoutes(
  enabled: boolean,
  state: (sessionId: string) => Promise<DemoToolsState>,
) {
  const app = new Hono<{ Bindings: ModeBindings }>();
  if (!enabled) return app;
  app.get("/api/demo/tools", async (c) => {
    const sid = c.env.demoSessionId;
    if (!sid) return c.json({ error: "no-demo-session" }, 409);
    c.header("cache-control", "no-store");
    return c.json(await state(sid));
  });
  return app;
}
