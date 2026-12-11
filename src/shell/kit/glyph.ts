import type { AvatarTone } from "@app/ds";

/** The categorical container tones a tile is drawn on, in the avatar's order. */
export const GLYPH_TONES: readonly AvatarTone[] = [
  "primary",
  "secondary",
  "tertiary",
  "info",
  "success",
  "warning",
  "neutral",
];

/** A stable tone for a seed (a record's or a module's id): the same seed always draws the same tint. */
export function glyphTone(seed: string): AvatarTone {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return GLYPH_TONES[hash % GLYPH_TONES.length]!;
}

/** The letter a tile shows when it has no icon: the first letter or digit of the name, upper-cased; "" for none. */
export function glyphInitial(name: string): string {
  const first = Array.from(name.trim()).find((ch) => /[\p{L}\p{N}]/u.test(ch));
  return first ? first.toLocaleUpperCase("en-US") : "";
}
