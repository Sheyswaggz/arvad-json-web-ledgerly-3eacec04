import { eq, sql } from "drizzle-orm";
import { ASSETS } from "../../generated/assets";
import { BOOT_END, BOOT_START, PAGE_FRAME, SIGNED_OUT_PATHS } from "../../generated/boot";
import { APP } from "../../generated/config";
import { NOT_FOUND_TITLE, PUBLIC_HEADS, type PublicHead } from "../../generated/heads";
import * as schema from "../../server/db/schema";
import type { AppMode } from "./env";
import type { Db } from "./runtime";

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESCAPES[c]!);
/**
 * The document with the frame its page draws before the entry script runs: the signed-in frame it carries, or, for
 * a page outside the signed-in layout or a visitor without a session (whom the client sends to sign in), the page's
 * own.
 */
export function withFrame(html: string, pathname: string, signedIn: boolean): string {
  if (signedIn && !SIGNED_OUT_PATHS.some((p) => p.test(pathname))) return html;
  const start = html.indexOf(BOOT_START);
  const end = html.indexOf(BOOT_END, start);
  if (start < 0 || end < 0) return html;
  return html.slice(0, start + BOOT_START.length) + PAGE_FRAME + html.slice(end);
}

/** A record id as the API accepts one; anything else names no record. */
const RECORD_ID = /^[A-Za-z0-9_-]{1,64}$/;
/** The sitemap protocol's limit on the URLs of one file. */
const SITEMAP_MAX = 50_000;
const DESCRIPTION_MAX = 160;

/** The public route a path belongs to, with its params; a demo-only route does not exist in production. */
export function matchHead(
  pathname: string,
  mode: AppMode,
): { head: PublicHead; params: Record<string, string> } | null {
  for (const head of PUBLIC_HEADS) {
    if (head.demoOnly && mode === "production") continue;
    const m = head.pattern.exec(pathname);
    if (!m) continue;
    try {
      return {
        head,
        params: Object.fromEntries(head.params.map((p, i) => [p, decodeURIComponent(m[i + 1]!)])),
      };
    } catch {
      // A malformed escape in a param names no page.
      return null;
    }
  }
  return null;
}

export interface HeadContent {
  /** The document title, already joined with the workspace and the app. */
  title: string;
  description: string | null;
  /** The page's absolute URL; null for a page that does not exist. */
  url: string | null;
  /** Whether the URL is the canonical link; a demo record page has none, so its title follows its heading. */
  canonical: boolean;
  noindex: boolean;
  type: "website" | "article";
  /** The Open Graph card the page shows; null while the assets step has drawn none. */
  image: HeadImage | null;
}

/** An Open Graph card as a page's head names it. */
export interface HeadImage {
  /** The card's absolute URL. */
  url: string;
  /** Its content type. */
  type: string;
  /** Its width in px. */
  width: number;
  /** Its height in px. */
  height: number;
  /** What the card shows, for a reader who cannot see it. */
  alt: string;
}

/**
 * The card a public route's pages show: the route's own (asset key `og-card:<route id>`) when the assets step
 * drew one, else the app's (`og-card`), else none. The step lists a key only for a file it wrote, so no tag ever
 * names a missing image. A record page shares its route's card, so the alt names the card's title, not the record.
 */
export function cardFor(head: PublicHead, origin: string): HeadImage | null {
  const own = `og-card:${head.id}`;
  const key = Object.hasOwn(ASSETS, own)
    ? own
    : Object.hasOwn(ASSETS, "og-card")
      ? "og-card"
      : null;
  if (!key) return null;
  const file = ASSETS[key]!;
  return {
    url: `${origin}${file.path}`,
    type: file.type,
    width: file.width,
    height: file.height,
    alt: joinTitle(key === own ? head.title : APP.name, APP.name),
  };
}

/** The head's tags; every value is escaped for an attribute or text, whatever a record or workspace holds. */
export function headTags(h: HeadContent): string[] {
  return [
    `<title>${esc(h.title)}</title>`,
    ...(h.noindex ? ['<meta name="robots" content="noindex" />'] : []),
    ...(h.description
      ? [
          `<meta name="description" content="${esc(h.description)}" />`,
          `<meta property="og:description" content="${esc(h.description)}" />`,
          `<meta name="twitter:description" content="${esc(h.description)}" />`,
        ]
      : []),
    `<meta property="og:title" content="${esc(h.title)}" />`,
    `<meta property="og:type" content="${h.type}" />`,
    ...(h.url ? [`<meta property="og:url" content="${esc(h.url)}" />`] : []),
    `<meta property="og:site_name" content="${esc(APP.name)}" />`,
    ...(h.image
      ? [
          `<meta property="og:image" content="${esc(h.image.url)}" />`,
          `<meta property="og:image:type" content="${esc(h.image.type)}" />`,
          `<meta property="og:image:width" content="${h.image.width}" />`,
          `<meta property="og:image:height" content="${h.image.height}" />`,
          `<meta property="og:image:alt" content="${esc(h.image.alt)}" />`,
          `<meta name="twitter:card" content="summary_large_image" />`,
          `<meta name="twitter:image" content="${esc(h.image.url)}" />`,
          `<meta name="twitter:image:alt" content="${esc(h.image.alt)}" />`,
        ]
      : [`<meta name="twitter:card" content="summary" />`]),
    `<meta name="twitter:title" content="${esc(h.title)}" />`,
    ...(h.url && h.canonical ? [`<link rel="canonical" href="${esc(h.url)}" />`] : []),
  ];
}

/** The document with its title element replaced by the head's tags. */
export function withHead(html: string, tags: readonly string[]): string {
  // A replacer function, so a `$&` or `$'` in a title stays text and is never read as a replacement pattern.
  return html.replace(/<title>[^<]*<\/title>/, () => tags.join("\n    "));
}

/** A field's text as one line of at most the description length, cut at a word. */
export function descriptionOf(value: string): string | null {
  const line = value.replace(/\s+/g, " ").trim();
  if (!line) return null;
  if (line.length <= DESCRIPTION_MAX) return line;
  const cut = line.slice(0, DESCRIPTION_MAX - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > DESCRIPTION_MAX / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

// A workspace named like the app is named once.
const joinTitle = (...parts: (string | null)[]) =>
  [...new Set(parts.filter((p): p is string => !!p))].join(" · ");

/**
 * The document for a request: a public route gets its own title, description, canonical link, Open Graph and
 * Twitter tags before the app loads, so links shared and pages crawled read as the page. With a database
 * (production), a route under a workspace names the workspace and a record route names the record from its
 * published fields; an unknown workspace, and a record that is missing or not published, answer 404 with a
 * not-found head. The demo, whose data lives per visitor, gets the static head and is never indexed. Every
 * document carries its page's frame (`withFrame`).
 */
export async function documentFor(
  page: string,
  pathname: string,
  opts: { mode: AppMode; origin: string; db: Db | null; signedIn: boolean },
): Promise<{ html: string; status: 200 | 404 }> {
  const html = withFrame(page, pathname, opts.signedIn);
  const match = matchHead(pathname, opts.mode);
  if (!match) return { html, status: 200 };
  const { head, params } = match;
  const notFound = () => ({
    html: withHead(
      html,
      headTags({
        title: joinTitle(NOT_FOUND_TITLE, APP.name),
        description: null,
        url: null,
        canonical: false,
        noindex: true,
        type: "website",
        image: null,
      }),
    ),
    status: 404 as const,
  });
  let workspace: { id: string; name: string } | null = null;
  let record: { title: string; description: string | null } | null = null;
  if (head.tenant && opts.db) {
    const [row] = await opts.db
      .select({
        id: schema.shellWorkspace.id,
        name: schema.shellWorkspace.name,
      })
      .from(schema.shellWorkspace)
      .where(eq(schema.shellWorkspace.slug, params[head.tenant.param] ?? ""))
      .limit(1);
    if (!row) return notFound();
    workspace = row;
    if (head.record) {
      const id = params[head.record.param] ?? "";
      if (!RECORD_ID.test(id)) return notFound();
      record = await publishedRecord(opts.db, head, workspace.id, id);
      if (!record) return notFound();
    }
  }
  const url = `${opts.origin}${pathname}`;
  return {
    html: withHead(
      html,
      headTags({
        title: joinTitle(record?.title ?? head.title, workspace?.name ?? null, APP.name),
        description: record?.description ?? head.description,
        url,
        canonical: !head.record || !!record,
        noindex: opts.mode === "demo",
        type: record ? "article" : "website",
        image: cardFor(head, opts.origin),
      }),
    ),
    status: 200,
  };
}

/** A published record's head text, read only from the columns its route names; null when missing or unpublished. */
async function publishedRecord(
  db: Db,
  head: PublicHead,
  workspaceId: string,
  id: string,
): Promise<{ title: string; description: string | null } | null> {
  const { tenant, record } = head;
  if (!tenant || !record) return null;
  // Identifiers come from the generated registry, never from a request; the values are bound parameters.
  const description = record.descriptionColumn
    ? sql.identifier(record.descriptionColumn)
    : sql`null`;
  const result = (await db.execute(
    sql`select ${sql.identifier(record.titleColumn)} as title, ${description} as description from ${sql.identifier(tenant.table)} where workspace_id = ${workspaceId} and id = ${id} and ${sql.identifier(tenant.publishedColumn)} = true limit 1`,
  )) as unknown as { rows: { title: unknown; description: unknown }[] };
  const row = result.rows[0];
  if (!row) return null;
  const title = typeof row.title === "string" ? row.title.replace(/\s+/g, " ").trim() : "";
  return {
    title: title || head.title,
    description: typeof row.description === "string" ? descriptionOf(row.description) : null,
  };
}

/** The production sitemap: each parameterless public route, and each workspace page and record with published rows. */
export async function sitemapXml(origin: string, db: Db): Promise<string> {
  const urls: string[] = [];
  for (const head of PUBLIC_HEADS) {
    if (head.demoOnly || urls.length >= SITEMAP_MAX) continue;
    const { tenant, record } = head;
    const room = SITEMAP_MAX - urls.length;
    if (head.params.length === 0) urls.push(`${origin}${head.path}`);
    else if (tenant && head.params.length === (record ? 2 : 1)) {
      // Identifiers come from the generated registry, never from a request.
      const result = (await db.execute(
        record
          ? sql`select w.slug, t.id from ${schema.shellWorkspace} w join ${sql.identifier(tenant.table)} t on t.workspace_id = w.id where t.${sql.identifier(tenant.publishedColumn)} = true order by w.slug, t.id limit ${room}`
          : sql`select distinct w.slug from ${schema.shellWorkspace} w join ${sql.identifier(tenant.table)} t on t.workspace_id = w.id where t.${sql.identifier(tenant.publishedColumn)} = true order by w.slug limit ${room}`,
      )) as unknown as { rows: { slug: string; id?: string }[] };
      for (const { slug, id } of result.rows) {
        const path = head.path.replace(`$${tenant.param}`, encodeURIComponent(slug));
        urls.push(
          `${origin}${record ? path.replace(`$${record.param}`, encodeURIComponent(id ?? "")) : path}`,
        );
      }
    }
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${esc(u)}</loc></url>`),
    "</urlset>",
    "",
  ].join("\n");
}

/** Production invites crawlers to the sitemap; the demo is never indexed. */
export function robotsTxt(origin: string, mode: AppMode): string {
  return mode === "demo"
    ? "User-agent: *\nDisallow: /\n"
    : `User-agent: *\nDisallow: /rpc/\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`;
}
