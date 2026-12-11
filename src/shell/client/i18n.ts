import { copy } from "../../custom/copy";
import en from "../../translations/en.json";

/** A shell, module or src/custom/ copy key. */
export type MessageKey = keyof typeof en | keyof typeof copy;

// src/custom/copy.ts keys start with `custom.`, which no shell or module key does, so neither shadows the other.
const messages: Record<string, string> = {
  ...en,
  ...Object.fromEntries(
    Object.entries(copy as Record<string, { text: string }>).map(([k, e]) => [k, e.text]),
  ),
};

export function t(key: MessageKey, params: Record<string, string> = {}): string {
  return messages[key]!.replace(
    /\{\{\s*(\w+)\s*\}\}/g,
    (_, name: string) => params[name] ?? `{{${name}}}`,
  );
}

/** Whether a copy key exists, for labels that may come from a module's optional keys. */
export const has = (key: string): key is MessageKey => key in messages;
