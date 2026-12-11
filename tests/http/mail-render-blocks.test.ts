import { describe, expect, it } from "vitest";
import { replyFields } from "../../src/shell/server/adapters-live";
import { renderEmail } from "../../src/shell/server/demo/mail-render";

const ORIGIN = "https://app.example.com";
const composed = (blocks: unknown, extra: Record<string, unknown> = {}) =>
  renderEmail(
    {
      kind: "campaigns.campaign",
      payload: { subject: "Autumn", text: "Text part", blocks, ...extra },
    },
    ORIGIN,
  );

describe("composed emails", () => {
  it("draws headings, paragraphs, lists, buttons, rules, the preheader and the footer, all escaped", () => {
    const { html, text } = composed(
      [
        { kind: "heading", text: "New <in>" },
        { kind: "text", text: "One\n\nTwo & three" },
        { kind: "list", items: ["Mugs", "Throws"] },
        { kind: "button", label: "Shop", url: "https://shop.example/autumn?a=1&b=2" },
        { kind: "divider" },
      ],
      { preheader: "Small batches", footer: ["14 Cliffe High Street", "Reply <stop>"] },
    );
    expect(text).toBe("Text part");
    expect(html).toContain("<h1");
    expect(html).toContain("New &lt;in&gt;");
    expect(html).toContain("<p>One</p><p>Two &amp; three</p>");
    expect(html).toContain("<ul><li>Mugs</li><li>Throws</li></ul>");
    expect(html).toContain('href="https://shop.example/autumn?a=1&amp;b=2"');
    expect(html).toContain("<hr");
    expect(html).toContain("Small batches");
    expect(html).toContain("Reply &lt;stop&gt;");
    expect(html).not.toMatch(/<script|<img|<link/);
  });

  it("falls back to the text part when any block is outside the set", () => {
    for (const bad of [
      [{ kind: "button", label: "Go", url: "javascript:alert(1)" }],
      [{ kind: "script", text: "x" }],
      [{ kind: "text", text: "" }],
      "not blocks",
    ]) {
      const { html } = composed(bad);
      expect(html).toContain("<p>Text part</p>");
      expect(html).not.toContain("javascript:");
    }
  });
});

describe("a sending domain's reply address", () => {
  it("becomes the Reply-To with an unsubscribe-by-reply header, and is left out when absent or malformed", () => {
    expect(replyFields({ replyTo: "team@shop.example" })).toEqual({
      replyTo: "team@shop.example",
      headers: { "List-Unsubscribe": "<mailto:team@shop.example?subject=unsubscribe>" },
    });
    for (const replyTo of [
      undefined,
      42,
      "not an address",
      "a@b.example>, c@d.example",
      "a@b.example?cc=c@d.example",
    ])
      expect(replyFields({ replyTo })).toEqual({});
  });
});
