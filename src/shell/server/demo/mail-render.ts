/** An email as its recipient reads it: the subject, the text part and the HTML part, and the one link in it. */
export interface RenderedEmail {
  subject: string;
  /** The text part, as the email adapter sends it: the message, a blank line, then the link. */
  text: string;
  /** The HTML part: the same words and link as a document of its own. */
  html: string;
  /** The absolute link on the app's origin, or null when the message names no app path. */
  link: string | null;
}

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (ch) => ESCAPES[ch]!);

/**
 * The body's one inline style: mail clients drop style sheets and read no design tokens, so an email carries its own
 * system font and spacing, and a long link wraps rather than widening the message.
 */
const BODY_STYLE =
  "margin: 16px; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; font-size: 14px; line-height: 1.5; overflow-wrap: anywhere";

/** An app path, never "//host" or a scheme: a message's link can only lead to the app's own origin. */
const isAppPath = (path: unknown): path is string =>
  typeof path === "string" &&
  path.startsWith("/") &&
  !path.startsWith("//") &&
  !path.includes("\\");

/** The message's lines as HTML: a run of "- " lines is a list, every other line a paragraph. */
function bodyHtml(text: string): string {
  const out: string[] = [];
  let items: string[] = [];
  const flush = () => {
    if (items.length)
      out.push(`<ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`);
    items = [];
  };
  for (const line of text.split("\n")) {
    if (line.startsWith("- ")) {
      items.push(line.slice(2));
      continue;
    }
    flush();
    if (line.trim()) out.push(`<p>${escapeHtml(line)}</p>`);
  }
  flush();
  return out.join("");
}

/** One composed block of a sending domain's message (`payload.blocks`), read here from a closed set. */
type Block =
  | { kind: "heading" | "text"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "button"; label: string; url: string }
  | { kind: "divider" };

const wordsIn = (v: unknown, max: number): string | null =>
  typeof v === "string" && v.trim() && v.length <= max ? v : null;
/** A button's address: https only, so a message may link out but never names a script or another scheme. */
const webAddress = (v: unknown): string | null =>
  typeof v === "string" && v.length <= 500 && /^https:\/\/[^\s<>"']+$/.test(v) ? v : null;

/** One block from the payload, or null when it is outside the set or over its bounds. */
function blockOf(v: unknown): Block | null {
  if (!v || typeof v !== "object") return null;
  const b: Record<string, unknown> = { ...v };
  if (b.kind === "heading" || b.kind === "text") {
    const text = wordsIn(b.text, b.kind === "heading" ? 120 : 2_000);
    return text ? { kind: b.kind, text } : null;
  }
  if (b.kind === "list" && Array.isArray(b.items) && b.items.length && b.items.length <= 12) {
    const items = b.items.map((i: unknown) => wordsIn(i, 200));
    return items.every((i): i is string => i !== null) ? { kind: "list", items } : null;
  }
  if (b.kind === "button") {
    const label = wordsIn(b.label, 40);
    const url = webAddress(b.url);
    return label && url ? { kind: "button", label, url } : null;
  }
  return b.kind === "divider" ? { kind: "divider" } : null;
}

/** The payload's blocks when every one is in the set, else null: the message then renders from its text. */
function blocksOf(v: unknown): Block[] | null {
  if (!Array.isArray(v) || !v.length || v.length > 30) return null;
  const blocks = v.map(blockOf);
  return blocks.every((b): b is Block => b !== null) ? blocks : null;
}

/** A composed message's body: headings, paragraphs (blank-line separated), lists, buttons and rules, all escaped. */
function blocksHtml(blocks: readonly Block[]): string {
  return blocks
    .map((b) => {
      switch (b.kind) {
        case "heading":
          return `<h1 style="${HEADING_STYLE}">${escapeHtml(b.text)}</h1>`;
        case "text":
          return b.text
            .split(/\n\s*\n/)
            .map((p) => p.trim())
            .filter(Boolean)
            .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
            .join("");
        case "list":
          return `<ul>${b.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`;
        case "button":
          return `<p><a href="${escapeHtml(b.url)}" style="${BUTTON_STYLE}">${escapeHtml(b.label)}</a></p>`;
        case "divider":
          return `<hr style="${RULE_STYLE}">`;
      }
    })
    .join("");
}

/** A composed message's own inline styles, as its body's: mail clients read no style sheet and no design token. */
const HEADING_STYLE = "font-size: 22px; line-height: 1.3; margin: 0 0 12px";
const BUTTON_STYLE =
  "display: inline-block; padding: 10px 18px; border-radius: 6px; background: #1f2937; color: #ffffff; text-decoration: none; font-weight: 600";
const RULE_STYLE = "border: 0; border-top: 1px solid #d1d5db; margin: 20px 0";
const FOOTER_STYLE = "font-size: 12px; color: #4b5563";
const PREHEADER_STYLE = "display: none; max-height: 0; overflow: hidden";

/** The footer lines a composed message ends with (`payload.footer`), each escaped; none when absent. */
const footerOf = (v: unknown): string[] =>
  Array.isArray(v) ? v.flatMap((l) => (wordsIn(l, 300) ? [String(l)] : [])).slice(0, 6) : [];

/**
 * The email an outbox message makes: `subject`, `text` and `path` from its payload, the path made absolute on the
 * app's origin. A composed message (a sending domain's `blocks`, `footer` and `preheader`) draws its HTML from its
 * blocks; its text part stays `text`. Every value is escaped; the HTML holds no script, no remote resource and no
 * style sheet, and links only to the app's origin or, from a button block, to an https address.
 */
export function renderEmail(
  message: { kind: string; payload: Record<string, unknown> },
  origin: string,
): RenderedEmail {
  const subject =
    typeof message.payload.subject === "string" && message.payload.subject
      ? message.payload.subject
      : message.kind;
  const words = typeof message.payload.text === "string" ? message.payload.text : "";
  const link = isAppPath(message.payload.path) ? `${origin}${message.payload.path}` : null;
  const text = [words, link ?? ""].filter(Boolean).join("\n\n");
  const linkHtml = link ? `<p><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p>` : "";
  const blocks = blocksOf(message.payload.blocks);
  const preheader = wordsIn(message.payload.preheader, 150);
  const footer = footerOf(message.payload.footer);
  const body = blocks
    ? [
        preheader ? `<span style="${PREHEADER_STYLE}">${escapeHtml(preheader)}</span>` : "",
        blocksHtml(blocks),
        linkHtml,
        footer.length
          ? `<hr style="${RULE_STYLE}">${footer.map((l) => `<p style="${FOOTER_STYLE}">${escapeHtml(l)}</p>`).join("")}`
          : "",
      ].join("")
    : `${bodyHtml(words)}${linkHtml}`;
  const html = [
    "<!doctype html>",
    '<html lang="en">',
    '<head><meta charset="utf-8"><meta name="color-scheme" content="light">',
    `<title>${escapeHtml(subject)}</title></head>`,
    `<body style="${BODY_STYLE}">${body}</body>`,
    "</html>",
  ].join("");
  return { subject, text, html, link };
}
