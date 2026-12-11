"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DialogTrigger } from "react-aria-components";
import {
  CommandPalette,
  type CommandSection,
} from "../../components/command-palette/CommandPalette.js";
import { IconButton } from "../../components/icon-button/IconButton.js";
import {
  ArrowLeftIcon,
  CloseIcon,
  LinkIcon,
  MenuIcon,
} from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import type { DestinationId } from "../config.js";
import { NavDrawer } from "../navigation/NavDrawer.js";
import {
  Icon,
  Logo,
  emphasisOf,
  itemsOf,
  ui,
  visibilityClass,
  type Breakpoint,
  type BuiltInAction,
  type HeaderConfig,
  type HeaderSlotsConfig,
  type ItemOf,
  type NavSection,
  type NavigationContext,
  type SlotItem,
} from "../navigation/shared.js";
import { navigationCopy } from "../navigation/variants.js";
import type { Locale } from "../navigation/switchers.js";
import {
  AccountItem,
  AnnouncementItem,
  IconAction,
  MegaNav,
  NavLinksItem,
  OverflowMenu,
  PageActionButton,
  PageActionIcon,
  ProgressItem,
  SearchButton,
  SegmentedItem,
  SignedOutActions,
  SlotItemView,
  type HeaderActions,
  type HeaderCounts,
  type HeaderUser,
  type ItemContext,
} from "./items.js";
import {
  siteHeaderAttributes,
  siteHeaderCopy as copy,
  siteHeaderSlots as slots,
  type SiteHeaderMode,
  type SiteHeaderPhase,
  type SiteHeaderScroll,
  type SiteHeaderSurface,
  type SiteHeaderVariant,
} from "./variants.js";

export type { HeaderAction, HeaderActions } from "./items.js";

export interface SiteHeaderSelection {
  count: number;
  /** Bulk actions for the selected items. */
  actions?: ReactNode;
  onClear?: () => void;
}

export interface SiteHeaderProps {
  /** Override the definition's variant (documentation, templates). */
  variant?: SiteHeaderVariant;
  scroll?: SiteHeaderScroll;
  surface?: SiteHeaderSurface;
  /** Override slots (documentation): merged over the definition's. */
  slots?: Partial<HeaderSlotsConfig>;
  compact?: HeaderConfig["compact"];
  /** page: sticks and reacts to scroll; inline: stays in the page flow (documentation). */
  frame?: "page" | "inline";
  currentPath?: string;
  hrefFor?: (destination: DestinationId) => string;
  /** The app's destinations in groups, in place of the definition's list. */
  sections?: readonly NavSection[];
  /**
   * The app's control (a WorkspaceSwitcher): after the logo from medium width up, unless the shell's
   * sidebar shows it there, and above the destinations in the menu drawer.
   */
  workspaceSwitcher?: ReactNode;
  /** The app's own search sections, listed before the pages in the search dialog. */
  search?: CommandSection[];
  user?: HeaderUser | null;
  counts?: HeaderCounts;
  onAction?: (action: BuiltInAction) => void;
  /** The app-bar variant's page title. */
  title?: string;
  /**
   * The page's actions in the top bar, before the utilities: the primary as a button, the secondary as
   * buttons from wide width and in the More options menu below it; on phones they take one slot.
   */
  actions?: HeaderActions;
  /** The app-bar variant's back action; default history.back(). */
  onBack?: () => void;
  /** The progress item's current step (1-based). */
  step?: number;
  /** The contextual variant's selection. */
  selection?: SiteHeaderSelection;
  /** The minimal variant's exit action; default a close link home. */
  exit?: ReactNode;
  locales?: Locale[];
  homeHref?: string;
  /** Show a scroll phase statically (documentation). */
  phase?: SiteHeaderPhase;
  /** header: show the primary links from medium width up whatever navigation.layout says (documentation). */
  navigation?: "layout" | "header";
  /** Inside AppShell: the sidebar carries the brand block where it shows. */
  inShell?: boolean;
  className?: string;
}

const BREAKPOINTS: Breakpoint[] = ["compact", "medium", "expanded"];

function Visible({
  at,
  children,
}: {
  at: readonly Breakpoint[];
  children: ReactNode;
}) {
  const c = visibilityClass(at, slots);
  if (c === undefined) return null;
  if (c === null) return <>{children}</>;
  return <span className={c}>{children}</span>;
}

/** rest at the top, scrolled once the page moves, hidden while scrolling down (hide-on-scroll-down). */
function useScrollPhase(
  ref: { current: HTMLElement | null },
  scroll: SiteHeaderScroll,
  immersive: boolean,
  enabled: boolean,
): SiteHeaderPhase {
  const [phase, setPhase] = useState<SiteHeaderPhase>("rest");
  useEffect(() => {
    if (!enabled || (scroll === "static" && !immersive)) return;
    let last = window.scrollY;
    let hidden = false;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const height = ref.current?.offsetHeight ?? 0;
      if (scroll === "hide-on-scroll-down") {
        if (y <= height || y < last - 4) hidden = false;
        else if (y > last + 4 && !ref.current?.contains(document.activeElement))
          hidden = true;
      }
      last = y;
      setPhase(
        hidden ? "hidden" : y > (immersive ? height : 0) ? "scrolled" : "rest",
      );
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // Focus inside the header always brings it back.
    const onFocus = () => {
      hidden = false;
      setPhase(window.scrollY > 0 ? "scrolled" : "rest");
    };
    const el = ref.current;
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    el?.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("scroll", onScroll);
      el?.removeEventListener("focusin", onFocus);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref, scroll, immersive, enabled]);
  return phase;
}

/** Writes the header's height to --ds-header-height on :root, for scroll-margin and sticky offsets. */
function useHeaderHeight(
  ref: { current: HTMLElement | null },
  enabled: boolean,
) {
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() =>
      root.style.setProperty("--ds-header-height", `${el.offsetHeight}px`),
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--ds-header-height");
    };
  }, [ref, enabled]);
}

function searchSections(
  nav: NavigationContext,
  app: readonly CommandSection[] = [],
): CommandSection[] {
  return [
    ...app,
    {
      id: "pages",
      title: copy.pages,
      items: itemsOf(nav).map((d) => ({
        id: `page-${d.id}`,
        label: d.label,
        icon: <Icon id={d.icon} />,
        href: d.href,
      })),
    },
    {
      id: "links",
      title: copy.links,
      items: Object.entries(ui.links).map(([id, l]) => ({
        id: `link-${id}`,
        label: l.label,
        icon: <LinkIcon />,
        href: l.url,
      })),
    },
  ];
}

/**
 * The site header, built from the definition: variant, scroll behaviour, surface and slots. The app
 * passes runtime values (current path, user, counts). Compact width collapses navigation into the
 * definition's compact menu; medium width keeps two utility items and moves the rest into More.
 */
export function SiteHeader(props: SiteHeaderProps) {
  const header = ui.header;
  const variant: SiteHeaderVariant = props.variant ?? header.variant;
  const scroll: SiteHeaderScroll = props.scroll ?? header.scroll;
  const surface: SiteHeaderSurface = props.surface ?? header.surface;
  const compact = props.compact ?? header.compact;
  const s: HeaderSlotsConfig = { ...header.slots, ...props.slots };
  const frame = props.frame ?? "page";
  const layout = ui.navigation.layout;

  const ref = useRef<HTMLElement | null>(null);
  const immersive = variant === "immersive";
  const livePhase = useScrollPhase(ref, scroll, immersive, frame === "page" && !props.phase);
  const phase = props.phase ?? livePhase;
  useHeaderHeight(ref, frame === "page" && (scroll !== "static" || immersive));
  const [searchOpen, setSearchOpen] = useState(false);

  const mode: SiteHeaderMode = frame === "inline" ? "inline" : "page";
  const { className: root, ...data } = siteHeaderAttributes({
    variant,
    scroll,
    surface,
    phase,
    mode,
  });
  // data-surface comes from siteHeaderAttributes for every surface: it selects the header's background
  // (base, raised, frosted), and brand and inverse also switch the colour roles of everything inside.

  const ctx: ItemContext = {
    hrefFor: props.hrefFor,
    sections: props.sections,
    currentPath: props.currentPath,
    user: props.user,
    counts: props.counts,
    onAction: props.onAction,
    locales: props.locales,
    openSearch: () => setSearchOpen(true),
  };
  const navLabel = navigationCopy.label;

  // Where each part shows. Navigation follows navigation.layout; the compact menu follows header.compact.
  const navAt: Breakpoint[] =
    props.navigation === "header"
      ? ["medium", "expanded"]
      : [
    ...(layout.medium === "top" ? (["medium"] as const) : []),
    ...(layout.expanded === "top" ? (["expanded"] as const) : []),
  ];
  const menuAt: Breakpoint[] = [
    ...(compact.menu !== "bottom-nav" ? (["compact"] as const) : []),
    ...(layout.medium === "drawer" ? (["medium"] as const) : []),
  ];
  const brandAt: Breakpoint[] =
    props.inShell && layout.expanded === "sidebar"
      ? ["compact", "medium"]
      : BREAKPOINTS;
  const keep = new Set<string>(compact.keep);

  const searchItem = [...s.primary, ...s.utility].find(
    (i): i is ItemOf<"search"> => i.kind === "search",
  );
  const navItems = s.primary.filter(
    (i) => i.kind === "navLinks" || i.kind === "megaMenu",
  );
  const hasMega =
    variant === "mega" || navItems.some((i) => i.kind === "megaMenu");
  const account = s.account.find(
    (i): i is ItemOf<"accountMenu"> => i.kind === "accountMenu",
  );

  // The sidebar carries the switcher where it shows, and the menu drawer on phones that have one; a phone
  // with a bottom bar and no drawer shows it in the header.
  const switcherAt: Breakpoint[] = [
    ...(menuAt.includes("compact") ? [] : (["compact"] as const)),
    "medium",
    ...(props.inShell && layout.expanded === "sidebar" ? [] : (["expanded"] as const)),
  ];
  // A phone header that carries the switcher draws the logo as its mark alone: the switcher names the place.
  const markOnly = !!props.workspaceSwitcher && switcherAt.includes("compact") && brandAt.includes("compact") && s.brand.variant !== "mark";
  const logo = markOnly ? (
    <>
      <Visible at={["compact"]}>
        <Logo form="mark" href={props.homeHref} classes={slots} />
      </Visible>
      <Visible at={brandAt.filter((b) => b !== "compact")}>
        <Logo form={s.brand.variant} href={props.homeHref} classes={slots} />
      </Visible>
    </>
  ) : (
    <Visible at={brandAt}>
      <Logo form={s.brand.variant} href={props.homeHref} classes={slots} />
    </Visible>
  );
  const switcher = props.workspaceSwitcher ? <Visible at={switcherAt}>{props.workspaceSwitcher}</Visible> : null;

  const navigation = navItems.length ? (
    <Visible at={navAt}>
      {hasMega ? (
        <MegaNav items={navItems} ctx={ctx} label={navLabel} />
      ) : (
        navItems.map(
          (item, i) =>
            item.kind === "navLinks" && (
              <NavLinksItem key={i} item={item} ctx={ctx} label={navLabel} />
            ),
        )
      )}
    </Visible>
  ) : null;

  const searchIn = (
    item: ItemOf<"search">,
    keepCompact: boolean,
    field: boolean,
  ) => {
    const at: Breakpoint[] = keepCompact ? BREAKPOINTS : ["medium", "expanded"];
    if (field && item.mode !== "expand")
      return (
        <>
          {keepCompact && (
            <Visible at={["compact"]}>
              <SlotItemView
                item={{ ...item, mode: "dialog" }}
                ctx={ctx}
                label={navLabel}
              />
            </Visible>
          )}
          <Visible at={["medium", "expanded"]}>
            {item.mode === "dialog" ? (
              <SearchButton placeholder={item.placeholder} ctx={ctx} />
            ) : (
              <SlotItemView item={item} ctx={ctx} label={navLabel} />
            )}
          </Visible>
        </>
      );
    return (
      <Visible at={at}>
        <SlotItemView item={item} ctx={ctx} label={navLabel} />
      </Visible>
    );
  };

  const primarySearch = s.primary.find(
    (i): i is ItemOf<"search"> => i.kind === "search",
  );
  const utilityNodes = s.utility.map((item, i) => {
    if (item.kind === "search")
      return (
        <span key={i}>
          {searchIn(item, keep.has("search"), variant === "search-first")}
        </span>
      );
    const at: Breakpoint[] = [
      ...(item.kind === "badgeAction" && keep.has("badgeAction")
        ? (["compact"] as const)
        : []),
      ...(i < 2 ? (["medium"] as const) : []),
      "expanded",
    ];
    return (
      <Visible key={i} at={at}>
        <SlotItemView item={item} ctx={ctx} label={navLabel} />
      </Visible>
    );
  });
  // Page actions. On phones they take one slot: the primary as an icon, or with secondary actions one More
  // options menu holding all of them. At medium width the primary is an icon beside the More options menu,
  // and a labelled button from expanded up. The centred-logo bar gives the end group half the free room, so
  // there the primary stays an icon below wide width and secondary actions never leave the menu.
  const secondaryActions = props.actions?.secondary ?? [];
  const primaryAction = props.actions?.primary;
  const centred = variant === "centered-logo";
  const phoneActions = [...(primaryAction ? [primaryAction] : []), ...secondaryActions];
  const primaryButton = primaryAction && <PageActionButton action={primaryAction} emphasis="filled" />;
  const primaryIcon = primaryAction && <PageActionIcon action={primaryAction} />;
  const actionNodes = (
    <>
      {secondaryActions.length > 0 && !centred && (
        <span className={slots.showWide}>
          {secondaryActions.map((a) => (
            <PageActionButton key={a.id} action={a} emphasis={emphasisOf("outlined", "tonal", "text")} />
          ))}
        </span>
      )}
      {primaryAction && secondaryActions.length === 0 && <Visible at={["compact"]}>{primaryIcon}</Visible>}
      {primaryAction && <Visible at={["medium"]}>{primaryIcon}</Visible>}
      {primaryAction &&
        (centred ? (
          <Visible at={["expanded"]}>
            <span className={slots.hideWide}>{primaryIcon}</span>
            <span className={slots.showWide}>{primaryButton}</span>
          </Visible>
        ) : (
          <Visible at={["expanded"]}>{primaryButton}</Visible>
        ))}
    </>
  );
  // One More options menu per width: on phones every page action; at medium the utilities past the second
  // and the secondary actions; at expanded width short of wide (always, centred), the secondary actions.
  const utilityOverflow = s.utility.length > 2 ? s.utility.slice(2) : [];
  const overflow = (
    <>
      {secondaryActions.length > 0 && (
        <Visible at={["compact"]}>
          <OverflowMenu items={[]} actions={phoneActions} ctx={ctx} />
        </Visible>
      )}
      {(utilityOverflow.length > 0 || secondaryActions.length > 0) && (
        <Visible at={["medium"]}>
          <OverflowMenu items={utilityOverflow} actions={secondaryActions} ctx={ctx} />
        </Visible>
      )}
      {secondaryActions.length > 0 && (
        <Visible at={["expanded"]}>
          {centred ? (
            <OverflowMenu items={[]} actions={secondaryActions} ctx={ctx} />
          ) : (
            <span className={slots.hideWide}>
              <OverflowMenu items={[]} actions={secondaryActions} ctx={ctx} />
            </span>
          )}
        </Visible>
      )}
    </>
  );
  const accountNodes = s.account.map((item, i) => (
    <Visible
      key={i}
      at={keep.has("account") ? BREAKPOINTS : ["medium", "expanded"]}
    >
      <SlotItemView item={item} ctx={ctx} label={navLabel} />
    </Visible>
  ));

  const menuButton = menuAt.length ? (
    <Visible at={menuAt}>
      <DialogTrigger>
        <IconButton label={ui.copy.menu}>
          <MenuIcon />
        </IconButton>
        <NavDrawer
          kind={compact.menu === "sheet" ? "sheet" : "drawer"}
          currentPath={props.currentPath}
          hrefFor={props.hrefFor}
          sections={props.sections}
          top={props.workspaceSwitcher}
          actions={
            account && !props.user ? (
              <SignedOutActions item={account} ctx={ctx} />
            ) : undefined
          }
        >
          <DrawerExtras slotsConfig={s} ctx={ctx} />
        </NavDrawer>
      </DialogTrigger>
    </Visible>
  ) : null;

  let start: ReactNode;
  let middle: ReactNode = null;
  let end: ReactNode;

  if (variant === "contextual") {
    const sel = props.selection ?? { count: 0 };
    start = (
      <div className={slots.start}>
        <IconButton label={copy.clearSelection} onPress={sel.onClear}>
          <CloseIcon />
        </IconButton>
      </div>
    );
    middle = (
      <p className={slots.count} aria-live="polite">
        {copy.selected.replace("{count}", String(sel.count))}
      </p>
    );
    end = <div className={slots.end}>{sel.actions}</div>;
  } else if (variant === "minimal") {
    start = <div className={slots.start}>{logo}</div>;
    end = (
      <div className={slots.end}>
        {props.exit ?? (
          <IconAction
            label={ui.copy.close}
            icon={<CloseIcon />}
            href={props.homeHref ?? "/"}
          />
        )}
      </div>
    );
  } else if (variant === "app-bar") {
    start = (
      <div className={slots.start}>
        {menuButton}
        {(props.title || props.onBack) && (
          <IconButton
            label={copy.back}
            onPress={props.onBack ?? (() => history.back())}
          >
            <ArrowLeftIcon />
          </IconButton>
        )}
        {!props.title && logo}
        {switcher}
      </div>
    );
    middle = props.title ? (
      <p className={slots.title}>{props.title}</p>
    ) : (
      <div className={slots.primary}>
        {primarySearch && searchIn(primarySearch, keep.has("search"), true)}
      </div>
    );
    end = (
      <div className={slots.end}>
        {props.title &&
          primarySearch &&
          searchIn(primarySearch, keep.has("search"), false)}
        {actionNodes}
        {utilityNodes}
        {overflow}
        {accountNodes}
      </div>
    );
  } else if (variant === "centered-logo") {
    start = (
      <div className={slots.start}>
        {menuButton}
        {navigation}
        {switcher}
      </div>
    );
    middle = <div className={slots.center}>{logo}</div>;
    end = (
      <div className={slots.end}>
        {primarySearch && searchIn(primarySearch, keep.has("search"), false)}
        {actionNodes}
        {utilityNodes}
        {overflow}
        {accountNodes}
      </div>
    );
  } else {
    const searchFirst = variant === "search-first";
    start = (
      <div className={slots.start}>
        {menuButton}
        {logo}
        {switcher}
      </div>
    );
    middle = (
      <div className={slots.primary}>
        {!searchFirst && navigation}
        {primarySearch &&
          searchFirst &&
          searchIn(primarySearch, keep.has("search"), true)}
      </div>
    );
    end = (
      <div className={slots.end}>
        {primarySearch &&
          !searchFirst &&
          searchIn(primarySearch, keep.has("search"), false)}
        {actionNodes}
        {utilityNodes}
        {overflow}
        {accountNodes}
      </div>
    );
  }

  const showMeta =
    (variant === "stacked" || variant === "mega") && s.meta?.length;
  const below =
    variant === "contextual" ? [] : (s.below ?? []);

  return (
    <header
      ref={ref}
      {...data}
      className={cx(root, props.className)}
    >
      <div className={slots.scrim} aria-hidden="true" />
      {showMeta ? (
        <Visible at={["medium", "expanded"]}>
          <div className={slots.meta}>
            <div className={slots.metaInner}>
              {s
                .meta!.filter((i) => i.kind === "text" || i.kind === "navLinks")
                .map((item, i) => (
                  <SlotItemView
                    key={i}
                    item={item}
                    ctx={ctx}
                    label={copy.header}
                  />
                ))}
              <div className={slots.metaEnd}>
                {s
                  .meta!.filter(
                    (i) =>
                      i.kind === "localeSwitcher" ||
                      i.kind === "appearanceSwitcher",
                  )
                  .map((item, i) => (
                    <SlotItemView
                      key={i}
                      item={item}
                      ctx={ctx}
                      label={copy.header}
                      size="sm"
                    />
                  ))}
              </div>
            </div>
          </div>
        </Visible>
      ) : null}
      <div className={slots.bar}>
        <div className={slots.barInner}>
          {start}
          {middle}
          {end}
        </div>
      </div>
      {variant === "search-first" && navigation && (
        <Visible at={navAt}>
          <div className={slots.below}>
            <div className={slots.belowInner}>{navigation}</div>
          </div>
        </Visible>
      )}
      {below.map((item, i) => (
        <div key={i} className={slots.below}>
          <div className={slots.belowInner}>
            <BelowItem item={item} step={props.step} />
          </div>
        </div>
      ))}
      {searchItem && (
        <CommandPalette
          isOpen={searchOpen}
          onOpenChange={setSearchOpen}
          globalShortcut={frame === "page"}
          placeholder={searchItem.placeholder}
          label={ui.copy.search}
          sections={searchSections({ hrefFor: props.hrefFor, sections: props.sections }, props.search)}
        />
      )}
    </header>
  );
}

function BelowItem({ item, step }: { item: SlotItem; step?: number }) {
  if (item.kind === "segmented") return <SegmentedItem item={item} />;
  if (item.kind === "progress") return <ProgressItem item={item} step={step} />;
  if (item.kind === "announcement") return <AnnouncementItem item={item} />;
  return null;
}

/** What the compact drawer adds under the destinations: mega groups, meta links and switchers. */
function DrawerExtras({
  slotsConfig,
  ctx,
}: {
  slotsConfig: HeaderSlotsConfig;
  ctx: ItemContext;
}) {
  const groups = slotsConfig.primary.flatMap((i) =>
    i.kind === "megaMenu" ? i.groups : [],
  );
  const meta = slotsConfig.meta ?? [];
  if (!groups.length && !meta.length) return null;
  return (
    <div className={slots.drawerExtras}>
      {groups.map((g) => (
        <section
          key={g.title}
          className={slots.drawerGroup}
          aria-label={g.title}
        >
          <p className={slots.drawerGroupTitle}>{g.title}</p>
          <ul className={slots.drawerList}>
            {g.links.map((id) => (
              <li key={id}>
                <a href={ui.links[id]?.url}>{ui.links[id]?.label ?? id}</a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {meta.length > 0 && (
        <div className={slots.drawerList}>
          {meta.map((item, i) => (
            <SlotItemView key={i} item={item} ctx={ctx} label={copy.header} />
          ))}
        </div>
      )}
    </div>
  );
}
