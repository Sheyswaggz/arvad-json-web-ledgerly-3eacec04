// Uploads and downloads: a file is checked by its bytes against the field, kept to its workspace, stored without
// its image metadata, and served with headers that keep a browser from running it. Runs over the app's first file
// field that takes PNG images.
import { eq } from "drizzle-orm";
import { deflateSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FILE_FIELDS } from "../../src/generated/server-registry";
import * as schema from "../../src/server/db/schema";
import { createAuth } from "../../src/shell/server/auth";
import { declaredMatches, memoryStore, sniff } from "../../src/shell/server/files";
import { createModeApp } from "../../src/shell/server/http";
import { pngChunk } from "../../src/shell/server/image-meta";
import { createHarness } from "../api/harness";

const ORIGIN = "https://app.example";
const field = Object.entries(FILE_FIELDS).find(([, r]) => r.accept.includes("image/png"));
const join = (...parts: Uint8Array[]) => Uint8Array.from(parts.flatMap((p) => [...p]));
// A 3 x 2 greyscale PNG; the upload carries an author in a text chunk, the stored file does not.
const IMAGE = [
  pngChunk("IHDR", Uint8Array.from([0, 0, 0, 3, 0, 0, 0, 2, 8, 0, 0, 0, 0])),
  pngChunk("IDAT", deflateSync(Uint8Array.from([0, 1, 2, 3, 0, 4, 5, 6]))),
  pngChunk("IEND", new Uint8Array(0)),
] as const;
const SIGNATURE = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const AUTHOR = pngChunk("tEXt", new TextEncoder().encode("Author\0Ann at home"));
const PNG = join(SIGNATURE, IMAGE[0], AUTHOR, IMAGE[1], IMAGE[2]);
const STORED = join(SIGNATURE, ...IMAGE);

describe.skipIf(!field)("files", () => {
  const [name, rule] = field ?? ["", { accept: [], maxBytes: 0 }];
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
    app = createModeApp(h.services, auth, memoryStore(rule.maxBytes * 4 + 1024));
    for (const who of ["ann", "bob"]) {
      const res = await app.request("/api/auth/sign-up/email", {
        method: "POST",
        headers: { "content-type": "application/json", origin: ORIGIN },
        body: JSON.stringify({
          email: `${who}@files.example`,
          password: "files-pass-12345",
          name: who,
        }),
      });
      const { user } = (await res.json()) as { user: { id: string } };
      people[who] = {
        cookie: res.headers.get("set-cookie")!.split(";")[0]!,
        id: user.id,
        workspace: `ws-${who}`,
      };
      await h.member(
        { id: user.id, name: who, email: `${who}@files.example` },
        `ws-${who}`,
        "owner",
      );
    }
  });
  afterAll(() => h.close());

  const upload = (who: string, bytes: Uint8Array<ArrayBuffer>, type: string) => {
    const form = new FormData();
    form.set("file", new File([bytes], "picture.png", { type }));
    return app.request(`/api/shell/files?field=${encodeURIComponent(name)}`, {
      method: "POST",
      headers: { cookie: people[who]!.cookie, "x-app-workspace": people[who]!.workspace },
      body: form,
    });
  };

  it("takes a file whose bytes are a type the field accepts, under the workspace, without its metadata", async () => {
    const res = await upload("ann", PNG, "image/png");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { key: string; type: string; size: number };
    expect(body.key.startsWith("ws-ann/")).toBe(true);
    expect(body).toMatchObject({ type: "image/png", size: STORED.length, width: 3, height: 2 });
    const [row] = await h.db
      .select()
      .from(schema.shellFile)
      .where(eq(schema.shellFile.key, body.key));
    expect(row).toMatchObject({ size: STORED.length, width: 3, height: 2 });
    const served = await app.request(`/api/shell/files/${body.key}`, {
      headers: { cookie: people.ann!.cookie },
    });
    expect(new Uint8Array(await served.arrayBuffer())).toEqual(STORED);
  });

  it("refuses a truncated image whole, storing nothing", async () => {
    const count = async () =>
      (await h.db.select().from(schema.shellFile).where(eq(schema.shellFile.workspaceId, "ws-ann")))
        .length;
    const before = await count();
    const res = await upload("ann", PNG.slice(0, PNG.length - 5), "image/png");
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: "image-invalid", reason: "truncated" });
    expect(await count()).toBe(before);
  });

  it("refuses a file whose declared type does not match its bytes", async () => {
    const res = await upload("ann", PNG, "image/jpeg");
    expect(res.status).toBe(415);
    expect(await res.json()).toEqual({ error: "type-mismatch" });
  });

  it("refuses an SVG unless the field accepts SVG", async () => {
    const svg = new TextEncoder().encode(
      '<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"/>',
    );
    expect(sniff(svg)).toBe("image/svg+xml");
    if (rule.accept.includes("image/svg+xml")) return;
    expect((await upload("ann", svg, "image/svg+xml")).status).toBe(415);
    expect((await upload("ann", svg, "")).status).toBe(415);
  });

  it("refuses bytes of another type, whatever the browser claims", async () => {
    const res = await upload(
      "ann",
      new TextEncoder().encode("<script>alert(1)</script>"),
      "image/png",
    );
    expect(res.status).toBe(415);
  });

  it("refuses a file over the field's size", async () => {
    const big = new Uint8Array(rule.maxBytes + 1);
    big.set(PNG);
    expect((await upload("ann", big, "image/png")).status).toBe(413);
  });

  it("refuses a signed-out upload", async () => {
    const form = new FormData();
    form.set("file", new File([PNG], "p.png", { type: "image/png" }));
    expect(
      (
        await app.request(`/api/shell/files?field=${encodeURIComponent(name)}`, {
          method: "POST",
          body: form,
        })
      ).status,
    ).toBe(401);
  });

  it("compares the declared type with the bytes' type, text taking any text type", () => {
    expect(declaredMatches("", "image/png")).toBe(true);
    expect(declaredMatches("application/octet-stream", "image/png")).toBe(true);
    expect(declaredMatches("IMAGE/PNG; charset=binary", "image/png")).toBe(true);
    expect(declaredMatches("image/gif", "image/png")).toBe(false);
    expect(declaredMatches("text/csv", "text/plain")).toBe(true);
    expect(declaredMatches("image/svg+xml", "text/plain")).toBe(false);
  });

  it("serves a file to its own workspace only, so it cannot run in the page", async () => {
    const { key } = (await (await upload("ann", PNG, "image/png")).json()) as { key: string };
    const mine = await app.request(`/api/shell/files/${key}`, {
      headers: { cookie: people.ann!.cookie },
    });
    expect(mine.status).toBe(200);
    expect(mine.headers.get("content-type")).toBe("image/png");
    expect(mine.headers.get("x-content-type-options")).toBe("nosniff");
    expect(mine.headers.get("content-security-policy")).toContain("sandbox");
    expect(
      (await app.request(`/api/shell/files/${key}`, { headers: { cookie: people.bob!.cookie } }))
        .status,
    ).toBe(404);
    expect((await app.request(`/api/shell/files/${key}`)).status).toBe(404);
  });
});

describe("audio signatures", () => {
  const bytes = (head: string | number[], at = 0) => {
    const out = new Uint8Array(32);
    out.set(typeof head === "string" ? [...head].map((c) => c.charCodeAt(0)) : head, at);
    return out;
  };
  const wav = bytes("RIFF\x24\x00\x00\x00WAVEfmt ");
  const cases: [name: string, file: Uint8Array, type: string][] = [
    ["WAV", wav, "audio/wav"],
    ["MP3 with an ID3 tag", bytes("ID3\x04\x00"), "audio/mpeg"],
    ["MP3 starting on a frame", bytes([0xff, 0xfb, 0x90, 0x64]), "audio/mpeg"],
    ["OGG", bytes("OggS\x00\x02"), "audio/ogg"],
    ["FLAC", bytes("fLaC\x00\x00\x00\x22"), "audio/flac"],
    ["M4A", bytes("\x00\x00\x00\x20ftypM4A \x00\x00\x00\x00"), "audio/mp4"],
  ];

  it.each(cases)("reads %s by its bytes", (_name, file, type) => {
    expect(sniff(file)).toBe(type);
  });

  it("keeps WebP and JPEG apart from WAV and MP3", () => {
    expect(sniff(bytes("RIFF\x24\x00\x00\x00WEBPVP8 "))).toBe("image/webp");
    expect(sniff(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
  });

  it("takes the other names browsers declare for an audio type, and no other type's name", () => {
    for (const claim of ["audio/x-wav", "audio/wave", "audio/vnd.wave", "AUDIO/WAV"])
      expect(declaredMatches(claim, "audio/wav")).toBe(true);
    expect(declaredMatches("audio/mp3", "audio/mpeg")).toBe(true);
    expect(declaredMatches("audio/x-flac", "audio/flac")).toBe(true);
    expect(declaredMatches("audio/x-m4a", "audio/mp4")).toBe(true);
    expect(declaredMatches("audio/m4a", "audio/mp4")).toBe(true);
    expect(declaredMatches("audio/x-wav", "audio/mpeg")).toBe(false);
    expect(declaredMatches("audio/ogg", "audio/wav")).toBe(false);
  });
});
