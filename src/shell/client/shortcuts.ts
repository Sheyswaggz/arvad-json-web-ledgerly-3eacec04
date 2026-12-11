import { useEffect, useRef } from "react";
import { SHORTCUTS } from "../../generated/registry";
import { useActions } from "./actions";
import type { MessageKey } from "./i18n";
import type { Me } from "./me";
import { onRoute } from "./shortcut-list";

/** The chords the shell binds itself, with what each does; the same set as `SHELL_SHORTCUTS` in the spec. */
export const SHELL_KEYS: readonly { keys: string; label: MessageKey }[] = [
  { keys: "mod+k", label: "shell.shortcuts.palette" },
  { keys: "?", label: "shell.shortcuts.help" },
  { keys: "/", label: "shell.shortcuts.search" },
];

const CHARACTER_SHORTCUTS_KEY = "app.characterShortcuts";

/** Whether single-key shortcuts are on in this browser; on until the person turns them off. */
export function characterShortcutsOn(): boolean {
  try {
    return localStorage.getItem(CHARACTER_SHORTCUTS_KEY) !== "off";
  } catch {
    return true;
  }
}

/** Turns single-key shortcuts on or off in this browser (WCAG 2.1.4). */
export function setCharacterShortcuts(on: boolean) {
  try {
    if (on) localStorage.removeItem(CHARACTER_SHORTCUTS_KEY);
    else localStorage.setItem(CHARACTER_SHORTCUTS_KEY, "off");
  } catch {
    // Storage refused (private mode, quota): the switch holds for this visit only.
  }
}

const editable = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
const inDialog = (el: EventTarget | null) =>
  el instanceof Element && !!el.closest('[role="dialog"], [role="alertdialog"]');

/**
 * The app's keyboard shortcuts: chords with mod, `g <letter>` sequences and single keys. Character
 * shortcuts never fire in an editable field or an open dialog, and stop when the person turns them off (WCAG 2.1.4).
 */
export function useShortcuts(me: Me, openPalette: () => void, openShortcuts: () => void) {
  const actions = useActions();
  const pending = useRef<string | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (mod && key === "k") return; // the palette binds its own chord
      const chord = mod
        ? `mod+${e.shiftKey ? "shift+" : ""}${key}`
        : pending.current
          ? `${pending.current} ${key}`
          : key;
      const character = !mod;
      if (character && (editable(e.target) || inDialog(e.target) || !characterShortcutsOn()))
        return;
      if (!mod && key === "g" && !pending.current) {
        pending.current = "g";
        window.setTimeout(() => (pending.current = null), 1200);
        return;
      }
      pending.current = null;
      if (chord === "/" || chord === "?") {
        e.preventDefault();
        if (chord === "/") openPalette();
        else openShortcuts();
        return;
      }
      const path = window.location.pathname;
      const hit = SHORTCUTS.find(
        (s) =>
          s.keys === chord &&
          (s.scope === "global" || onRoute(s.scope, path)) &&
          actions.allowed(s.action),
      );
      if (!hit) return;
      e.preventDefault();
      actions.run(hit.action);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actions, me, openPalette, openShortcuts]);
}
