// Files module server code stores: checked by their bytes as uploads are, kept to the workspace and to the permission
// the code names, served with the upload headers, and recorded inside the surrounding write, so a failed action
// leaves no download.
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionId } from "../../src/generated/registry";
import { GRANTS, PERMISSIONS } from "../../src/generated/server-registry";
import * as schema from "../../src/server/db/schema";
import { api } from "../../src/shell/server/api";
import { createAuth } from "../../src/shell/server/auth";
import { memoryStore, storeFile } from "../../src/shell/server/files";
import { createModeApp } from "../../src/shell/server/http";
import type { RuntimeContext, Tx } from "../../src/shell/server/runtime";
import { createHarness, LOADED_TEST_TIMEOUT_MS, person } from "../api/harness";

vi.setConfig({ testTimeout: LOADED_TEST_TIMEOUT_MS });

const ORIGIN = "https://app.example";
const PDF = new TextEncoder().encode(
  "%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n",
);
// A role and a permission it does not hold by default, for the permission-scoped download.
const scoped = Object.entries(GRANTS)
  .flatMap(([role, held]) =>
    PERMISSIONS.filter((p) => !held.includes(p)).map((p) => ({
      role,
      permission: p,
    })),
  )
  .find(({ role }) => role !== "owner");

describe("files server code stores", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  let app: ReturnType<typeof createModeApp>;
  const people: Record<string, { cookie: string; id: string; workspace: string }> = {};

  beforeAll(async () => {
    h = await createHarness();
    const auth = createAuth({
      db: h.db,
      mode: "production",
      secret: "test-secret-0123456789abcdef-0123456789",
      origin: ORIGIN,
      rateLimitMultiplier: 100,
      mayCreateUser: async () => true,
      sendAuthEmail: async () => undefined,
    });
    app = createModeApp(h.services, auth, memoryStore(1024 * 1024));
    for (const [who, workspace, role] of [
      ["ann", "ws-ann", "owner"],
      ["bob", "ws-bob", "owner"],
      ["cat", "ws-ann", scoped?.role ?? "owner"],
    ] as const) {
      const res = await app.request("/api/auth/sign-up/email", {
        method: "POST",
        headers: { "content-type": "application/json", origin: ORIGIN },
        body: JSON.stringify({
          email: `${who}@stored.example`,
          password: "stored-pass-12345",
          name: who,
        }),
      });
      const { user } = (await res.json()) as { user: { id: string } };
      people[who] = {
        cookie: res.headers.get("set-cookie")!.split(";")[0]!,
        id: user.id,
        workspace,
      };
      await h.member(
        { ...person(user.id), name: who, email: `${who}@stored.example` },
        workspace,
        role,
      );
    }
  });
  afterAll(() => h.close());

  const rtOf = async (who: string) =>
    (
      await h.as(
        {
          ...person(people[who]!.id),
          name: who,
          email: `${who}@stored.example`,
        },
        people[who]!.workspace,
      )
    ).rt;
  const open = (href: string, who?: string) =>
    app.request(href, who ? { headers: { cookie: people[who]!.cookie } } : undefined);
  const rowsIn = async (workspace: string) =>
    (await h.db.select().from(schema.shellFile).where(eq(schema.shellFile.workspaceId, workspace)))
      .length;

  it("stores bytes under the workspace and serves them as a download that cannot run in the page", async () => {
    const stored = await storeFile(await rtOf("ann"), {
      name: "../reports/INV-1044\u0007.pdf",
      type: "application/pdf",
      bytes: PDF,
      permission: null,
    });
    expect(stored).toMatchObject({
      name: "INV-1044.pdf",
      type: "application/pdf",
      size: PDF.length,
      width: null,
      height: null,
    });
    expect(stored.key.startsWith("ws-ann/")).toBe(true);
    expect(stored.href).toBe(`/api/shell/files/${stored.key}`);
    // The action output schema an action declaring `output: "File"` returns through.
    expect(api.file.parse(stored)).toEqual(stored);
    const served = await open(stored.href, "ann");
    expect(served.status).toBe(200);
    expect(new Uint8Array(await served.arrayBuffer())).toEqual(PDF);
    expect(served.headers.get("content-type")).toBe("application/pdf");
    expect(served.headers.get("content-disposition")).toBe(
      "attachment; filename*=UTF-8''INV-1044.pdf",
    );
    expect(served.headers.get("x-content-type-options")).toBe("nosniff");
    expect(served.headers.get("content-security-policy")).toContain("sandbox");
    expect(served.headers.get("cache-control")).toBe("private, no-store");
    expect((await open(stored.href, "bob")).status).toBe(404);
    expect((await open(stored.href)).status).toBe(404);
  });

  it.skipIf(!scoped)(
    "serves a file only to a member who holds the permission it names",
    async () => {
      const stored = await storeFile(await rtOf("ann"), {
        name: "statement.pdf",
        type: "application/pdf",
        bytes: PDF,
        permission: scoped!.permission as PermissionId,
      });
      expect((await open(stored.href, "ann")).status).toBe(200);
      expect((await open(stored.href, "cat")).status).toBe(404);
      const open2 = await storeFile(await rtOf("ann"), {
        name: "open.pdf",
        type: "application/pdf",
        bytes: PDF,
        permission: null,
      });
      expect((await open(open2.href, "cat")).status).toBe(200);
    },
  );

  it("refuses bytes that are not the type named, or no type at all, storing nothing", async () => {
    const before = await rowsIn("ws-ann");
    const rt = await rtOf("ann");
    const text = new TextEncoder().encode("<html><script>alert(1)</script></html>");
    await expect(
      storeFile(rt, {
        name: "x.pdf",
        type: "application/pdf",
        bytes: text,
        permission: null,
      }),
    ).rejects.toThrow("type-not-allowed");
    await expect(
      storeFile(rt, { name: "x.pdf", type: "", bytes: PDF, permission: null }),
    ).rejects.toThrow("type-not-allowed");
    await expect(
      storeFile(rt, {
        name: "x.bin",
        type: "application/octet-stream",
        bytes: PDF,
        permission: null,
      }),
    ).rejects.toThrow("type-not-allowed");
    expect(await rowsIn("ws-ann")).toBe(before);
  });

  it("stores text as plain text, whatever text type the code names", async () => {
    const csv = await storeFile(await rtOf("ann"), {
      name: "aging.csv",
      type: "text/csv",
      bytes: new TextEncoder().encode("client,balance\nNorthwind,12400\n"),
      permission: null,
    });
    expect(csv.type).toBe("text/plain");
    expect((await open(csv.href, "ann")).headers.get("content-type")).toBe("text/plain");
  });

  it("leaves no download when the write it joined fails", async () => {
    const before = await rowsIn("ws-ann");
    const rt = await rtOf("ann");
    // As an action's handler sees it: its writes are the action's one transaction.
    const failed = rt.write(async (tx: Tx) => {
      const inTx: RuntimeContext = {
        ...rt,
        db: tx as unknown as RuntimeContext["db"],
        write: (fn) => fn(tx),
      };
      await storeFile(inTx, {
        name: "lost.pdf",
        type: "application/pdf",
        bytes: PDF,
        permission: null,
      });
      throw new Error("the action failed after storing");
    });
    await expect(failed).rejects.toThrow("the action failed after storing");
    expect(await rowsIn("ws-ann")).toBe(before);
  });

  it("refuses a file over the store's room with a typed error", async () => {
    const small = await createHarness();
    try {
      const services = { ...small.services, files: memoryStore(PDF.length) };
      await small.member(person("dan"), "ws-dan", "owner");
      const { rt } = await small.as(person("dan"), "ws-dan", services);
      await storeFile(rt, {
        name: "a.pdf",
        type: "application/pdf",
        bytes: PDF,
        permission: null,
      });
      await expect(
        storeFile(rt, {
          name: "b.pdf",
          type: "application/pdf",
          bytes: PDF,
          permission: null,
        }),
      ).rejects.toThrow("store-full");
    } finally {
      await small.close();
    }
  }, 30_000);
});
