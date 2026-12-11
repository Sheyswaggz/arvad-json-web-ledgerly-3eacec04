// Public document heads: every value escaped whatever a record or workspace holds, the demo never indexed, a
// record page without its record keeping no canonical link, and a card named only when the assets step drew it.
import { existsSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ASSETS, type AssetFile } from "../../src/generated/assets";
import { PUBLIC_HEADS } from "../../src/generated/heads";
import {
  descriptionOf,
  documentFor,
  headTags,
  matchHead,
  withHead,
} from "../../src/shell/server/heads";

const HOSTILE = `</title><script>alert("x")</script> $' $& $\` & 'q'`;
const DOC =
  '<!doctype html><html><head><title>App</title></head><body><div id="root"></div></body></html>';

describe("public heads", () => {
  it("escapes a hostile title and description in every tag, and never reads them as replacement patterns", () => {
    const html = withHead(
      DOC,
      headTags({
        title: HOSTILE,
        description: HOSTILE,
        url: `https://app.example/p/a"b`,
        canonical: true,
        noindex: false,
        type: "article",
        image: null,
      }),
    );
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("</title><script");
    // `$'` would paste the rest of the document and `$&` the matched title; both stay literal.
    expect(html.match(/<body>/g)).toHaveLength(1);
    expect(html).not.toContain("<title>App</title>");
    expect(html).toContain(
      "&lt;/title&gt;&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; $&#39; $&amp; $` &amp; &#39;q&#39;",
    );
    expect(html).toContain('<link rel="canonical" href="https://app.example/p/a&quot;b" />');
    for (const tag of ["og:title", "twitter:title", "og:description", "twitter:description"])
      expect(html).toContain(tag);
  });

  it("marks a page noindex and leaves out the canonical link when asked", () => {
    const tags = headTags({
      title: "T",
      description: null,
      url: "https://app.example/x",
      canonical: false,
      noindex: true,
      type: "website",
      image: null,
    }).join("\n");
    expect(tags).toContain('<meta name="robots" content="noindex" />');
    expect(tags).not.toContain("canonical");
    expect(tags).not.toContain("description");
  });

  it("cuts a long description at a word, on one line", () => {
    expect(descriptionOf("  two\n\nlines  ")).toBe("two lines");
    expect(descriptionOf("   ")).toBeNull();
    const long = descriptionOf("word ".repeat(80))!;
    expect(long.length).toBeLessThanOrEqual(160);
    expect(long.endsWith("word…")).toBe(true);
  });

  it("matches every public route's own path, and the demo's head is never indexed", async () => {
    for (const head of PUBLIC_HEADS) {
      const path = head.path.replace(/\$[A-Za-z]+/g, "north-studio");
      expect(matchHead(path, "demo")?.head.id).toBe(head.id);
      const doc = await documentFor(DOC, path, {
        mode: "demo",
        origin: "https://app.example",
        db: null,
        signedIn: false,
      });
      expect(doc.status).toBe(200);
      expect(doc.html).toContain('<meta name="robots" content="noindex" />');
      // A record page in the demo has no record read on the server, so its title follows the page's heading.
      expect(doc.html.includes('rel="canonical"')).toBe(!head.record);
    }
    expect(matchHead("/p/%E0%A4%A/x", "demo")).toBeNull();
  });

  it("names a card with its absolute URL, size, type and alt, and asks for the large summary only then", () => {
    const content = {
      title: "T",
      description: null,
      url: "https://app.example/x",
      canonical: true,
      noindex: false,
      type: "website" as const,
    };
    const card = headTags({
      ...content,
      image: {
        url: "https://app.example/brand/og.abc.png",
        type: "image/png",
        width: 1200,
        height: 630,
        alt: HOSTILE,
      },
    }).join("\n");
    expect(card).toContain(
      '<meta property="og:image" content="https://app.example/brand/og.abc.png" />',
    );
    expect(card).toContain('<meta property="og:image:width" content="1200" />');
    expect(card).toContain('<meta property="og:image:height" content="630" />');
    expect(card).toContain('<meta property="og:image:type" content="image/png" />');
    expect(card).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(card).toContain(
      '<meta name="twitter:image" content="https://app.example/brand/og.abc.png" />',
    );
    expect(card).not.toContain("<script>");
    expect(card).not.toContain('content="summary"');
    const none = headTags({ ...content, image: null }).join("\n");
    expect(none).toContain('<meta name="twitter:card" content="summary" />');
    expect(none).not.toContain("og:image");
    expect(none).not.toContain("twitter:image");
  });
});

describe("public heads and the Open Graph card", () => {
  const FILE: AssetFile = {
    path: "/brand/og.0123456789ab.png",
    type: "image/png",
    width: 1200,
    height: 630,
  };
  /** The heads module over a stand-in asset table. */
  const headsWith = async (assets: Record<string, AssetFile>) => {
    vi.resetModules();
    vi.doMock("../../src/generated/assets", () => ({ ASSETS: assets }));
    return import("../../src/shell/server/heads");
  };
  afterEach(() => {
    vi.doUnmock("../../src/generated/assets");
    vi.resetModules();
  });

  it("names no image while the assets step has drawn no card", async () => {
    const heads = await headsWith({});
    for (const head of PUBLIC_HEADS) {
      expect(heads.cardFor(head, "https://app.example")).toBeNull();
      const path = head.path.replace(/\$[A-Za-z]+/g, "north-studio");
      const doc = await heads.documentFor(DOC, path, {
        mode: "demo",
        origin: "https://app.example",
        db: null,
        signedIn: false,
      });
      expect(doc.html).not.toContain("og:image");
      expect(doc.html).toContain('<meta name="twitter:card" content="summary" />');
    }
  });

  it("gives every public page the app's card, and a route its own card when one is drawn", async () => {
    const [own, other] = PUBLIC_HEADS;
    const heads = await headsWith({
      "og-card": FILE,
      ...(own ? { [`og-card:${own.id}`]: { ...FILE, path: "/brand/og.route.png" } } : {}),
    });
    const { APP } = await import("../../src/generated/config");
    for (const head of PUBLIC_HEADS) {
      const card = heads.cardFor(head, "https://app.example")!;
      const mine = head.id === own?.id;
      expect(card.url).toBe(`https://app.example${mine ? "/brand/og.route.png" : FILE.path}`);
      expect(card.alt).toBe(
        mine && head.title !== APP.name ? `${head.title} · ${APP.name}` : APP.name,
      );
      const path = head.path.replace(/\$[A-Za-z]+/g, "north-studio");
      const doc = await heads.documentFor(DOC, path, {
        mode: "demo",
        origin: "https://app.example",
        db: null,
        signedIn: false,
      });
      expect(doc.html).toContain(`<meta property="og:image" content="${card.url}" />`);
      expect(doc.html).toContain('<meta name="twitter:card" content="summary_large_image" />');
    }
    if (other)
      expect(heads.cardFor(other, "https://app.example")!.url).toBe(
        `https://app.example${FILE.path}`,
      );
  });

  it("names only cards the build serves: each card the step listed is a PNG of its listed size under public/", () => {
    for (const [key, file] of Object.entries(ASSETS).filter(
      ([k]) => k === "og-card" || k.startsWith("og-card:"),
    )) {
      const at = new URL(`../../public${file.path}`, import.meta.url);
      expect(existsSync(at), key).toBe(true);
      const png = readFileSync(at);
      expect(file.type).toBe("image/png");
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([file.width, file.height]);
    }
  });
});
