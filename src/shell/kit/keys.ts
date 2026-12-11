/** A key in a chord: the platform's command key, Shift, or the key itself as printed on it. */
export type KeyToken = "mod" | "shift" | string;

/**
 * A shortcut's chords as their keys (`mod+shift+k` → [["mod", "shift", "K"]]); a sequence such as `g d` is one
 * chord per key, pressed one after another.
 */
export function chordParts(keys: string): KeyToken[][] {
  return keys
    .split(" ")
    .filter(Boolean)
    .map((chord) =>
      chord
        .split("+")
        .filter(Boolean)
        .map((k) => (k === "mod" || k === "shift" ? k : k.toLocaleUpperCase("en-US"))),
    );
}

/** Whether the visitor's keyboard has a Command key, where the command chords use it rather than Control. */
export function appleKeyboard(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
}

/**
 * A shortcut as one line of text, as a menu shows it beside an action: "⌘⇧K" on an Apple keyboard, "Ctrl+Shift+K"
 * elsewhere, sequences separated by a space. `names` holds the copy for Ctrl and Shift.
 */
export function chordText(
  keys: string,
  apple: boolean,
  names: { ctrl: string; shift: string },
): string {
  return chordParts(keys)
    .map((chord) =>
      chord
        .map((k) =>
          k === "mod"
            ? apple
              ? "⌘"
              : names.ctrl
            : k === "shift"
              ? apple
                ? "⇧"
                : names.shift
              : k,
        )
        .join(apple ? "" : "+"),
    )
    .join(" ");
}
