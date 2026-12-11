import type { ReactNode } from "react";
import type { CommandSection } from "../../components/command-palette/CommandPalette.js";
import { Link as AriaLink } from "react-aria-components";
import { ActionBar } from "../action-bar/ActionBar.js";
import type { ActionBarHideFrom } from "../action-bar/variants.js";
import type { Config, DestinationId } from "../config.js";
import { BottomNav, BottomNavSpacer } from "../navigation/BottomNav.js";
import { NavigationRail } from "../navigation/NavigationRail.js";
import { Sidebar } from "../navigation/Sidebar.js";
import { ui, visibilityClass, type Breakpoint, type NavSection } from "../navigation/shared.js";
import { SiteFooter } from "../site-footer/SiteFooter.js";
import { SiteHeader, type HeaderActions } from "../site-header/SiteHeader.js";
import { appShellAttributes, appShellSlots as slots } from "./variants.js";

export type { DestinationId } from "../config.js";
/** A page template this system ships. */
export type TemplateId = Config["templates"][number];

export interface AppShellProps {
  /** Page content, rendered inside <main id="main" tabIndex={-1}>. */
  children: ReactNode;
  /** Picks the header's per-template variant (minimal, app-bar, immersive). */
  template?: TemplateId;
  /** Marks the current destination (aria-current="page"). */
  currentPath?: string;
  /** Where a destination lives. Default (id) => `/${id}`. */
  hrefFor?: (destination: DestinationId) => string;
  /** The app's destinations in groups, with live counts, in place of the definition's list. */
  sections?: readonly NavSection[];
  /** Shown above the destinations in the sidebar and the menu drawer (a WorkspaceSwitcher). */
  workspaceSwitcher?: ReactNode;
  /** The app's own search sections (records, actions), listed before the pages in the header's search. */
  search?: CommandSection[];
  /** null or undefined: signed out. */
  user?: { name: string; avatarUrl?: string } | null;
  counts?: Partial<Record<"cart" | "notifications" | "messages", number>>;
  onAction?: (action: "sign-in" | "sign-up" | "sign-out" | "open-search" | "open-settings" | "toggle-appearance") => void;
  /** The app-bar variant's page title. */
  title?: string;
  /** The page's actions in the header's top bar: one primary, the rest secondary (in a More options menu below wide width). */
  actions?: HeaderActions;
  /** The sticky bottom action bar's content (actions); the shell wraps it in <ActionBar>. */
  actionBar?: ReactNode;
  /** Hides the action bar from this breakpoint up, where the page's side panel shows the same actions. */
  actionBarHideFrom?: ActionBarHideFrom;
  /** For localeSwitcher items. */
  locales?: { code: string; label: string }[];
  /**
   * loading: the rail, the sidebar and the bottom bar draw one place per destination (and the switcher's
   * place) until the app's sections arrive; the header, main and footer render as usual. Default ready.
   */
  navigationState?: "ready" | "loading";
  /** How many destination places loading navigation draws. Default the definition's destination count. */
  loadingDestinations?: number;
  /** While navigation loads with no workspaceSwitcher yet: one will show, so the sidebar holds its place. */
  loadingSwitcher?: boolean;
}

function At({ at, children }: { at: Breakpoint[]; children: ReactNode }) {
  const c = visibilityClass(at, slots);
  if (c === undefined) return null;
  return c === null ? <>{children}</> : <div className={c}>{children}</div>;
}

/**
 * The page frame for every template: skip link first, the site header, the navigation container
 * the definition picks for each width, main, the action bar, the footer and the bottom bar.
 */
export function AppShell({ children, template, currentPath, hrefFor, sections, workspaceSwitcher, search, user, counts, onAction, title, actions, actionBar, actionBarHideFrom, locales, navigationState = "ready", loadingDestinations, loadingSwitcher }: AppShellProps) {
  const { className: root, ...data } = appShellAttributes({});
  const templates: { readonly [t: string]: "minimal" | "app-bar" | "immersive" | undefined } = ui.header.templates ?? {};
  const variant = (template && templates[template]) || ui.header.variant;
  const focused = variant === "minimal";
  const layout = ui.navigation.layout;
  const nav = { currentPath, hrefFor, sections };
  const pending = { state: navigationState, loadingItems: loadingDestinations };
  const railAt: Breakpoint[] = focused ? [] : [...(layout.medium === "rail" ? (["medium"] as const) : []), ...(layout.expanded === "rail" ? (["expanded"] as const) : [])];
  const sidebarAt: Breakpoint[] = focused || layout.expanded !== "sidebar" ? [] : ["expanded"];
  const bottomNav = !focused && !actionBar && layout.compact === "bottom-nav" && ui.footer.bottomNav !== undefined;

  return (
    <div {...data} className={root}>
      <AriaLink href="#main" className={slots.skipLink}>
        {ui.copy.skipToContent}
      </AriaLink>
      <At at={railAt}>
        <NavigationRail {...nav} {...pending} />
      </At>
      <At at={sidebarAt}>
        <Sidebar {...nav} {...pending} top={workspaceSwitcher} loadingSwitcher={loadingSwitcher} />
      </At>
      <div className={slots.column}>
        <SiteHeader variant={variant} inShell={sidebarAt.length > 0} title={title} actions={actions} user={user} counts={counts} onAction={onAction} locales={locales} workspaceSwitcher={workspaceSwitcher} search={search} {...nav} />
        <main id="main" tabIndex={-1} className={slots.main}>
          {children}
        </main>
        {actionBar && <ActionBar hideFrom={actionBarHideFrom}>{actionBar}</ActionBar>}
        <SiteFooter variant={focused ? "minimal" : undefined} locales={locales} />
        {bottomNav && (
          <At at={["compact"]}>
            <BottomNavSpacer />
          </At>
        )}
      </div>
      {bottomNav && (
        <At at={["compact"]}>
          <BottomNav onAction={onAction} {...nav} {...pending} />
        </At>
      )}
    </div>
  );
}
