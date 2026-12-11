// The built client's files: each kind with its type and cache policy, revalidation by ETag, HEAD, compression, a
// missing icon answered 404 instead of the app's page, and paths that try to leave the client folder refused.
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { afterAll, describe, expect, it } from "vitest";
import type { AppMode, ServerEnv } from "../../src/shell/server/env";
import type { Db } from "../../src/shell/server/runtime";
import { createServerApp } from "../../src/shell/server/server-app";
import { createStreamTracker } from "../../src/shell/server/shutdown";
import {
  cachePolicy,
  chooseEncoding,
  loadClientFiles,
  requestedPath,
} from "../../src/shell/server/static";

const ORIGIN = "https://app.example";
const HTML =
  '<!doctype html><html><head><style nonce="__CSP_NONCE__"></style></head><body></body></html>';
const IMMUTABLE = "public, max-age=31536000, immutable";
const REVALIDATE = "public, max-age=86400, must-revalidate";
const SCRIPT = `export const rows = [${Array.from({ length: 200 }, (_, i) => `"row ${i}"`).join(", ")}];\n`;
const SECRET = "outside the client folder";

const root = mkdtempSync(join(tmpdir(), "static-test-"));
const client = join(root, "client");
const write = (path: string, body: string | Uint8Array) => {
  const full = join(client, path);
  mkdirSync(join(full, ".."), { recursive: true });
  writeFileSync(full, body);
};
writeFileSync(join(root, "secret.txt"), SECRET);
write("index.html", HTML);
write("favicon.ico", Uint8Array.from([0, 0, 1, 0, 1, 0]));
write("site.webmanifest", JSON.stringify({ name: "App", icons: [] }));
write("assets/index-AbCd12_-.js", SCRIPT);
write("assets/small-Zz9Yy8Xx.css", "body{margin:0}");
write("assets/font-Q1w2E3r4.woff2", Uint8Array.from([0x77, 0x4f, 0x46, 0x32]));
write("brand/icon.svg", '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>');
write("brand/og.0123456789ab.png", Uint8Array.from([0x89, 0x50, 0x4e, 0x47]));
write("brand/touch.png", Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1]));
write("media/0123456789abcdef-640.avif", Uint8Array.from([0, 0, 0, 0x1c]));
write("media/0123456789abcdef-640.webp", Uint8Array.from([0x52, 0x49, 0x46, 0x46]));
for (const ext of ["wav", "ogg", "flac", "m4a"])
  write(`assets/clip-Ab12Cd34.${ext}`, Uint8Array.from([0x52, 0x49, 0x46, 0x46]));
write(".env", "SECRET=1");
write("notes.unknown", "not served");
symlinkSync(join(root, "secret.txt"), join(client, "assets", "linked-Ab12Cd34.js"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function serverApp(modes: AppMode[] = ["production"], clientDir: string | null = client) {
  const env = {
    modes,
    origin: ORIGIN,
    trustedProxyHops: 0,
    rateLimitMultiplier: 1,
  } as ServerEnv;
  const answer = async () => Response.json({ served: true });
  const app = createServerApp({
    env,
    production: modes.includes("production")
      ? { app: { fetch: answer }, db: {} as Db, checks: {} }
      : null,
    demo: modes.includes("demo") ? { fetch: answer, now: async () => new Date(0) } : null,
    indexHtml: HTML,
    clientDir,
    streams: createStreamTracker(),
    draining: () => false,
  });
  const bindings = { incoming: { socket: { remoteAddress: "127.0.0.1" } } };
  return (path: string, init?: RequestInit) => app.request(path, init, bindings);
}

const request = serverApp();

describe("types and cache policies", () => {
  const cases: [path: string, type: string, cache: string][] = [
    ["/favicon.ico", "image/x-icon", REVALIDATE],
    ["/site.webmanifest", "application/manifest+json; charset=utf-8", REVALIDATE],
    ["/assets/index-AbCd12_-.js", "text/javascript; charset=utf-8", IMMUTABLE],
    ["/assets/small-Zz9Yy8Xx.css", "text/css; charset=utf-8", IMMUTABLE],
    ["/assets/font-Q1w2E3r4.woff2", "font/woff2", IMMUTABLE],
    ["/brand/icon.svg", "image/svg+xml", REVALIDATE],
    ["/brand/og.0123456789ab.png", "image/png", IMMUTABLE],
    ["/brand/touch.png", "image/png", REVALIDATE],
    ["/media/0123456789abcdef-640.avif", "image/avif", IMMUTABLE],
    ["/media/0123456789abcdef-640.webp", "image/webp", IMMUTABLE],
    ["/assets/clip-Ab12Cd34.wav", "audio/wav", IMMUTABLE],
    ["/assets/clip-Ab12Cd34.ogg", "audio/ogg", IMMUTABLE],
    ["/assets/clip-Ab12Cd34.flac", "audio/flac", IMMUTABLE],
    ["/assets/clip-Ab12Cd34.m4a", "audio/mp4", IMMUTABLE],
  ];
  it.each(cases)("%s is %s with %s", async (path, type, cache) => {
    const res = await request(path);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe(type);
    expect(res.headers.get("cache-control")).toBe(cache);
    expect(res.headers.get("etag")).toMatch(/^"[0-9a-f]{32}"$/);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("marks immutable only names that carry their content's hash", () => {
    expect(cachePolicy("/assets/index-AbCd12_-.js")).toBe(IMMUTABLE);
    expect(cachePolicy("/assets/index.js")).toBe(REVALIDATE);
    expect(cachePolicy("/brand/og.0123456789ab.png")).toBe(IMMUTABLE);
    expect(cachePolicy("/brand/og.0123456789AB.png")).toBe(REVALIDATE);
    expect(cachePolicy("/brand/og.png")).toBe(REVALIDATE);
    expect(cachePolicy("/media/0123456789abcdef-640.webp")).toBe(IMMUTABLE);
    expect(cachePolicy("/media/photo-640.webp")).toBe(REVALIDATE);
    expect(cachePolicy("/favicon.ico")).toBe(REVALIDATE);
    expect(cachePolicy("/0123456789abcdef-640.webp")).toBe(REVALIDATE);
  });

  it("sends the bytes on disk", async () => {
    const res = await request("/assets/index-AbCd12_-.js");
    expect(await res.text()).toBe(SCRIPT);
    expect(res.headers.get("content-length")).toBe(String(Buffer.byteLength(SCRIPT)));
  });

  it("sends an SVG by its name, never sniffed", async () => {
    const res = await request("/brand/icon.svg");
    expect(res.headers.get("content-type")).toBe("image/svg+xml");
    expect(res.headers.get("content-security-policy")).toBe("default-src 'none'");
  });
});

describe("revalidation", () => {
  it("answers 304 to a matching If-None-Match, with the validator and no body", async () => {
    const first = await request("/favicon.ico");
    const etag = first.headers.get("etag")!;
    for (const header of [etag, `W/${etag}`, `"other", ${etag}`, "*"]) {
      const res = await request("/favicon.ico", {
        headers: { "if-none-match": header },
      });
      expect(res.status, header).toBe(304);
      expect(res.headers.get("etag")).toBe(etag);
      expect(res.headers.get("cache-control")).toBe(REVALIDATE);
      expect(await res.text()).toBe("");
    }
    const changed = await request("/favicon.ico", {
      headers: { "if-none-match": '"other"' },
    });
    expect(changed.status).toBe(200);
  });

  it("gives a file the same ETag across server starts and another file another", async () => {
    const a = (await serverApp()("/site.webmanifest")).headers.get("etag");
    const b = (await serverApp()("/site.webmanifest")).headers.get("etag");
    expect(a).toBe(b);
    expect((await request("/favicon.ico")).headers.get("etag")).not.toBe(a);
  });
});

describe("HEAD", () => {
  it("answers with the GET headers and no body", async () => {
    const get = await request("/site.webmanifest");
    const head = await request("/site.webmanifest", { method: "HEAD" });
    expect(head.status).toBe(200);
    for (const name of ["content-type", "content-length", "etag", "cache-control"])
      expect(head.headers.get(name), name).toBe(get.headers.get(name));
    expect(await head.text()).toBe("");
  });

  it("gives the encoded length when the response would be encoded", async () => {
    const headers = { "accept-encoding": "br" };
    const get = await request("/assets/index-AbCd12_-.js", { headers });
    const head = await request("/assets/index-AbCd12_-.js", {
      method: "HEAD",
      headers,
    });
    expect(head.headers.get("content-encoding")).toBe("br");
    expect(head.headers.get("content-length")).toBe(String((await get.arrayBuffer()).byteLength));
  });

  it("refuses other methods on a client file", async () => {
    const res = await request("/favicon.ico", {
      method: "POST",
      headers: { origin: ORIGIN },
    });
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("GET, HEAD");
  });
});

describe("missing files", () => {
  it.each([
    "/apple-touch-icon.png",
    "/apple-touch-icon-precomposed.png",
    "/assets/missing-AbCd1234.js",
    "/brand/missing.svg",
    "/media/",
  ])("%s answers 404, not the app's page", async (path) => {
    const res = await request(path);
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toMatch(/^application\/json/);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("answers 404 for the fixed names when the image step wrote none", async () => {
    const empty = join(root, "empty");
    mkdirSync(join(empty, "assets"), { recursive: true });
    const bare = serverApp(["production"], empty);
    for (const path of ["/favicon.ico", "/site.webmanifest"]) {
      const res = await bare(path);
      expect(res.status, path).toBe(404);
      expect(await res.text()).not.toContain("<html");
    }
  });

  it("leaves other paths to the app's page, which keeps no-store and its CSP", async () => {
    const res = await request("/projects/42");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^text\/html/);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const csp = res.headers.get("content-security-policy") ?? "";
    const nonce = /style-src 'self' 'nonce-([^']+)'/.exec(csp)?.[1];
    expect(nonce).toBeTruthy();
    expect(await res.text()).toContain(`nonce="${nonce}"`);
  });

  it("sends the SPA document only through the page route", async () => {
    const res = await request("/index.html");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.text()).not.toContain("__CSP_NONCE__");
  });

  it("serves no dotfile, unknown type or symbolic link", async () => {
    expect((await request("/.env")).headers.get("content-type")).toMatch(/^text\/html/);
    expect((await request("/notes.unknown")).headers.get("content-type")).toMatch(/^text\/html/);
    const linked = await request("/assets/linked-Ab12Cd34.js");
    expect(linked.status).toBe(404);
    expect(await linked.text()).not.toContain(SECRET);
    expect(loadClientFiles(client).map((f) => f.path)).not.toContain("/assets/linked-Ab12Cd34.js");
  });

  it("serves nothing without a client folder", async () => {
    const res = await serverApp(["production"], null)("/favicon.ico");
    expect(res.headers.get("content-type")).toMatch(/^text\/html/);
  });
});

describe("paths that try to leave the client folder", () => {
  const corpus = [
    "/assets/%2e%2e%2fsecret.txt",
    "/assets/..%2f..%2fsecret.txt",
    "/assets/%2e%2e%5csecret.txt",
    "/assets/%5c..%5c..%5csecret.txt",
    "/assets/..%5csecret.txt",
    "/media/%2fsecret.txt",
    "/assets/index-AbCd12_-.js%00",
    "/assets/index-AbCd12_-.js%00.png",
    "/assets/%0a",
    "/assets/%E0%A4%A",
    "/assets/%",
  ];
  it.each(corpus)("refuses %s", async (path) => {
    const res = await request(path);
    expect(res.status).toBe(400);
    expect(await res.text()).not.toContain(SECRET);
  });

  it.each([
    "/assets/../../secret.txt",
    "/assets/%2e%2e/%2e%2e/secret.txt",
    "/assets/.%2e/secret.txt",
    "/brand/%252e%252e%252fsecret.txt",
    "/media/..%252fsecret.txt",
    "/%2e%2e/secret.txt",
    "/brand/%2e%2e",
    "/brand/%2e",
    "/favicon.ico/%00",
    "/secret.txt",
  ])("never sends the file outside for %s", async (path) => {
    const res = await request(path);
    expect(await res.text()).not.toContain(SECRET);
  });

  it("decodes each segment once and refuses dot segments, slashes, backslashes and control characters", () => {
    expect(requestedPath("/assets/a%20b.js")).toBe("/assets/a b.js");
    expect(requestedPath("/brand/%252e%252e")).toBe("/brand/%2e%2e");
    for (const bad of [
      "/a/%2e%2e",
      "/a/..",
      "/a/.",
      "/a/%2F",
      "/a/%5C",
      "/a/%00",
      "/a/%7f",
      "/a/%ZZ",
      "a/b",
    ])
      expect(requestedPath(bad), bad).toBeNull();
  });
});

describe("compression", () => {
  const path = "/assets/index-AbCd12_-.js";

  it.each([
    ["br", "br", brotliDecompressSync],
    ["gzip, deflate", "gzip", gunzipSync],
  ] as const)(
    "sends %s as %s and the bytes decode to the file",
    async (accept, encoding, decode) => {
      const res = await request(path, {
        headers: { "accept-encoding": accept },
      });
      expect(res.headers.get("content-encoding")).toBe(encoding);
      expect(res.headers.get("vary")).toBe("accept-encoding");
      const body = Buffer.from(await res.arrayBuffer());
      expect(body.length).toBeLessThan(Buffer.byteLength(SCRIPT));
      expect(decode(body).toString()).toBe(SCRIPT);
    },
  );

  it("gives each encoding its own ETag, and a 304 only for the one asked", async () => {
    const tags = await Promise.all(
      ["", "gzip", "br"].map(async (accept) =>
        (await request(path, { headers: { "accept-encoding": accept } })).headers.get("etag")!,
      ),
    );
    expect(new Set(tags).size).toBe(3);
    const [identity, , br] = tags;
    const hit = await request(path, {
      headers: { "accept-encoding": "br", "if-none-match": br! },
    });
    expect(hit.status).toBe(304);
    expect(hit.headers.get("vary")).toBe("accept-encoding");
    const miss = await request(path, {
      headers: { "accept-encoding": "br", "if-none-match": identity! },
    });
    expect(miss.status).toBe(200);
  });

  it("sends small text, images and fonts as they are", async () => {
    for (const p of [
      "/assets/small-Zz9Yy8Xx.css",
      "/brand/og.0123456789ab.png",
      "/assets/font-Q1w2E3r4.woff2",
    ]) {
      const res = await request(p, {
        headers: { "accept-encoding": "br, gzip" },
      });
      expect(res.headers.get("content-encoding"), p).toBeNull();
    }
  });

  it("picks the encoding by weight", () => {
    expect(chooseEncoding(undefined)).toBeNull();
    expect(chooseEncoding("")).toBeNull();
    expect(chooseEncoding("identity")).toBeNull();
    expect(chooseEncoding("gzip, br")).toBe("br");
    expect(chooseEncoding("gzip;q=1, br;q=0.5")).toBe("gzip");
    expect(chooseEncoding("br;q=0, gzip")).toBe("gzip");
    expect(chooseEncoding("br;q=0, gzip;q=0")).toBeNull();
    expect(chooseEncoding("*")).toBe("br");
    expect(chooseEncoding("*;q=0, gzip")).toBe("gzip");
    expect(chooseEncoding("BR ; Q=0.9")).toBe("br");
    expect(chooseEncoding("br;q=oops, gzip")).toBe("gzip");
  });
});

describe("modes", () => {
  it("serves the same file and headers in the demo, marked noindex", async () => {
    const demo = await serverApp(["demo"])("/site.webmanifest");
    const production = await request("/site.webmanifest");
    for (const name of ["content-type", "etag", "cache-control"])
      expect(demo.headers.get(name), name).toBe(production.headers.get(name));
    expect(demo.headers.get("x-robots-tag")).toBe("noindex");
  });
});
