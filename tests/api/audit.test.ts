// The audit log's server rules: the daily retention pass deletes only this workspace's events older than its
// setting (a year when unset, none when kept forever); the CSV export needs shell.audit.read, holds at most its
// limit of the newest events, and its cells cannot run as spreadsheet formulas.
import { call } from "@orpc/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ROLES, SHELL_FACETS } from "../../src/generated/config";
import { JOB_HANDLERS } from "../../src/generated/jobs";
import { appRouter } from "../../src/generated/router";
import { GRANTS } from "../../src/generated/server-registry";
import * as schema from "../../src/server/db/schema";
import { createRuntimeContext } from "../../src/shell/server/runtime";
import { createHarness, LOADED_TEST_TIMEOUT_MS, person } from "./harness";

vi.setConfig({ testTimeout: LOADED_TEST_TIMEOUT_MS });

type Callable = Parameters<typeof call>[0];
const DAY = 86_400_000;
// Loaded only when the audit facet is on, so an app without it still type-checks this file.
const ROUTER_MODULE = "../../src/shell/facets/audit/server/router";
const CSV_MODULE = "../../src/shell/facets/audit/client/csv";
interface ExportRow {
  id: string;
  kind: string;
  title: string | null;
  actor: string | null;
  actorEmail: string | null;
  createdAt: string;
}

describe.skipIf(!SHELL_FACETS.audit)("the audit log", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  let limit: number;
  let toCsv: (rows: readonly (readonly (string | null)[])[]) => string;
  const audit = (appRouter.shell as unknown as { audit: Record<"list" | "export", Callable> })
    .audit;
  const owner = person("u-owner");
  const now = () => h.services.now().getTime();
  // shell_audit_event exists only with the audit facet, so it is written and read by name rather than through the schema.
  const addEvent = (
    id: string,
    workspaceId: string,
    daysAgo: number,
    title = "Brief",
    actorId: string | null = owner.id,
  ) =>
    h.pg.query(
      "insert into shell_audit_event (id, workspace_id, actor_id, kind, entity, record_id, summary, created_at) values ($1, $2, $3, 'k.created', 'k', 'r', $4, $5)",
      [id, workspaceId, actorId, JSON.stringify({ title }), new Date(now() - daysAgo * DAY)],
    );
  const left = async (workspaceId: string) =>
    (
      await h.pg.query<{ id: string }>(
        "select id from shell_audit_event where workspace_id = $1 order by id",
        [workspaceId],
      )
    ).rows.map((r) => r.id);
  const keep = (value: string) =>
    h.db.insert(schema.shellPreference).values({
      workspaceId: "ws-a",
      userId: "",
      key: "shell.audit.retentionDays",
      value,
      updatedAt: new Date(now()),
    });
  const retention = () =>
    JOB_HANDLERS.find((j) => j.id === "shell.audit.retention")!.run(
      createRuntimeContext(h.services, { workspaceId: "ws-a", demoSessionId: null }, null, null),
    );

  beforeAll(async () => {
    ({ AUDIT_EXPORT_LIMIT: limit } = (await import(/* @vite-ignore */ ROUTER_MODULE)) as {
      AUDIT_EXPORT_LIMIT: number;
    });
    ({ toCsv } = (await import(/* @vite-ignore */ CSV_MODULE)) as {
      toCsv: typeof toCsv;
    });
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(person("u-other"), "ws-b", "owner");
  }, 60_000);
  beforeEach(async () => {
    await h.pg.query("delete from shell_audit_event");
    await h.db.delete(schema.shellPreference);
  });
  afterAll(() => h.close());

  it("retention deletes only this workspace's events older than its setting", async () => {
    await keep("90");
    await addEvent("a-old", "ws-a", 91);
    await addEvent("a-edge", "ws-a", 89);
    await addEvent("a-new", "ws-a", 1);
    await addEvent("b-old", "ws-b", 400);
    expect(await retention()).toEqual({ deleted: 1 });
    expect(await left("ws-a")).toEqual(["a-edge", "a-new"]);
    expect(await left("ws-b")).toEqual(["b-old"]);
  });

  it("retention keeps a year when the workspace never chose, and everything when it keeps the log forever", async () => {
    await addEvent("a-year", "ws-a", 364);
    await addEvent("a-older", "ws-a", 366);
    expect(await retention()).toEqual({ deleted: 1 });
    expect(await left("ws-a")).toEqual(["a-year"]);
    await keep("forever");
    await addEvent("a-ancient", "ws-a", 3000);
    expect(await retention()).toEqual({ deleted: 0 });
    expect(await left("ws-a")).toEqual(["a-ancient", "a-year"]);
  });

  it("the export needs shell.audit.read", async () => {
    const reader = ROLES.find(
      (r) => r !== "owner" && !(GRANTS[r] ?? []).includes("shell.audit.read"),
    );
    if (reader) {
      const who = person("u-reader");
      await h.member(who, "ws-a", reader);
      await expect(
        call(audit.export, {}, { context: await h.as(who, "ws-a") }),
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
    await expect(call(audit.export, {}, { context: await h.as(null) })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it("the export holds at most its limit of the newest events, says when it stopped, and leaves other workspaces out", async () => {
    await h.pg.query(
      `insert into shell_audit_event (id, workspace_id, actor_id, kind, entity, record_id, summary, created_at)
       select 'e-' || lpad(n::text, 6, '0'), 'ws-a', null, 'k.created', 'k', 'r', '{}', $1::timestamptz - n * interval '1 second'
       from generate_series(1, $2::int) as n`,
      [new Date(now()), limit + 1],
    );
    await addEvent("b-1", "ws-b", 0);
    const out = (await call(audit.export, {}, { context: await h.as(owner, "ws-a") })) as {
      rows: ExportRow[];
      truncated: boolean;
    };
    expect(out.rows).toHaveLength(limit);
    expect(out.truncated).toBe(true);
    expect(out.rows[0]!.id).toBe("e-000001");
    expect(out.rows.map((r) => r.id)).not.toContain(`e-${String(limit + 1).padStart(6, "0")}`);
    expect(out.rows.map((r) => r.id)).not.toContain("b-1");
    await h.pg.query("delete from shell_audit_event where id = 'e-000002'");
    expect(
      (
        (await call(audit.export, {}, { context: await h.as(owner, "ws-a") })) as {
          truncated: boolean;
        }
      ).truncated,
    ).toBe(false);
  });

  it("an exported title, actor and email cannot run as a formula and keep their quotes and commas", async () => {
    await addEvent("csv-1", "ws-a", 0, '=HYPERLINK("http://x","click"), "now"');
    const out = (await call(audit.export, {}, { context: await h.as(owner, "ws-a") })) as {
      rows: ExportRow[];
    };
    const row = out.rows.find((r) => r.id === "csv-1")!;
    expect(row).toMatchObject({ actor: owner.name, actorEmail: owner.email });
    const csv = toCsv([[row.title, row.actor, row.actorEmail, "+1", "-1", "@x", "a\nb"]]);
    expect(csv).toBe(
      `"'=HYPERLINK(""http://x"",""click""), ""now""",${owner.name},${owner.email},'+1,'-1,'@x,"a\nb"\r\n`,
    );
  });
});
