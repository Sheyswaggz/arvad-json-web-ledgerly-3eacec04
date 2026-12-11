import type { ComponentType } from "react";
import { buttonOptions, type ButtonEmphasis } from "../../components/button/variants.js";
import { iconsById } from "../../icons/by-id.js";
import { GridIcon, type IconProps } from "../../icons/index.js";
import { MARK_VIEW_BOX, markFor } from "../../lib/mark.js";
import { config, type DestinationId } from "../config.js";

// The composition config as one structural type: every system's generated
// config.ts is a narrower literal of it, so composition source type-checks the
// same way in every package.

export type BuiltInAction =
  | "sign-in"
  | "sign-up"
  | "sign-out"
  | "open-search"
  | "open-settings"
  | "toggle-appearance";
export type Breakpoint = "compact" | "medium" | "expanded";
export type LogoForm = "mark" | "wordmark" | "lockup";

export type TargetConfig =
  | { readonly kind: "link"; readonly link: string }
  | { readonly kind: "destination"; readonly destination: string }
  | { readonly kind: "action"; readonly action: BuiltInAction };

export interface DestinationConfig {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  readonly template: string;
}

export interface MenuItemConfig {
  readonly label: string;
  readonly icon: string;
  readonly target: TargetConfig;
}

export type SlotItem =
  | { readonly kind: "logo"; readonly variant: LogoForm }
  | { readonly kind: "navLinks"; readonly destinations: readonly string[] }
  | {
      readonly kind: "megaMenu";
      readonly groups: readonly {
        readonly title: string;
        readonly links: readonly string[];
      }[];
    }
  | {
      readonly kind: "search";
      readonly placeholder: string;
      readonly mode: "inline" | "expand" | "dialog";
    }
  | {
      readonly kind: "action";
      readonly icon: string;
      readonly label: string;
      readonly target: TargetConfig;
    }
  | {
      readonly kind: "cta";
      readonly label: string;
      readonly target: TargetConfig;
      readonly emphasis: "filled" | "tonal" | "outlined";
    }
  | {
      readonly kind: "accountMenu";
      readonly signedOut: "sign-in-and-up" | "sign-in";
      readonly items: readonly MenuItemConfig[];
    }
  | {
      readonly kind: "badgeAction";
      readonly icon: string;
      readonly label: string;
      readonly count: "cart" | "notifications" | "messages";
      readonly target: TargetConfig;
    }
  | {
      readonly kind: "segmented";
      readonly options: readonly {
        readonly label: string;
        readonly value: string;
      }[];
    }
  | { readonly kind: "progress"; readonly steps: number }
  | {
      readonly kind: "announcement";
      readonly text: string;
      readonly link?: string;
      readonly dismissible: boolean;
    }
  | {
      readonly kind: "linkGroup";
      readonly title: string;
      readonly links: readonly string[];
    }
  | {
      readonly kind: "social";
      readonly networks: readonly {
        readonly network: "x" | "linkedin" | "instagram" | "youtube" | "facebook" | "tiktok" | "github";
        readonly link: string;
      }[];
    }
  | {
      readonly kind: "storeBadges";
      readonly stores: readonly ("app-store" | "google-play")[];
    }
  | {
      readonly kind: "newsletter";
      readonly heading: string;
      readonly consent: string;
    }
  | { readonly kind: "localeSwitcher" }
  | { readonly kind: "appearanceSwitcher" }
  | {
      readonly kind: "legal";
      readonly holder: string;
      readonly links: readonly string[];
    }
  | { readonly kind: "text"; readonly text: string };

export type ItemOf<K extends SlotItem["kind"]> = Extract<SlotItem, { kind: K }>;

export type HeaderVariantName =
  | "standard"
  | "centered-logo"
  | "stacked"
  | "mega"
  | "search-first"
  | "minimal"
  | "app-bar"
  | "immersive"
  | "contextual";

export interface HeaderSlotsConfig {
  readonly meta?: readonly SlotItem[];
  readonly brand: ItemOf<"logo">;
  readonly primary: readonly SlotItem[];
  readonly utility: readonly SlotItem[];
  readonly account: readonly SlotItem[];
  readonly below?: readonly SlotItem[];
}

export interface HeaderConfig {
  readonly variant: HeaderVariantName;
  readonly scroll:
    | "static"
    | "sticky"
    | "hide-on-scroll-down"
    | "elevate-on-scroll"
    | "condense";
  readonly surface: "base" | "raised" | "brand" | "inverse" | "frosted";
  readonly slots: HeaderSlotsConfig;
  readonly compact: {
    readonly menu: "drawer" | "sheet" | "bottom-nav";
    readonly keep: readonly ("search" | "account" | "badgeAction")[];
  };
  readonly templates?: {
    readonly [template: string]:
      "minimal" | "app-bar" | "immersive" | undefined;
  };
}

export interface FooterConfig {
  readonly site: {
    readonly variant: "columns" | "mega" | "centered" | "minimal";
    readonly surface: "base" | "sunken" | "inverse" | "brand";
    readonly brandBlock: { readonly logo: LogoForm; readonly tagline?: string };
    readonly columns: readonly ItemOf<"linkGroup">[];
    readonly extras: readonly SlotItem[];
    readonly legal: ItemOf<"legal">;
    readonly compact: "accordion" | "stacked";
  };
  readonly bottomNav?: {
    readonly style: "bar" | "floating";
    readonly labels: "always" | "selected";
    readonly centerAction?: {
      readonly icon: string;
      readonly label: string;
      readonly target: TargetConfig;
    };
  };
  readonly actionBar: {
    readonly style: "solid" | "floating" | "inline";
    readonly summary: "none" | "price" | "count";
  };
}

export interface UiConfig {
  readonly name: string;
  readonly navigation: {
    readonly destinations: readonly DestinationConfig[];
    readonly layout: {
      readonly compact: "drawer" | "bottom-nav";
      readonly medium: "drawer" | "rail" | "top";
      readonly expanded: "top" | "sidebar" | "rail";
    };
  };
  readonly header: HeaderConfig;
  readonly footer: FooterConfig;
  readonly links: {
    readonly [id: string]: { readonly label: string; readonly url: string };
  };
  readonly templates: readonly string[];
  readonly copy: {
    readonly signIn: string;
    readonly signUp: string;
    readonly signOut: string;
    readonly cart: string;
    readonly menu: string;
    readonly more: string;
    readonly skipToContent: string;
    readonly search: string;
    readonly close: string;
    readonly backToTop: string;
    readonly appearance: {
      readonly light: string;
      readonly dark: string;
      readonly system: string;
    };
    readonly copyright: string;
  };
  readonly voice: { readonly capitalization: "sentence" | "title" };
}

export const ui: UiConfig = config;

/** A destination inside a parent item: a module's page (Contacts, Deals). */
export interface NavChild {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  /** A live count shown beside the label; its label is what a screen reader says ("4 open tasks"). */
  readonly count?: { readonly value: number; readonly label: string };
}

/** A destination the app supplies at runtime, with its own label, address and icon. */
export interface NavItem {
  readonly id: string;
  readonly label: string;
  /** Where it goes. With children: where a container without room for them (the bottom bar) sends it. */
  readonly href: string;
  readonly icon: string;
  /** A live count shown beside the label; its label is what a screen reader says ("4 open tasks"). */
  readonly count?: { readonly value: number; readonly label: string };
  /**
   * Up to MAX_NAV_CHILDREN destinations inside it (a module's pages). The sidebar, rail and drawer then draw the
   * item as a disclosure that opens them in place: open while one of them is the current page, and as the
   * person chooses. The bottom bar keeps it one entry, current while any of them is.
   */
  readonly children?: readonly NavChild[];
}

/** The most children a parent item shows; a module with more needs its own page or a second section. */
export const MAX_NAV_CHILDREN = 6;

/** Every address an item owns: its own and its children's. */
export const hrefsOfItem = (item: NavItem): readonly string[] => [item.href, ...(item.children ?? []).slice(0, MAX_NAV_CHILDREN).map((c) => c.href)];

/** Every address of the sections' items and children, for finding the one current destination. */
export const hrefsOf = (sections: readonly NavSection[]): readonly string[] => sections.flatMap((s) => s.items.flatMap(hrefsOfItem));

/** A group of destinations; a group without a label continues the one before it. */
export interface NavSection {
  readonly id: string;
  readonly label?: string;
  readonly items: readonly NavItem[];
}

/** What every navigation container needs from the app. */
export interface NavigationContext {
  /** The page being viewed; the matching destination gets aria-current="page". */
  currentPath?: string;
  /** Where a destination lives. Default `/${id}`. */
  hrefFor?: (destination: DestinationId) => string;
  /** The app's destinations in groups, in place of the definition's list (an app with modules supplies these). */
  sections?: readonly NavSection[];
}

/** The sections a container shows: the app's, or the definition's destinations as one unlabelled group. */
export function sectionsOf({ sections, hrefFor }: NavigationContext): readonly NavSection[] {
  if (sections) return sections;
  return [
    {
      id: "destinations",
      items: ui.navigation.destinations.map((d) => ({ id: d.id, label: d.label, icon: d.icon, href: hrefOf(d.id, hrefFor) })),
    },
  ];
}

/** Every destination of the sections, in order. */
export const itemsOf = (context: NavigationContext): readonly NavItem[] => sectionsOf(context).flatMap((s) => s.items);

export const defaultHrefFor = (id: string) => `/${id}`;

export function hrefOf(
  id: string,
  hrefFor?: (destination: DestinationId) => string,
): string {
  return (hrefFor ?? defaultHrefFor)(id as DestinationId);
}

export function isCurrentPath(href: string, currentPath?: string): boolean {
  if (!currentPath) return false;
  if (currentPath === href) return true;
  return href !== "/" && currentPath.startsWith(`${href}/`);
}

/** The one destination a page belongs to: the longest href that contains the path (/items/extras, not /items). */
export function currentHrefOf(hrefs: readonly string[], currentPath?: string): string | undefined {
  return hrefs
    .filter((href) => isCurrentPath(href, currentPath))
    .sort((a, b) => b.length - a.length)[0];
}

export function destinationOf(id: string): DestinationConfig | undefined {
  return ui.navigation.destinations.find((d) => d.id === id);
}

/** A target's href (links and destinations) or its built-in action. */
export function resolveTarget(
  target: TargetConfig,
  hrefFor?: (destination: DestinationId) => string,
): { href?: string; action?: BuiltInAction } {
  if (target.kind === "link") return { href: ui.links[target.link]?.url };
  if (target.kind === "destination")
    return { href: hrefOf(target.destination, hrefFor) };
  return { action: target.action };
}

const ICON_TABLE: Readonly<Record<string, ComponentType<IconProps> | undefined>> = iconsById;

/** The icon component for an icon id from the definition ("log-out" → LogOutIcon). */
export function iconFor(id: string): ComponentType<IconProps> {
  return ICON_TABLE[id] ?? GridIcon;
}

export function Icon({ id }: { id: string }) {
  const Glyph = iconFor(id);
  return <Glyph />;
}

/** The slot class that shows content only at the given breakpoints (null: always; undefined: never). */
export interface VisibilityClasses {
  showCompact: string;
  showMedium: string;
  showExpanded: string;
  showMediumUp: string;
  showUpToMedium: string;
  showCompactExpanded: string;
}

export function visibilityClass(
  at: readonly Breakpoint[],
  classes: VisibilityClasses,
): string | null | undefined {
  const c = at.includes("compact");
  const m = at.includes("medium");
  const e = at.includes("expanded");
  if (c && m && e) return null;
  if (!c && !m && !e) return undefined;
  if (c && m) return classes.showUpToMedium;
  if (m && e) return classes.showMediumUp;
  if (c && e) return classes.showCompactExpanded;
  return c
    ? classes.showCompact
    : m
      ? classes.showMedium
      : classes.showExpanded;
}

// ------------------------------------------------------------------ logo

export interface LogoClasses {
  logo: string;
  logoMark: string;
  logoShape: string;
  logoDetail: string;
  logoName: string;
}

export function LogoMark({
  classes,
}: {
  classes: Pick<LogoClasses, "logoMark" | "logoShape" | "logoDetail">;
}) {
  const mark = markFor(ui.name);
  return (
    <svg
      className={classes.logoMark}
      viewBox={MARK_VIEW_BOX}
      aria-hidden="true"
      focusable="false"
    >
      <path className={classes.logoShape} d={mark.shape} />
      <path className={classes.logoDetail} d={mark.detail} />
    </svg>
  );
}

/**
 * The system's logo: a geometric mark in the primary fill and the system name in the display face.
 * A plain link home, so it renders on the server; its accessible name is the system name.
 */
export function Logo({
  form,
  classes,
  href = "/",
  homeLabel,
}: {
  form: LogoForm;
  classes: LogoClasses;
  href?: string;
  homeLabel?: string;
}) {
  return (
    <a
      href={href}
      className={classes.logo}
      // The header cuts a long name short on a phone; the tooltip shows it whole.
      title={form === "mark" ? undefined : ui.name}
      aria-label={
        homeLabel
          ? `${ui.name}, ${homeLabel}`
          : form === "mark"
            ? ui.name
            : undefined
      }
    >
      {form !== "wordmark" && <LogoMark classes={classes} />}
      {form !== "mark" && <span className={classes.logoName}>{ui.name}</span>}
    </a>
  );
}

/** The first of the preferred button emphases this system offers (systems narrow the emphasis set). */
export function emphasisOf(...preferred: string[]): ButtonEmphasis {
  const offered = buttonOptions.emphasis as readonly string[];
  return (preferred.find((e) => offered.includes(e)) ?? buttonOptions.emphasis[0]) as ButtonEmphasis;
}
