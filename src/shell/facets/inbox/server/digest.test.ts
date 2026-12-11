// The daily summary: its words come from the app's copy, with each count's own plural form; and on a fresh demo
// session, moving the clock to the next morning mails the owner their unread notifications, which the demo mail lists.
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { DEMO_PEOPLE, SEED_ROWS } from "../../../../../seed/demo";
import { JOB_HANDLERS } from "../../../../generated/jobs";
import * as schema from "../../../../server/db/schema";
import en from "../../../../translations/en.json";
import { createAdapters } from "../../../server/adapters";
import { t } from "../../../server/copy";
import { createSessionClock, DEMO_BOOT_INSTANT, stepMs } from "../../../server/demo/clock";
import { demoMailRoutes, type DemoMailList, type DemoMailMessage } from "../../../server/demo/mail";
import { buildSeed } from "../../../server/demo/seed";
import { copySeed, schemaOf } from "../../../server/demo/sessions";
import { cronTimes, runJobIn } from "../../../server/jobs";
import type { PushHub } from "../../../server/push";
import type { ModeServices } from "../../../server/runtime";

const ORIGIN = "https://app.example";
const SID = "digestdigestdige";
const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => values[k]!);

describe("the digest's words", () => {
  it("are the copy catalogue's, in the singular for one and the plural otherwise", () => {
    expect(t("shell.inbox.digest.subject", { count: 1, app: "Probe" })).toBe(
      fill(en["shell.inbox.digest.subject_one"], { app: "Probe", count: "1" }),
    );
    expect(t("shell.inbox.digest.subject", { count: 3, app: "Probe" })).toBe(
      fill(en["shell.inbox.digest.subject"], { app: "Probe", count: "3" }),
    );
    expect(t("shell.inbox.digest.intro", { count: 1 })).toBe(
      fill(en["shell.inbox.digest.intro_one"], { count: "1" }),
    );
    expect(t("shell.inbox.digest.intro", { count: 0 })).toBe(
      fill(en["shell.inbox.digest.intro"], { count: "0" }),
    );
    expect(t("shell.inbox.digest.more", { count: 1 })).toBe(
      fill(en["shell.inbox.digest.more"], { count: "1" }),
    );
    expect(en["shell.inbox.digest.subject_one"]).not.toBe(en["shell.inbox.digest.subject"]);
  });
});

const digest = JOB_HANDLERS.find((j) => j.id === "shell.inbox.digest");

// The seed holds a notification for the owner only when someone else in a workspace raises one.
const ownerNotified = (SEED_ROWS.shell_notification ?? []).some(
  (n) => n.user_id === DEMO_PEOPLE[0]?.id,
);

describe.skipIf(!digest || !ownerNotified)("the daily summary on a fresh demo session", () => {
  let pg: PGlite;
  const opened = new Set<string>();
  const owner = DEMO_PEOPLE[0]!;

  beforeAll(async () => {
    const dir = fileURLToPath(new URL("../../../../../migrations/", import.meta.url));
    const migrations = readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .sort()
      .map((f) => readFileSync(dir + f, "utf8"));
    pg = await PGlite.create();
    await buildSeed(pg, migrations);
    await copySeed(pg, schemaOf(SID), migrations);
    await pg.exec(`set search_path to "${schemaOf(SID)}"`);
    // Migrating twice and seeding takes a while when the whole suite runs at once.
  }, 60_000);
  afterAll(() => pg.close());

  it("starts with the owner's summary switched on and an unread notification from the day before", () => {
    const prefs = (SEED_ROWS.shell_preference ?? []).filter(
      (r) => r.user_id === owner.id && r.key === "notify.digest.email",
    );
    expect(prefs.map((r) => r.workspace_id).sort()).toEqual([...owner.workspaces].sort());
    const recent = (SEED_ROWS.shell_notification ?? []).filter(
      (n) =>
        n.user_id === owner.id &&
        n.read_at === null &&
        Date.parse(String(n.created_at)) > DEMO_BOOT_INSTANT - 86_400_000,
    );
    expect(recent.length).toBeGreaterThan(0);
  });

  it("mails the owner a digest when the clock moves to the next morning, and the demo mail shows it", async () => {
    const db = drizzle(pg, { schema });
    let n = 0;
    const newId = (prefix: string) => `${prefix}-x${++n}`;
    const push: PushHub = {
      publish: async () => undefined,
      subscribe: async function* () {},
    };
    const clock = createSessionClock({
      realtime: false,
      due: (after, until) =>
        JOB_HANDLERS.filter((j) => j.cron !== null).flatMap((job) =>
          cronTimes(job.cron!, after, until).map((at) => ({
            at,
            id: job.id,
            run: async () => {
              const workspaces = await db
                .select({ id: schema.shellWorkspace.id })
                .from(schema.shellWorkspace);
              for (const w of workspaces)
                await runJobIn(services, job, {
                  workspaceId: w.id,
                  demoSessionId: SID,
                  enter: (fn) => fn(),
                });
            },
          })),
        ),
    });
    const services: ModeServices = {
      mode: "demo",
      db,
      now: () => new Date(clock.now()),
      newId,
      push,
      adapters: createAdapters("demo", db, {}, newId),
    };
    const ran = await clock.advance(stepMs(clock.now(), "next-morning"));
    expect(ran.map((r) => r.id)).toContain("shell.inbox.digest");
    expect(new Date(clock.now()).getUTCHours()).toBeGreaterThanOrEqual(8);

    const mail = demoMailRoutes({ db, origin: ORIGIN, opened: () => opened });
    const list = await vi.waitFor(async () => {
      const res = await mail.request("/api/demo/mail", undefined, {
        demoSessionId: SID,
      });
      const body = (await res.json()) as DemoMailList;
      expect(body.messages.some((m) => m.kind === "digest")).toBe(true);
      return body;
    });
    const digests = list.messages.filter((m) => m.kind === "digest");
    expect(digests.map((m) => m.recipient)).toEqual([owner.email]);
    expect(digests[0]!.recipientName).toBe(owner.name);

    const res = await mail.request(`/api/demo/mail/${digests[0]!.id}`, undefined, {
      demoSessionId: SID,
    });
    const message = (await res.json()) as DemoMailMessage;
    const count = Number(/\d+/.exec(message.subject.slice(en["app.name"].length))![0]);
    expect(count).toBeGreaterThan(0);
    expect(message.subject).toBe(t("shell.inbox.digest.subject", { count, app: en["app.name"] }));
    expect(message.text.split("\n")[0]).toBe(t("shell.inbox.digest.intro", { count }));
    expect(message.text.split("\n").filter((l) => l.startsWith("- ")).length).toBe(
      Math.min(count, 5),
    );
    expect(message.link).toBe(`${ORIGIN}/inbox`);
    expect(message.html).toContain(`<a href="${ORIGIN}/inbox">`);
  }, 30_000);
});
