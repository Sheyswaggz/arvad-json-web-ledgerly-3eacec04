import type { PaletteSectionDef, ShortcutEntry } from "../api/registry-types";

/** One line of the shortcuts dialog: what the keys do. */
export interface ShortcutRow {
  /** The shortcut's id. */
  id: string;
  /** What it does, as the person reads it. */
  label: string;
  /** Its chord or sequence (`mod+k`, `g d`, `c`). */
  keys: string;
  /** Where it works, for a shortcut bound to one page. */
  where?: string;
}

/** A titled group of shortcuts in the dialog. */
export interface ShortcutGroup {
  /** The group's id. */
  id: string;
  /** Its heading. */
  title: string;
  /** Its shortcuts, in the order they are declared. */
  rows: ShortcutRow[];
}

/**
 * The shortcuts dialog's groups: the shell's own first, then each module shortcut under the palette section that
 * holds its action (or under `other`), only those the person may run. A shortcut bound to one page says which.
 */
export function shortcutGroups(input: {
  shell: readonly { keys: string; label: string }[];
  shortcuts: readonly ShortcutEntry[];
  palette: readonly PaletteSectionDef[];
  allowed: (action: string) => boolean;
  actionLabel: (action: string) => string;
  sectionTitle: (section: string) => string;
  pageOf: (path: string) => string;
  generalTitle: string;
  otherTitle: string;
}): ShortcutGroup[] {
  const groups: ShortcutGroup[] = [
    {
      id: "shell",
      title: input.generalTitle,
      rows: input.shell.map((s) => ({ id: `shell:${s.keys}`, label: s.label, keys: s.keys })),
    },
  ];
  const sectionOf = (action: string) =>
    input.palette.find((s) => s.actions.some((a) => a.id === action))?.section;
  for (const s of input.shortcuts) {
    if (!input.allowed(s.action)) continue;
    const section = sectionOf(s.action);
    const id = section ?? "other";
    let group = groups.find((g) => g.id === id);
    if (!group) {
      group = { id, title: section ? input.sectionTitle(section) : input.otherTitle, rows: [] };
      groups.push(group);
    }
    group.rows.push({
      id: s.id,
      label: input.actionLabel(s.action),
      keys: s.keys,
      ...(s.scope === "global" ? {} : { where: input.pageOf(s.scope) }),
    });
  }
  // The catch-all group reads last, after the named sections.
  return [...groups.filter((g) => g.id !== "other"), ...groups.filter((g) => g.id === "other")];
}

/** Whether a page's path is a route's (`/items/$itemId` holds `/items/it-1`), for a shortcut bound to that route. */
export function onRoute(route: string, path: string): boolean {
  const trim = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
  const want = trim(route).split("/");
  const have = trim(path).split("/");
  return (
    want.length === have.length &&
    want.every((segment, i) => (segment.startsWith("$") ? have[i] !== "" : segment === have[i]))
  );
}
