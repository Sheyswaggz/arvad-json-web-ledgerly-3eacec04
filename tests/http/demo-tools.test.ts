// The QA panel's server side: its state endpoint exists only with the demo tools on, which the server never allows
// with production enabled; it counts each table's rows; and a clock move may name the instant to move to.
import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it, vi } from "vitest";
import { DEMO_BOOT_INSTANT, MAX_ADVANCE_DAYS, moveMs } from "../../src/shell/server/demo/clock";
import {
  demoToolsRoutes,
  tableRowsSql,
  type DemoToolsState,
} from "../../src/shell/server/demo/tools";
import { readEnv } from "../../src/shell/server/env";
import { LOADED_TEST_TIMEOUT_MS } from "../api/harness";

vi.setConfig({ testTimeout: LOADED_TEST_TIMEOUT_MS });

const DAY = 86_400_000;
const STATE: DemoToolsState = {
  sessionId: "0123456789abcdef",
  now: new Date(DEMO_BOOT_INSTANT).toISOString(),
  tables: [{ table: "probe_item", rows: 12 }],
  rows: { added: 0, max: 5000 },
  uploads: { bytes: 0, max: 1024 },
};
const PRODUCTION = {
  DATABASE_URL: "postgres://app@localhost/app",
  BETTER_AUTH_SECRET: "s".repeat(32),
};

const toolsFor = (env: Record<string, string>) =>
  demoToolsRoutes(readEnv(env).demo.tools, async () => STATE).request(
    "/api/demo/tools",
    {},
    { demoSessionId: STATE.sessionId },
  );

describe("the QA panel's state", () => {
  it("answers the visitor's session with DEMO_TOOLS=1 and production off", async () => {
    const res = await toolsFor({ APP_MODES: "demo", DEMO_TOOLS: "1" });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual(STATE);
  });

  it("is absent with the tools off, and with production on even when DEMO_TOOLS=1", async () => {
    expect((await toolsFor({ APP_MODES: "demo" })).status).toBe(404);
    expect((await toolsFor({ APP_MODES: "demo", DEMO_TOOLS: "0" })).status).toBe(404);
    expect(
      (
        await toolsFor({
          APP_MODES: "production,demo",
          DEMO_TOOLS: "1",
          ...PRODUCTION,
        })
      ).status,
    ).toBe(404);
  });

  it("refuses a request without a demo session", async () => {
    const res = await demoToolsRoutes(true, async () => STATE).request("/api/demo/tools", {}, {});
    expect(res.status).toBe(409);
  });

  it("counts each table's rows in the schema the search_path names, in the order given", async () => {
    const pg = await PGlite.create();
    await pg.exec(`create schema s1; set search_path to s1;
      create table "b" (id int); create table "a ""quoted""" (id int);
      insert into "b" values (1), (2), (3);`);
    expect((await pg.query(tableRowsSql(["b", 'a "quoted"']))).rows).toEqual([
      { i: 0, table: "b", rows: 3 },
      { i: 1, table: 'a "quoted"', rows: 0 },
    ]);
    expect((await pg.query(tableRowsSql([]))).rows).toEqual([]);
    await pg.close();
  }, 30_000);
});

describe("a clock move to an instant", () => {
  const now = DEMO_BOOT_INSTANT;
  const iso = (ms: number) => new Date(ms).toISOString();

  it("moves to a later instant within the bound", () => {
    expect(moveMs(now, { at: iso(now + 90 * 60_000) })).toBe(90 * 60_000);
    expect(moveMs(now, { at: iso(now + MAX_ADVANCE_DAYS * DAY) })).toBe(MAX_ADVANCE_DAYS * DAY);
  });

  it("refuses the current instant, the past, past the bound, and anything not an ISO instant", () => {
    for (const at of [
      iso(now),
      iso(now - 1),
      iso(now + MAX_ADVANCE_DAYS * DAY + 1),
      "tomorrow",
      "2026-13-40T00:00:00Z",
      12,
    ])
      expect(moveMs(now, { at }), String(at)).toBeNull();
  });
});
