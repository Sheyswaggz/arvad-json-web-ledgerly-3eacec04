import { createHash } from "node:crypto";
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";
import type { MiddlewareHandler } from "hono";

/** One file of the built client that the server may send. */
export interface ClientFile {
  /** The URL path, starting with `/`. */
  path: string;
  /** The file's size in bytes. */
  size: number;
  /** The hex sha256 of the file's bytes. */
  sha256: string;
  /** Reads the file's bytes. */
  read: () => Promise<Uint8Array>;
}

export type ContentEncoding = "br" | "gzip";

const TYPES: Readonly<Record<string, string>> = {
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  json: "application/json; charset=utf-8",
  map: "application/json; charset=utf-8",
  webmanifest: "application/manifest+json; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  xml: "application/xml; charset=utf-8",
  wasm: "application/wasm",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
  otf: "font/otf",
  pdf: "application/pdf",
  mp4: "video/mp4",
  webm: "video/webm",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  flac: "audio/flac",
  m4a: "audio/mp4",
};
const COMPRESSIBLE = new Set([
  "js",
  "mjs",
  "css",
  "json",
  "map",
  "webmanifest",
  "txt",
  "xml",
  "wasm",
  "svg",
]);
// Below this size the encoded body and its headers save no round trip.
const MIN_COMPRESS_BYTES = 1024;
// Brotli 11 took 5.2 s for a 3.2 MB build against 84 ms at 6, for 9% more bytes; the first request waits on it.
const BROTLI_QUALITY = 6;

const IMMUTABLE = "public, max-age=31536000, immutable";
const REVALIDATE = "public, max-age=86400, must-revalidate";
// Vite names its output `<name>-<8 character hash>.<ext>`; the image step names brand files
// `<name>.<sha256 first 12>.<ext>` and media `<sha256 first 16>-<width>.<ext>`.
const CONTENT_ADDRESSED = [
  /^\/assets\/[^/]+-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/,
  /^\/brand\/[a-z0-9-]+\.[0-9a-f]{12}\.[a-z0-9]+$/,
  /^\/media\/[0-9a-f]{16}-[1-9][0-9]*\.[a-z0-9]+$/,
];
// Folders and names only the built client answers: a miss is a 404, never the app's page. Browsers ask for the
// favicon and the touch icons without a link.
const OWNED_FOLDERS = new Set(["assets", "brand", "media"]);
const OWNED_NAMES = new Set([
  "/favicon.ico",
  "/site.webmanifest",
  "/apple-touch-icon.png",
  "/apple-touch-icon-precomposed.png",
]);
// The SPA document goes out through the page route, which writes each response's CSP nonce into it.
const PAGE_DOCUMENT = "/index.html";

const extensionOf = (path: string): string => {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
};

/** The content type the server sends for a file name; undefined for a type it does not serve. */
export function contentTypeFor(path: string): string | undefined {
  return TYPES[extensionOf(path)];
}

/** `immutable` only for names that carry their content's hash; any other name revalidates. */
export function cachePolicy(path: string): string {
  return CONTENT_ADDRESSED.some((re) => re.test(path)) ? IMMUTABLE : REVALIDATE;
}

/** Whether a path belongs to the built client, so a missing file answers 404 instead of the app's page. */
export function ownsPath(path: string): boolean {
  return OWNED_NAMES.has(path) || OWNED_FOLDERS.has(path.split("/")[1] ?? "");
}

/**
 * The decoded path a request names, or null when a segment decodes to a dot segment, a slash, a backslash or a
 * control character, or does not decode: such a path names no file and is refused.
 */
export function requestedPath(pathname: string): string | null {
  const [first, ...segments] = pathname.split("/");
  if (first !== "") return null;
  const decoded: string[] = [];
  for (const segment of segments) {
    let value: string;
    try {
      value = decodeURIComponent(segment);
    } catch {
      return null;
    }
    // eslint-disable-next-line no-control-regex
    if (value === "." || value === ".." || /[/\\\u0000-\u001f\u007f]/.test(value)) return null;
    decoded.push(value);
  }
  return `/${decoded.join("/")}`;
}

/** The encoding to send for an Accept-Encoding header: the highest weight, Brotli on a tie; null for identity. */
export function chooseEncoding(header: string | undefined): ContentEncoding | null {
  const weights = new Map<string, number>();
  for (const item of (header ?? "").split(",")) {
    const [token = "", ...params] = item.trim().toLowerCase().split(";");
    if (!token) continue;
    const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
    const weight = q === undefined ? 1 : Number(q.slice(2));
    weights.set(token.trim(), Number.isFinite(weight) ? weight : 0);
  }
  const weightOf = (name: ContentEncoding) => weights.get(name) ?? weights.get("*") ?? 0;
  const br = weightOf("br");
  const gz = weightOf("gzip");
  if (br > 0 && br >= gz) return "br";
  return gz > 0 ? "gzip" : null;
}

/** Whether an If-None-Match header names the representation's tag; weak comparison, as RFC 9110 asks. */
function matchesTag(header: string | undefined, etag: string): boolean {
  if (header === undefined) return false;
  if (header.trim() === "*") return true;
  return header.split(",").some((tag) => tag.trim().replace(/^W\//, "") === etag);
}

/** Every file of a built client folder the server may send: known types only, no dotfiles, no symbolic links. */
export function loadClientFiles(dir: string): ClientFile[] {
  const files: ClientFile[] = [];
  const walk = (folder: string, urlPath: string) => {
    for (const name of readdirSync(folder).sort()) {
      if (name.startsWith(".")) continue;
      const full = join(folder, name);
      const path = `${urlPath}/${name}`;
      const stat = lstatSync(full);
      if (stat.isDirectory()) walk(full, path);
      else if (stat.isFile() && path !== PAGE_DOCUMENT && contentTypeFor(path)) {
        const bytes = readFileSync(full);
        files.push({
          path,
          size: bytes.length,
          sha256: createHash("sha256").update(bytes).digest("hex"),
          read: () => readFile(full),
        });
      }
    }
  };
  walk(dir, "");
  return files;
}

type Encoded = Readonly<Partial<Record<ContentEncoding, Uint8Array>>>;

const brotli = promisify(brotliCompress);
const gzipAsync = promisify(gzip);

async function encode(file: ClientFile): Promise<Encoded> {
  const bytes = await file.read();
  const [br, gz] = await Promise.all([
    brotli(bytes, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: BROTLI_QUALITY,
        [constants.BROTLI_PARAM_SIZE_HINT]: bytes.length,
      },
    }),
    gzipAsync(bytes, { level: 9 }),
  ]);
  // An encoding that saves nothing is not sent.
  return {
    ...(br.length < bytes.length ? { br } : {}),
    ...(gz.length < bytes.length ? { gzip: gz } : {}),
  };
}

/**
 * Serves the built client's files by exact path: each with its own type and cache policy, a strong ETag from its
 * sha256, 304 for a matching If-None-Match, and text compressed once per process. Paths outside the built client
 * pass on to the next handler.
 */
export function staticFiles(files: readonly ClientFile[]): MiddlewareHandler {
  const byPath = new Map(files.map((f) => [f.path, f]));
  const encoded = new Map<string, Promise<Encoded>>();
  const encodedFor = (file: ClientFile): Promise<Encoded> => {
    let pending = encoded.get(file.path);
    if (!pending) {
      pending = encode(file);
      // A failed encoding is retried on a later request rather than cached.
      pending.catch(() => encoded.delete(file.path));
      encoded.set(file.path, pending);
    }
    return pending;
  };

  return async (c, next) => {
    const { pathname } = new URL(c.req.url);
    const path = requestedPath(pathname);
    const owned = ownsPath(path ?? pathname);
    if (path === null) {
      if (!owned) return next();
      c.header("cache-control", "no-store");
      return c.json({ error: "bad-path" }, 400);
    }
    const file = byPath.get(path);
    if (!file) {
      if (!owned) return next();
      c.header("cache-control", "no-store");
      return c.json({ error: "not-found" }, 404);
    }
    if (c.req.method !== "GET" && c.req.method !== "HEAD") {
      c.header("allow", "GET, HEAD");
      return c.json({ error: "method-not-allowed" }, 405);
    }

    const tag = file.sha256.slice(0, 32);
    const compressible = COMPRESSIBLE.has(extensionOf(path)) && file.size >= MIN_COMPRESS_BYTES;
    const wanted = compressible ? chooseEncoding(c.req.header("accept-encoding")) : null;
    const variant = wanted ? (await encodedFor(file))[wanted] : undefined;
    const encoding = variant ? wanted : null;
    const etag = encoding ? `"${tag}-${encoding}"` : `"${tag}"`;

    c.header("cache-control", cachePolicy(path));
    c.header("etag", etag);
    if (compressible) c.header("vary", "accept-encoding");
    if (matchesTag(c.req.header("if-none-match"), etag)) return c.body(null, 304);

    c.header("content-type", contentTypeFor(path));
    // A sanitised SVG opened on its own runs nothing.
    if (extensionOf(path) === "svg") c.header("content-security-policy", "default-src 'none'");
    if (encoding) c.header("content-encoding", encoding);
    const body = variant ?? (c.req.method === "HEAD" ? null : await file.read());
    c.header("content-length", String(variant ? variant.length : file.size));
    if (c.req.method === "HEAD" || !body) return c.body(null, 200);
    return c.body(body as Uint8Array<ArrayBuffer>, 200);
  };
}
