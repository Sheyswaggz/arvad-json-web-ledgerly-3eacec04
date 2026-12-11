// The server's copy: the catalogue's text with the definition's overrides, its params filled, the singular form for a
// count of one, and a missing key or param refused rather than mailed. Runs over whichever entries this app has.
import { describe, expect, it } from "vitest";
import { copy } from "../../custom/copy";
import en from "../../translations/en.json";
import { CopyMissing, t, type CopyKey } from "./copy";

const words: Record<string, string> = en;
const paramsOf = (text: string) => [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]!);
const withParam = Object.keys(words).find(
  (k) => !k.endsWith("_one") && paramsOf(words[k]!).length > 0,
);
const plural = Object.keys(words)
  .filter((k) => k.endsWith("_one"))
  .map((k) => k.slice(0, -"_one".length))
  .find((k) => paramsOf(words[k]!).includes("count"));

describe("server copy", () => {
  it("is the catalogue's text, with the app's name where the definition put it", () => {
    expect(t("app.name")).toBe(en["app.name"]);
    for (const [key, entry] of Object.entries(copy as Record<string, { text: string }>))
      if (paramsOf(entry.text).length === 0) expect(t(key as CopyKey)).toBe(entry.text);
  });

  it.skipIf(!withParam)("fills every param, numbers with the locale's grouping", () => {
    const names = paramsOf(words[withParam!]!);
    const values = Object.fromEntries(names.map((n, i) => [n, `v${i}`]));
    const out = t(withParam as CopyKey, values);
    for (const v of Object.values(values)) expect(out).toContain(v);
    expect(out).not.toMatch(/\{\{/);
    const numeric = t(withParam as CopyKey, Object.fromEntries(names.map((n) => [n, 12400])));
    expect(numeric).toContain("12,400");
  });

  it.skipIf(!plural)(
    "takes the singular form for one and the plain entry for any other count",
    () => {
      const rest = Object.fromEntries(
        paramsOf(words[plural!]!)
          .filter((n) => n !== "count")
          .map((n) => [n, "x"]),
      );
      expect(t(plural as CopyKey, { ...rest, count: 1 })).toBe(
        words[`${plural}_one`]!.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, n: string) =>
          n === "count" ? "1" : "x",
        ),
      );
      expect(t(plural as CopyKey, { ...rest, count: 2 })).toBe(
        words[plural!]!.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, n: string) =>
          n === "count" ? "2" : "x",
        ),
      );
    },
  );

  it("refuses a key the catalogue lacks and a param the call leaves out", () => {
    expect(() => t("shell.no.such.key" as CopyKey)).toThrow(CopyMissing);
    if (withParam) expect(() => t(withParam as CopyKey)).toThrow(CopyMissing);
  });
});
