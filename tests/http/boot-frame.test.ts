// The frame the document draws before the entry script runs: the signed-in frame by default, a page outside the
// signed-in layout and a visitor without a session the page's own, swapped by the server between the frame's comments.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOOT_END, BOOT_START, PAGE_FRAME, SIGNED_OUT_PATHS } from "../../src/generated/boot";
import { PUBLIC_HEADS } from "../../src/generated/heads";
import { documentFor, withFrame } from "../../src/shell/server/heads";

const INDEX = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const APP_FRAME = 'data-shell-boot="app"';
const framed = (html: string) => html.slice(html.indexOf(BOOT_START), html.indexOf(BOOT_END));

describe("the boot frame", () => {
  it("sits in index.html between its comments, before the root, with a busy main named by the copy", () => {
    const frame = framed(INDEX);
    expect(frame).toContain(APP_FRAME);
    expect(frame).toContain('aria-busy="true"');
    expect(frame).toMatch(/role="status"[^>]*>\s*Loading the page\s*</);
    expect(INDEX.indexOf(BOOT_END)).toBeLessThan(INDEX.indexOf('<div id="root">'));
    expect(INDEX.match(/<main\b/g)).toHaveLength(1);
  });

  it("gives every signed-out and public page the page's frame and keeps the signed-in frame elsewhere", () => {
    const outside = [
      "/sign-in",
      "/reset-password",
      "/sign-in/",
      ...PUBLIC_HEADS.map((h) => h.path.replace(/\$[A-Za-z]+/g, "x")),
    ];
    for (const path of outside) {
      expect(
        SIGNED_OUT_PATHS.some((p) => p.test(path)),
        path,
      ).toBe(true);
      const html = withFrame(INDEX, path, true);
      expect(framed(html), path).toBe(`${BOOT_START}${PAGE_FRAME}`);
      expect(html).not.toContain(APP_FRAME);
    }
    for (const path of ["/", "/dashboard", "/settings", "/qa-no-such-page", "/sign-in-later"])
      expect(withFrame(INDEX, path, true), path).toBe(INDEX);
  });

  it("gives a visitor without a session the page's frame on a signed-in path, since the client sends them to sign in", () => {
    for (const path of ["/", "/dashboard", "/settings", "/sign-in"]) {
      const html = withFrame(INDEX, path, false);
      expect(framed(html), path).toBe(`${BOOT_START}${PAGE_FRAME}`);
      expect(html).not.toContain(APP_FRAME);
    }
  });

  it("leaves a document without the frame's comments as it is", () => {
    const doc = '<html><body><div id="root"></div></body></html>';
    expect(withFrame(doc, "/sign-in", false)).toBe(doc);
  });

  it("serves the page's frame with a public page's head, and the signed-in frame with the static head", async () => {
    const opts = {
      mode: "demo" as const,
      origin: "https://app.example",
      db: null,
      signedIn: true,
    };
    for (const head of PUBLIC_HEADS) {
      const doc = await documentFor(INDEX, head.path.replace(/\$[A-Za-z]+/g, "north"), opts);
      expect(doc.html).toContain(PAGE_FRAME);
      expect(doc.html).not.toContain(APP_FRAME);
    }
    expect((await documentFor(INDEX, "/dashboard", opts)).html).toBe(INDEX);
    const signedOut = (await documentFor(INDEX, "/dashboard", { ...opts, signedIn: false })).html;
    expect(signedOut).toContain(PAGE_FRAME);
    expect(signedOut).not.toContain(APP_FRAME);
  });
});
