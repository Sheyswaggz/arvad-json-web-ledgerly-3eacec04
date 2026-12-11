// Generated: the fast tier's API checks for accounting's taxRate; regenerate instead of editing.
import { call } from "@orpc/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appRouter } from "../../src/generated/router";
import { createHarness, person } from "./harness";

const valid = { name: "State sales tax", rate: 800, region: "New York", archived: false };
const theirs = { name: "State sales tax", rate: 800, region: "New York", archived: false };

describe("accounting.taxRate", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const owner = person("u-owner");
  const other = person("u-other");
  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(other, "ws-b", "owner");
  });
  afterAll(() => h.close());

  it.each([["owner", true]])("a %s creates only with accounting.manage: %s", async (role, ok) => {
    const who = person(`u-${role}`);
    if (role !== "owner") await h.member(who, "ws-a", role);
    const attempt = call(appRouter.accounting.taxRates.create, valid as never, {
      context: await h.as(role === "owner" ? owner : who, "ws-a"),
    });
    if (ok) await expect(attempt).resolves.toMatchObject({ id: expect.any(String) });
    else await expect(attempt).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("refuses a signed-out caller on every procedure", async () => {
    await expect(
      call(appRouter.accounting.taxRates.list, {} as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.accounting.taxRates.get, { id: "x" } as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.accounting.taxRates.create, valid as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.accounting.taxRates.update, { id: "x" } as never, {
        context: await h.as(null),
      }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("refuses a body its schema does not accept", async () => {
    await expect(
      call(
        appRouter.accounting.taxRates.create,
        { name: "", rate: 800, region: "New York", archived: false } as never,
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("keeps another workspace's rows out of reach", async () => {
    const made = (await call(appRouter.accounting.taxRates.create, theirs as never, {
      context: await h.as(other, "ws-b"),
    })) as { id: string };
    const mine = (await call(appRouter.accounting.taxRates.list, {} as never, {
      context: await h.as(owner, "ws-a"),
    })) as { rows: { id: string }[] };
    expect(mine.rows.map((r) => r.id)).not.toContain(made.id);
    await expect(
      call(appRouter.accounting.taxRates.get, { id: made.id } as never, {
        context: await h.as(owner, "ws-a"),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      call(appRouter.accounting.taxRates.update, { id: made.id, name: "Changed" } as never, {
        context: await h.as(owner, "ws-a"),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
