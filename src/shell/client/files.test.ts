// @vitest-environment jsdom
// A file an action returned downloads from the shell's file route under the name the server stored.
import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadFile, fileHref } from "./files";

describe("downloadFile", () => {
  afterEach(() => vi.restoreAllMocks());

  it("follows the file's href with the stored name as the download", () => {
    const clicked: { href: string; download: string }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push({
        href: this.getAttribute("href")!,
        download: this.download,
      });
    });
    const key = "ws-1/2b1f0c9e-4d0a-4c55-9b8e-0f4b7f0d5a11";
    downloadFile({ href: fileHref(key), name: "INV-1044.pdf" });
    expect(clicked).toEqual([{ href: `/api/shell/files/${key}`, download: "INV-1044.pdf" }]);
  });
});
