import { MAX_NAV_CHILDREN, type NavChild, type NavItem, type NavSection } from "@app/ds";

/** A sidebar destination this person may open, with its place in an app of several owners. */
export interface PlacedItem {
  id: string;
  label: string;
  href: string;
  icon: string;
  count?: { value: number; label: string };
  /** Behind its owner's More child when the owner's pages do not all fit as children. */
  secondary?: boolean;
}

/** A sidebar section this person sees; an owner's section in an app of several owners carries its entry. */
export interface PlacedSection {
  id: string;
  label?: string;
  items: PlacedItem[];
  /** The owner's one parent entry, open over its pages while one of them (`paths`, route patterns) is in view. */
  entry?: {
    label: string;
    icon: string;
    href: string;
    paths: readonly string[];
  };
}

/** The shell's own sections, by the ids the compiler gives them. */
const HOME = "shell.home";
const SHELL = "shell.nav";

const strip = ({ secondary: _secondary, ...item }: PlacedItem): NavItem => item;
const child = ({ id, label, href, count }: PlacedItem): NavChild => ({
  id,
  label,
  href,
  ...(count ? { count } : {}),
});

/** The design system's rule for a destination holding a path: the path itself or one below it. */
const holds = (href: string, pathname: string) =>
  pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

/**
 * An owner's pages that wait behind its More child: none when every page fits as a child, else all but its first
 * MAX_NAV_CHILDREN - 1 primary pages. The settings page lists the same pages.
 */
export function behindMore<T extends { secondary?: boolean }>(items: readonly T[]): T[] {
  if (items.length <= MAX_NAV_CHILDREN) return [];
  const primary = items.filter((i) => !i.secondary).slice(0, MAX_NAV_CHILDREN - 1);
  return items.filter((i) => !primary.includes(i));
}

/**
 * An owner's children: its pages not behind More, then one More child opening the first page behind it; on a page
 * behind More the child is that page under its own name, so the sidebar's one current destination is the page in
 * view.
 */
function childrenOf(section: PlacedSection, pathname: string, more: string): NavChild[] {
  const behind = behindMore(section.items);
  if (!behind.length) return section.items.map(child);
  const shown = behind.find((i) => i.href === pathname);
  return [
    ...section.items.filter((i) => !behind.includes(i)).map(child),
    {
      id: `${section.id}.more`,
      label: shown ? shown.label : more,
      href: (shown ?? behind[0]!).href,
    },
  ];
}

/**
 * The sidebar as an app of several owners draws it (research/ui-quality.md §4a): one group holding the home, the
 * inbox and one parent entry per owner whose children are its pages, open in place while one of the owner's pages
 * is in view. On an owner's page that no child holds (a setup page), the entry's own address is that page, so the
 * entry opens with no child current. The shell's admin pages show as a Settings section only while one of them is
 * the page; the account menu and the settings page lead to them. Without owner entries (a one-owner app) every
 * section shows as it is. `page` is the current route's pattern (`/crm/deals/$dealId`), `pathname` the current path.
 */
export function compactSections(
  sections: readonly PlacedSection[],
  page: string | null,
  pathname: string,
  labels: { more: string; settings: string },
): NavSection[] {
  if (!sections.some((s) => s.entry))
    return sections.map((s) => ({
      id: s.id,
      ...(s.label ? { label: s.label } : {}),
      items: s.items.map(strip),
    }));
  const owners = sections
    .filter((s) => s.entry)
    .map((s): NavItem => {
      const children = childrenOf(s, pathname, labels.more);
      const unheld =
        page !== null &&
        s.entry!.paths.includes(page) &&
        !children.some((c) => holds(c.href, pathname));
      return {
        id: `${s.id}.entry`,
        label: s.entry!.label,
        href: unheld ? pathname : s.entry!.href,
        icon: s.entry!.icon,
        children,
      };
    });
  const top = [
    ...(sections.find((s) => s.id === HOME)?.items ?? []).map(strip),
    ...(sections.find((s) => s.id === SHELL)?.items.filter((i) => !i.secondary) ?? []).map(strip),
    ...owners,
  ];
  const out: NavSection[] = [{ id: HOME, items: top }];
  const admin = sections.find((s) => s.id === SHELL)?.items.filter((i) => i.secondary) ?? [];
  if (admin.some((i) => i.href === pathname))
    out.push({ id: SHELL, label: labels.settings, items: admin.map(strip) });
  return out.filter((s) => s.items.length);
}

/**
 * How many destinations the sidebar draws while it loads: in an app of several owners, the one group on a page no
 * owner holds (the home, the inbox and one closed entry per owner); otherwise every destination the sidebar lists.
 */
export function loadingPlaces(
  sections: readonly {
    id: string;
    items: readonly { secondary?: true }[];
    entry?: unknown;
  }[],
): number {
  if (!sections.some((s) => s.entry)) return sections.reduce((n, s) => n + s.items.length, 0);
  return sections.reduce(
    (n, s) =>
      n +
      (s.entry
        ? 1
        : s.id === HOME
          ? s.items.length
          : s.id === SHELL
            ? s.items.filter((i) => !i.secondary).length
            : 0),
    0,
  );
}

/** A width band of the design system's layout. */
export type Width = "compact" | "medium" | "expanded";

/**
 * The widths whose navigation container draws an owner as one entry and none of its pages: the top bar and the
 * bottom bar. The sidebar, the rail and the menu drawer open an owner's pages under its entry.
 */
export function flatWidths(layout: {
  readonly compact: string;
  readonly medium: string;
  readonly expanded: string;
}): Width[] {
  return [
    ...(layout.compact === "bottom-nav" ? (["compact"] as const) : []),
    ...(layout.medium === "top" ? (["medium"] as const) : []),
    ...(layout.expanded === "top" ? (["expanded"] as const) : []),
  ];
}

/**
 * In an app of several owners, the owner whose page is in view and its pages as the sidebar lists them, for a row
 * of links where the navigation container cannot list them; null on a page no owner holds, in a one-owner app, or
 * when the owner has a single page (its entry already opens it). `current` is the child holding the page, if any.
 */
export function ownerInView(
  sections: readonly PlacedSection[],
  page: string | null,
  pathname: string,
  more: string,
): { id: string; label: string; children: NavChild[]; current?: string } | null {
  const owner = sections.find(
    (s) =>
      s.entry &&
      ((page !== null && s.entry.paths.includes(page)) ||
        s.items.some((i) => holds(i.href, pathname))),
  );
  if (!owner) return null;
  const children = childrenOf(owner, pathname, more);
  if (children.length < 2) return null;
  const current = children
    .filter((c) => holds(c.href, pathname))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return {
    id: owner.id,
    label: owner.entry!.label,
    children,
    ...(current ? { current: current.id } : {}),
  };
}
