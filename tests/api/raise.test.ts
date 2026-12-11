// A kind raised from a job: it reaches the people its `to` or its caller names, through the inbox row, the email and
// each person's switch for the kind and channel, as an API's kind does; only a job raises one.
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { SHELL_FACETS } from "../../src/generated/config";
import { RAISED_BY_JOB } from "../../src/generated/server-registry";
import * as schema from "../../src/server/db/schema";
import { systemAccess } from "../../src/shell/server/jobs";
import {
  raise,
  raiseKind,
  type RaisedKind,
  type RaisedKindId,
} from "../../src/shell/server/raise-notify";
import { createRuntimeContext } from "../../src/shell/server/runtime";
import { createHarness, person } from "./harness";

describe.skipIf(!SHELL_FACETS.inbox)("a kind raised from a job", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const owner = person("u-owner");
  const admin = person("u-admin");
  const mate = person("u-mate");
  const kind: RaisedKind = {
    id: "test.raised",
    channels: ["inApp", "email"],
    defaultOn: true,
    message: "{{title}} needs a look",
    detail: "/test/$recordId",
    to: { field: "assignee" },
  };
  const jobRt = () =>
    createRuntimeContext(
      h.services,
      { workspaceId: "ws-a", demoSessionId: null },
      null,
      systemAccess("ws-a"),
      "job",
    );
  const inbox = async (kindId: string) =>
    (
      await h.pg.query<{
        user_id: string;
        target: string | null;
        params: unknown;
      }>(
        "select user_id, target, params from shell_notification where kind = $1 order by user_id",
        [kindId],
      )
    ).rows;
  const outbox = (kindId: string) =>
    h.db
      .select()
      .from(schema.shellOutbox)
      .where(eq(schema.shellOutbox.kind, `notification.${kindId}`));

  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(admin, "ws-a", "admin");
    await h.member(mate, "ws-a", "member");
    await h.member(person("u-other"), "ws-b", "owner");
  }, 60_000);
  beforeEach(async () => {
    await h.pg.query("delete from shell_notification");
    await h.db.delete(schema.shellOutbox);
    await h.db.delete(schema.shellPreference);
  });
  afterAll(() => h.close());

  it("reaches the person the record's field holds, with the record's title and id, in the inbox and by email", async () => {
    const rt = jobRt();
    await rt.write((tx) =>
      raiseKind(rt, tx, kind, {
        record: { id: "rec-1", title: "Proof the copy", assignee: mate.id },
      }),
    );
    expect(await inbox(kind.id)).toEqual([
      {
        user_id: mate.id,
        target: "rec-1",
        params: { name: "", title: "Proof the copy" },
      },
    ]);
    const [mail] = await vi.waitFor(async () => {
      const found = await outbox(kind.id);
      expect(found).toHaveLength(1);
      return found;
    });
    expect(mail!.recipient).toBe(mate.email);
    expect(mail!.payload).toMatchObject({
      subject: "Proof the copy needs a look",
      path: "/test/rec-1",
    });
  });

  it("reaches the workspace's admins, or the people the caller names, and only members of the workspace", async () => {
    const rt = jobRt();
    await rt.write((tx) =>
      raiseKind(rt, tx, { ...kind, to: "admins" }, { target: null, params: { title: "Weekly" } }),
    );
    expect((await inbox(kind.id)).map((n) => n.user_id)).toEqual([admin.id, owner.id]);
    await h.pg.query("delete from shell_notification");
    await rt.write((tx) =>
      raiseKind(rt, tx, kind, {
        to: [mate.id, "u-other"],
        record: { id: "rec-2" },
      }),
    );
    expect((await inbox(kind.id)).map((n) => [n.user_id, n.target])).toEqual([[mate.id, "rec-2"]]);
  });

  it("follows each person's switch for the kind and channel", async () => {
    await h.db.insert(schema.shellPreference).values([
      {
        workspaceId: "ws-a",
        userId: mate.id,
        key: `notify.${kind.id}.inApp`,
        value: false,
        updatedAt: h.services.now(),
      },
      {
        workspaceId: "ws-a",
        userId: admin.id,
        key: `notify.${kind.id}.email`,
        value: false,
        updatedAt: h.services.now(),
      },
    ]);
    const rt = jobRt();
    await rt.write((tx) => raiseKind(rt, tx, kind, { to: "members", record: { id: "rec-3" } }));
    expect((await inbox(kind.id)).map((n) => n.user_id)).toEqual([admin.id, owner.id]);
    const mails = await vi.waitFor(async () => {
      const found = await outbox(kind.id);
      expect(found).toHaveLength(2);
      return found;
    });
    expect(mails.map((m) => m.recipient).sort()).toEqual([mate.email, owner.email].sort());
  });

  it("is refused outside a job, so a request never raises a job's kind", async () => {
    const { rt } = await h.as(admin, "ws-a");
    await expect(rt.write((tx) => raiseKind(rt, tx, kind, { to: "admins" }))).rejects.toThrow(
      /raised only by a job/,
    );
    expect(await inbox(kind.id)).toEqual([]);
  });

  for (const id of Object.keys(RAISED_BY_JOB) as RaisedKindId[])
    it(`${id} reaches the workspace through raise`, async () => {
      const rt = jobRt();
      await rt.write((tx) => raise(rt, tx, id, { to: "members", target: "rec-4" }));
      const channels: readonly string[] = (
        RAISED_BY_JOB as Record<string, { channels: readonly string[] }>
      )[id]!.channels;
      expect((await inbox(id)).map((n) => n.user_id)).toEqual(
        channels.includes("inApp") ? [admin.id, owner.id, mate.id].sort() : [],
      );
    });
});
