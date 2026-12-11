// The rules src/custom/ copy and notification kinds meet beyond their types: the checks module copy meets (each
// text fits its maxLen and uses exactly its params) and the ones only a list can break (one id per kind).
import type { CustomCopyEntry, NotificationKindExtension } from "../api/extensions";

const PARAM = /\{\{\s*([a-zA-Z][a-zA-Z0-9]*)\s*\}\}/g;

/** The {{params}} a text uses, sorted and unique. */
export const paramsOf = (text: string): string[] =>
  [...new Set([...text.matchAll(PARAM)].map((m) => m[1]!))].sort();

/** What is wrong with src/custom/copy.ts, one line per problem. */
export function copyProblems(copy: Readonly<Record<string, CustomCopyEntry>>): string[] {
  const out: string[] = [];
  for (const [key, e] of Object.entries(copy)) {
    if (!/^custom\.[A-Za-z0-9.]+$/.test(key))
      out.push(`${key}: an operator key starts with custom. and holds letters, digits and dots`);
    if (!e.text.trim()) out.push(`${key}: the text is empty`);
    if (!e.context.trim()) out.push(`${key}: the context is empty`);
    if (e.text.length > e.maxLen)
      out.push(`${key}: ${e.text.length} characters; at most ${e.maxLen}`);
    const used = paramsOf(e.text).join(",");
    const declared = [...new Set(e.params)].sort().join(",");
    if (used !== declared || e.params.length !== new Set(e.params).size)
      out.push(
        `${key}: the text uses the params ${used || "(none)"}; params lists ${e.params.join(",") || "(none)"}`,
      );
  }
  return out;
}

/** What is wrong with src/custom/notifications.ts against its copy, one line per problem. */
export function kindProblems(
  kinds: readonly NotificationKindExtension[],
  copy: Readonly<Record<string, CustomCopyEntry>>,
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const k of kinds) {
    if (!/^custom\.[A-Za-z][A-Za-z0-9]{0,39}$/.test(k.id))
      out.push(`${k.id}: a kind's id is custom. then up to 40 letters and digits`);
    if (seen.has(k.id)) out.push(`${k.id}: the id is declared twice`);
    seen.add(k.id);
    if (new Set(k.channels).size !== k.channels.length)
      out.push(`${k.id}: a channel is listed twice`);
    if (!copy[k.label]) out.push(`${k.id}: the label ${k.label} is not in src/custom/copy.ts`);
    if (!copy[k.message])
      out.push(`${k.id}: the message ${k.message} is not in src/custom/copy.ts`);
  }
  return out;
}
