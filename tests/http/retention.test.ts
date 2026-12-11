// Every app prunes its push events past the resume window and its webhook event records past the senders' retry
// window, each daily in each workspace; in the demo the jobs fall due on the session's clock like any other.
import { describe, expect, it } from "vitest";
import * as schema from "../../src/server/db/schema";
import { JOB_HANDLERS } from "../../src/generated/jobs";
import { cronTimes, runJobIn } from "../../src/shell/server/jobs";
import { createSessionClock, DEMO_BOOT_INSTANT } from "../../src/shell/server/demo/clock";
import { HOOK_RETRY_WINDOW_MS, PUSH_RESUME_WINDOW_MS } from "../../src/shell/server/retention";
import { createHarness } from "../api/harness";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const push = JOB_HANDLERS.find((j) => j.id === "shell.push.retention")!;
const hooks = JOB_HANDLERS.find((j) => j.id === "shell.hooks.retention")!;

describe("the shell's retention jobs", () => {
  it("are scheduled in every app", () => {
    expect(push.cron).not.toBeNull();
    expect(hooks.cron).not.toBeNull();
  });

  it("delete this workspace's push events and webhook records past their windows as the session's clock passes them", async () => {
    const h = await createHarness();
    try {
      const ws = "ws-prune";
      const other = "ws-keep";
      for (const id of [ws, other])
        await h.member({ id: `owner-${id}`, name: id, email: `${id}@example.com` }, id, "owner");
      // Ages at the session's boot: one minute past each window, and a day inside it; the jobs run within a day.
      const pastPush = new Date(DEMO_BOOT_INSTANT - PUSH_RESUME_WINDOW_MS - MINUTE);
      const insidePush = new Date(DEMO_BOOT_INSTANT - PUSH_RESUME_WINDOW_MS + 2 * DAY);
      await h.db.insert(schema.shellPushEvent).values([
        { channel: `w:${ws}`, topic: "old", createdAt: pastPush },
        { channel: `w:${ws}`, topic: "recent", createdAt: insidePush },
        { channel: `w:${other}`, topic: "other", createdAt: pastPush },
      ]);
      const pastHook = new Date(DEMO_BOOT_INSTANT - HOOK_RETRY_WINDOW_MS - MINUTE);
      const insideHook = new Date(DEMO_BOOT_INSTANT - HOOK_RETRY_WINDOW_MS + 2 * DAY);
      await h.db.insert(schema.shellHookEvent).values([
        {
          hookId: "reports",
          eventId: "old",
          workspaceId: ws,
          receivedAt: pastHook,
        },
        {
          hookId: "reports",
          eventId: "recent",
          workspaceId: ws,
          receivedAt: insideHook,
        },
        {
          hookId: "reports",
          eventId: "other",
          workspaceId: other,
          receivedAt: pastHook,
        },
      ]);
      const clock = createSessionClock({
        realtime: false,
        due: (after, until) =>
          [push, hooks].flatMap((job) =>
            cronTimes(job.cron!, after, until).map((t) => ({
              at: t,
              id: job.id,
              run: () =>
                runJobIn({ ...h.services, now: () => new Date(clock.now()) }, job, {
                  workspaceId: ws,
                  demoSessionId: null,
                  enter: (fn) => fn(),
                }),
            })),
          ),
      });
      const topics = async () =>
        (await h.db.select({ topic: schema.shellPushEvent.topic }).from(schema.shellPushEvent))
          .map((r) => r.topic)
          .sort();
      const hookIds = async () =>
        (await h.db.select({ id: schema.shellHookEvent.eventId }).from(schema.shellHookEvent))
          .map((r) => r.id)
          .sort();
      expect(await clock.catchUp()).toEqual([]);
      expect(await topics()).toEqual(["old", "other", "recent"]);
      expect((await clock.advance(DAY)).map((r) => r.id)).toEqual([
        "shell.push.retention",
        "shell.hooks.retention",
      ]);
      expect(await topics()).toEqual(["other", "recent"]);
      expect(await hookIds()).toEqual(["other", "recent"]);
    } finally {
      await h.close();
    }
  }, 30_000);
});
