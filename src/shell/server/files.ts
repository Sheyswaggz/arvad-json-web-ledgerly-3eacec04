import { ORPCError } from "@orpc/server";
import { eq } from "drizzle-orm";
import type { Hono } from "hono";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { PermissionId } from "../../generated/registry";
import { FILE_FIELDS } from "../../generated/server-registry";
import * as schema from "../../server/db/schema";
import { resolveAccess } from "./access";
import type { Auth } from "./auth";
import { WORKSPACE_HEADER } from "./cookies";
import { cleanImage, IMAGE_TYPES, ImageInvalid } from "./image-meta";
import type { Db, RuntimeContext } from "./runtime";

/** Where uploaded bytes live: a folder on disk in production, the worker's memory in the demo. */
export interface FileStore {
  put(key: string, bytes: Uint8Array): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
}

export function diskStore(root: string): FileStore {
  // Keys are `<workspace>/<uuid>`, made here, so the path never comes from a request.
  return {
    async put(key, bytes) {
      const path = join(root, key);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, bytes);
    },
    get: (key) =>
      readFile(join(root, key)).then(
        (b) => new Uint8Array(b),
        () => null,
      ),
  };
}

export function memoryStore(capBytes: number): FileStore {
  const files = new Map<string, Uint8Array>();
  let held = 0;
  return {
    async put(key, bytes) {
      if (held + bytes.length > capBytes) throw new Error("store-full");
      files.set(key, bytes);
      held += bytes.length;
    },
    get: async (key) => files.get(key) ?? null,
  };
}

/** Whether text opens as an SVG document: past an XML declaration, comments and a DOCTYPE, the root is `svg`. */
function startsAsSvg(text: string): boolean {
  let i = 0;
  for (;;) {
    while (/\s/.test(text[i] ?? "")) i++;
    const end = text.startsWith("<?xml", i)
      ? text.indexOf("?>", i) + 2
      : text.startsWith("<!--", i)
        ? text.indexOf("-->", i) + 3
        : text.startsWith("<!DOCTYPE", i)
          ? text.indexOf(">", i) + 1
          : -1;
    if (end < 0) return /^<svg[\s>/]/.test(text.slice(i, i + 5));
    if (end < 3) return false;
    i = end;
  }
}

/**
 * The type the bytes are, by their signature; SVG when UTF-8 text starts with an `svg` root, other text only when
 * it is UTF-8 without control bytes.
 */
export function sniff(bytes: Uint8Array): string | null {
  const starts = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x47, 0x49, 0x46, 0x38)) return "image/gif";
  if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP")
    return "image/webp";
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf";
  if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === "WAVE")
    return "audio/wav";
  if (starts(0x49, 0x44, 0x33) || (bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe6) === 0xe2))
    return "audio/mpeg";
  if (starts(0x4f, 0x67, 0x67, 0x53)) return "audio/ogg";
  if (starts(0x66, 0x4c, 0x61, 0x43)) return "audio/flac";
  if (
    String.fromCharCode(...bytes.slice(4, 8)) === "ftyp" &&
    ["M4A ", "M4B "].includes(String.fromCharCode(...bytes.slice(8, 12)))
  )
    return "audio/mp4";
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const control = [...text].some((ch) => {
      const code = ch.charCodeAt(0);
      return code < 32 && code !== 9 && code !== 10 && code !== 12 && code !== 13;
    });
    if (!control) return startsAsSvg(text) ? "image/svg+xml" : "text/plain";
  } catch {
    // Not UTF-8: not text.
  }
  return null;
}

/** The base name without control characters, as a file field's schema keeps it. */
export function cleanName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  return (
    [...base]
      .filter((ch) => ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127)
      .join("")
      .slice(0, 200) || "file"
  );
}

/** Images open in the page; everything else downloads. */
const INLINE = new Set(IMAGE_TYPES);

/** Other names browsers declare for the audio types `sniff` reads. */
const AUDIO_ALIASES: Readonly<Record<string, string>> = {
  "audio/x-wav": "audio/wav",
  "audio/wave": "audio/wav",
  "audio/vnd.wave": "audio/wav",
  "audio/mp3": "audio/mpeg",
  "audio/x-flac": "audio/flac",
  "audio/x-m4a": "audio/mp4",
  "audio/m4a": "audio/mp4",
};

/**
 * Whether the type the browser declared for a file agrees with its signature. No declaration, or the generic
 * octet stream, claims nothing; text may be declared as any text type or JSON.
 */
export function declaredMatches(declared: string, actual: string): boolean {
  const claim = declared.split(";")[0]!.trim().toLowerCase();
  if (claim === "" || claim === "application/octet-stream") return true;
  if (actual === "text/plain") return claim.startsWith("text/") || claim === "application/json";
  return (AUDIO_ALIASES[claim] ?? claim) === actual;
}

/**
 * POST /api/shell/files?field=<module>.<entity>.<field> takes one file for a member of the request's workspace:
 * its bytes must be a type the field accepts and within its size, and the type the browser declared must agree
 * with them. An image is stored without its metadata (`image-meta.ts`), with its displayed width and height. GET
 * /api/shell/files/<key> gives it back only to a member of the workspace it belongs to.
 */
export function mountFiles(app: Hono, db: Db, auth: Auth, store: FileStore, now: () => Date) {
  const access = async (headers: Headers) => {
    const session = await auth.api.getSession({ headers });
    if (!session) return null;
    const user = {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
    };
    const a = await resolveAccess(db, user, headers.get(WORKSPACE_HEADER));
    return a ? { user, access: a } : null;
  };

  app.post("/api/shell/files", async (c) => {
    const who = await access(c.req.raw.headers);
    if (!who) return c.json({ error: "sign-in" }, 401);
    const rule = FILE_FIELDS[c.req.query("field") ?? ""];
    if (!rule) return c.json({ error: "unknown-field" }, 400);
    const length = Number(c.req.header("content-length") ?? 0);
    if (length > rule.maxBytes + 64 * 1024) return c.json({ error: "too-large" }, 413);
    const form = await c.req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return c.json({ error: "no-file" }, 400);
    if (file.size > rule.maxBytes) return c.json({ error: "too-large" }, 413);
    const sent = new Uint8Array(await file.arrayBuffer());
    const type = sniff(sent);
    if (!type || !rule.accept.includes(type)) return c.json({ error: "type-not-allowed" }, 415);
    if (!declaredMatches(file.type, type)) return c.json({ error: "type-mismatch" }, 415);
    let bytes: Uint8Array = sent;
    let width: number | null = null;
    let height: number | null = null;
    if (IMAGE_TYPES.includes(type)) {
      try {
        ({ bytes, width, height } = cleanImage(type, sent));
      } catch (error) {
        if (!(error instanceof ImageInvalid)) throw error;
        return c.json({ error: "image-invalid", reason: error.fault }, 422);
      }
      // A rebuilt SVG can be longer than the upload.
      if (bytes.length > rule.maxBytes) return c.json({ error: "too-large" }, 413);
    }
    const name = cleanName(file.name);
    const key = `${who.access.workspaceId}/${randomUUID()}`;
    try {
      await store.put(key, bytes);
    } catch {
      return c.json({ error: "store-full" }, 507);
    }
    await db.insert(schema.shellFile).values({
      key,
      workspaceId: who.access.workspaceId,
      name,
      type,
      size: bytes.length,
      width,
      height,
      createdBy: who.user.id,
      createdAt: now(),
    });
    return c.json({ key, name, type, size: bytes.length, width, height });
  });

  app.get("/api/shell/files/:workspace/:id", async (c) => {
    const key = `${c.req.param("workspace")}/${c.req.param("id")}`;
    const [row] = await db
      .select()
      .from(schema.shellFile)
      .where(eq(schema.shellFile.key, key))
      .limit(1);
    const headers = new Headers(c.req.raw.headers);
    if (row) headers.set(WORKSPACE_HEADER, row.workspaceId);
    const who = row ? await access(headers) : null;
    // Another workspace's file, one the person may not open, and a missing one look the same.
    if (
      !row ||
      !who ||
      who.access.workspaceId !== row.workspaceId ||
      (row.permission !== null && !who.access.permissions.has(row.permission))
    )
      return c.json({ error: "not-found" }, 404);
    const bytes = await store.get(key);
    if (!bytes) return c.json({ error: "not-found" }, 404);
    const disposition = INLINE.has(row.type) ? "inline" : "attachment";
    return c.body(bytes as never, 200, {
      "content-type": row.type,
      "content-length": String(bytes.length),
      "content-disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(row.name)}`,
      "x-content-type-options": "nosniff",
      "content-security-policy":
        "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      "cache-control": "private, no-store",
    });
  });
}

/** The most a file stored by server code may hold. */
export const SERVER_FILE_MAX_BYTES = 10 * 1024 * 1024;

/** A file server code made: its bytes, what it is, and who may download it. */
export interface ServerFileInput {
  /** The download's name, extension included (`INV-1044.pdf`); control characters and folders are dropped. */
  name: string;
  /** The type the bytes are; refused when their signature says otherwise. Text is stored as plain text. */
  type: string;
  bytes: Uint8Array;
  /** The permission a person needs to download it, normally the action's own; null lets any member of the workspace. */
  permission: PermissionId | null;
}

/** A stored file as the client gets it: a record's file field value, and where it opens. */
export interface ServerFile {
  key: string;
  name: string;
  type: string;
  size: number;
  /** Displayed width of an image; null for any other file. */
  width: number | null;
  /** Displayed height of an image; null for any other file. */
  height: number | null;
  /** The download, served by GET /api/shell/files/<key> with the upload headers and sandbox. */
  href: string;
}

/**
 * Stores bytes an action or job made in the mode's file storage, under the request's workspace, checked as an
 * upload is: the type by the bytes' signature (an image without its metadata), within `SERVER_FILE_MAX_BYTES`.
 * The record of the file joins the surrounding write, so an action that fails leaves no download.
 */
export async function storeFile(rt: RuntimeContext, file: ServerFileInput): Promise<ServerFile> {
  const type = sniff(file.bytes);
  // Server code names what it made; an empty or generic type, which an upload may send, claims nothing here.
  const claim = file.type.split(";")[0]!.trim().toLowerCase();
  if (
    !type ||
    claim === "" ||
    claim === "application/octet-stream" ||
    !declaredMatches(claim, type)
  )
    throw new ORPCError("BAD_REQUEST", { message: "type-not-allowed" });
  let bytes = file.bytes;
  let width: number | null = null;
  let height: number | null = null;
  if (IMAGE_TYPES.includes(type)) {
    try {
      ({ bytes, width, height } = cleanImage(type, file.bytes));
    } catch (error) {
      if (!(error instanceof ImageInvalid)) throw error;
      throw new ORPCError("BAD_REQUEST", { message: "image-invalid" });
    }
  }
  if (bytes.length > SERVER_FILE_MAX_BYTES)
    throw new ORPCError("PAYLOAD_TOO_LARGE", { message: "too-large" });
  const name = cleanName(file.name);
  let key: string;
  try {
    key = await rt.files.put(bytes);
  } catch (error) {
    if (!(error instanceof Error) || error.message !== "store-full") throw error;
    throw new ORPCError("INSUFFICIENT_STORAGE", {
      status: 507,
      message: "store-full",
    });
  }
  await rt.write((tx) =>
    tx.insert(schema.shellFile).values({
      key,
      workspaceId: rt.workspaceId,
      name,
      type,
      size: bytes.length,
      width,
      height,
      permission: file.permission,
      createdBy: rt.user?.id ?? null,
      createdAt: rt.now(),
    }),
  );
  return {
    key,
    name,
    type,
    size: bytes.length,
    width,
    height,
    href: `/api/shell/files/${key}`,
  };
}
