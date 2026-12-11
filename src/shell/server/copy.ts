import { copy } from "../../custom/copy";
import en from "../../translations/en.json";

/** A shell, module or src/custom/ copy key: the same keys the screens' `t()` takes. */
export type CopyKey = keyof typeof en | keyof typeof copy;

/** A value for a `{{param}}`; a number prints with the locale's grouping. */
export type CopyParams = Readonly<Record<string, string | number>>;

/** A copy key or a param the server code names that the catalogue lacks: a defect, so the email or file is not made. */
export class CopyMissing extends Error {}

// src/custom/copy.ts keys start with `custom.`, which no shell or module key does, so neither shadows the other.
const messages: Readonly<Record<string, string>> = {
  ...en,
  ...Object.fromEntries(
    Object.entries(copy as Record<string, { text: string }>).map(([k, e]) => [k, e.text]),
  ),
};
const plurals = new Intl.PluralRules("en-US");
const numbers = new Intl.NumberFormat("en-US");

/**
 * The app's copy for server code (emails, jobs, generated files), with the definition's overrides applied. A numeric
 * `count` param picks the entry's form for that count where it has one (i18next's `key_one`), as the screens do.
 */
export function t(key: CopyKey, params: CopyParams = {}): string {
  const count = params.count;
  const text =
    (typeof count === "number" ? messages[`${key}_${plurals.select(count)}`] : undefined) ??
    messages[key];
  if (text === undefined) throw new CopyMissing(`no copy for ${key}`);
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, name: string) => {
    const value = params[name];
    if (value === undefined) throw new CopyMissing(`${key} needs the param ${name}`);
    return typeof value === "number" ? numbers.format(value) : value;
  });
}
