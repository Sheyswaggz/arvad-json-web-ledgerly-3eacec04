"use client";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Button as AriaButton,
  DialogTrigger,
  Link as AriaLink,
  ToggleButtonGroup,
  VisuallyHidden,
  type Key,
} from "react-aria-components";
import { Avatar, initialsOf } from "../../components/avatar/Avatar.js";
import { Badge } from "../../components/badge/Badge.js";
import { Banner } from "../../components/banner/Banner.js";
import {
  bannerOptions,
  type BannerTone,
} from "../../components/banner/variants.js";
import { Button } from "../../components/button/Button.js";
import {
  buttonAttributes,
  buttonSlots,
} from "../../components/button/variants.js";
import { IconButton } from "../../components/icon-button/IconButton.js";
import {
  iconButtonAttributes,
  iconButtonSlots,
} from "../../components/icon-button/variants.js";
import { Link } from "../../components/link/Link.js";
import {
  Menu,
  MenuItem,
  MenuSection,
  MenuTrigger,
} from "../../components/menu/Menu.js";
import { NavLink } from "../../components/nav-link/NavLink.js";
import { NavCount } from "../navigation/count.js";
import {
  NavigationMenu,
  type NavigationEntry,
} from "../../components/navigation-menu/NavigationMenu.js";
import { Popover } from "../../components/popover/Popover.js";
import { ProgressBar } from "../../components/progress-bar/ProgressBar.js";
import { SearchField } from "../../components/search-field/SearchField.js";
import { ToggleButton } from "../../components/toggle-button/ToggleButton.js";
import { Tooltip, TooltipTrigger } from "../../components/tooltip/Tooltip.js";
import { LogInIcon, MoreVerticalIcon, SearchIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import type { DestinationId } from "../config.js";
import {
  Icon,
  destinationOf,
  emphasisOf,
  hrefOf,
  isCurrentPath,
  itemsOf,
  resolveTarget,
  ui,
  type BuiltInAction,
  type ItemOf,
  type NavItem,
  type NavSection,
  type SlotItem,
  type TargetConfig,
} from "../navigation/shared.js";
import {
  AppearanceSwitcher,
  LocaleSwitcher,
  type Locale,
} from "../navigation/switchers.js";
import { navigationCopy } from "../navigation/variants.js";
import { breakpointOf, setAppearance, system } from "../../lib/system.js";
import {
  siteHeaderCopy as copy,
  siteHeaderSlots as slots,
} from "./variants.js";

export interface HeaderUser {
  name: string;
  avatarUrl?: string;
}

export type HeaderCounts = Partial<
  Record<"cart" | "notifications" | "messages", number>
>;

/** A page action the app places in the header's top bar. */
export interface HeaderAction {
  id: string;
  /** The visible label, and the accessible name where only the icon shows. */
  label: string;
  /** Beside the label, and alone where the action collapses to an icon (decorative). */
  icon: ReactNode;
  /** Navigate here when chosen. */
  href?: string;
  onAction?: () => void;
  isDisabled?: boolean;
}

/** The page's actions in the header: at most one primary, any number of secondary. */
export interface HeaderActions {
  /** A filled button from expanded width up (from wide in the centred-logo bar); an icon button below, or on phones the first entry of More options when there are secondary actions. */
  primary?: HeaderAction;
  /** Buttons from wide width (1440 px); below it, entries at the top of the header's More options menu. */
  secondary?: readonly HeaderAction[];
}

/** Runtime values every header item reads. */
export interface ItemContext {
  hrefFor?: (destination: DestinationId) => string;
  /** The app's destinations; a navLinks item then shows them in place of its definition list. */
  sections?: readonly NavSection[];
  currentPath?: string;
  user?: HeaderUser | null;
  counts?: HeaderCounts;
  onAction?: (action: BuiltInAction) => void;
  locales?: Locale[];
  openSearch: () => void;
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));

// ------------------------------------------------------------ pressables

/** A link drawn as a button of the system's button recipe. */
export function ButtonLink({
  href,
  emphasis,
  size,
  icon,
  children,
}: {
  href: string;
  emphasis?: string;
  size?: "sm" | "md" | "lg";
  /** Before the label (decorative). */
  icon?: ReactNode;
  children: ReactNode;
}) {
  const { className, ...data } = buttonAttributes({
    emphasis: emphasisOf(emphasis ?? "filled"),
    size,
  });
  return (
    <AriaLink href={href} {...data} className={className}>
      {icon && (
        <span className={buttonSlots.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      <span className={buttonSlots.label}>{children}</span>
    </AriaLink>
  );
}

/** A page action as a button with its icon and label; a link drawn as a button when it navigates. */
export function PageActionButton({
  action,
  emphasis,
}: {
  action: HeaderAction;
  emphasis: string;
}) {
  if (action.href && !action.isDisabled)
    return (
      <ButtonLink href={action.href} emphasis={emphasis} icon={action.icon}>
        {action.label}
      </ButtonLink>
    );
  return (
    <Button
      emphasis={emphasisOf(emphasis)}
      leadingIcon={action.icon}
      onPress={action.onAction}
      isDisabled={action.isDisabled}
    >
      {action.label}
    </Button>
  );
}

/** A page action reduced to its icon, named by its label and described by a tooltip (phones). */
export function PageActionIcon({ action }: { action: HeaderAction }) {
  if (action.isDisabled)
    return (
      <IconButton label={action.label} isDisabled>
        {action.icon}
      </IconButton>
    );
  return (
    <IconAction
      label={action.label}
      icon={action.icon}
      href={action.href}
      onPress={action.onAction}
    />
  );
}

/** An icon action: a link or a button, named by its label and described by a tooltip. */
export function IconAction({
  label,
  icon,
  href,
  onPress,
  name,
}: {
  label: string;
  icon: ReactNode;
  href?: string;
  onPress?: () => void;
  /** The accessible name when it differs from the tooltip (a count). */
  name?: string;
}) {
  const { className, ...data } = iconButtonAttributes({});
  const trigger = href ? (
    <AriaLink
      href={href}
      aria-label={name ?? label}
      {...data}
      className={className}
    >
      <span className={iconButtonSlots.icon} aria-hidden="true">
        {icon}
      </span>
    </AriaLink>
  ) : (
    <IconButton label={name ?? label} onPress={onPress}>
      {icon}
    </IconButton>
  );
  return (
    <TooltipTrigger delay={600}>
      {trigger}
      <Tooltip>{label}</Tooltip>
    </TooltipTrigger>
  );
}

function targetPress(target: TargetConfig, ctx: ItemContext) {
  const { href, action } = resolveTarget(target, ctx.hrefFor);
  return { href, onPress: action ? () => ctx.onAction?.(action) : undefined };
}

// ------------------------------------------------------------ navigation

/** An element's laid-out children, looking through display: contents wrappers. */
function boxChildren(el: Element): HTMLElement[] {
  return [...el.children].flatMap((c) =>
    getComputedStyle(c).display === "contents" ? boxChildren(c) : [c as HTMLElement],
  );
}

/** The width an item of the bar takes: its own box, or its link's when the item is drawn through display: contents. */
function drawnWidth(item: HTMLElement): number {
  return item.getBoundingClientRect().width || (item.firstElementChild?.getBoundingClientRect().width ?? 0);
}

/**
 * How many of a bar's links fit beside its other controls, or null before the first measure (every link
 * drawn, as the server draws them). The controls beside the links keep their least width (a workspace
 * switcher's mark and a readable name) and the links that do not fit move into More, last first.
 *
 * Every drawn link and the More button are measured again on each pass and watched for size changes (a count
 * arriving, a web font replacing its fallback), so a link's width is never older than its label. A link in More
 * keeps the width it last had in the bar. Passes run before paint: the More button is measured once it is drawn
 * and the links are counted again with its width, so it never shows cut.
 */
function useLinksThatFit(ids: readonly string[]) {
  const nav = useRef<HTMLElement>(null);
  const more = useRef<HTMLLIElement>(null);
  const widths = useRef(new Map<string, number>());
  const moreWidth = useRef(0);
  const [fit, setFit] = useState<number | null>(null);
  const count = ids.length;
  const key = ids.join("\n");
  useLayoutEffect(() => {
    const el = nav.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let box: HTMLElement | null = el.parentElement;
    while (box && getComputedStyle(box).display === "contents") box = box.parentElement;
    if (!box) return;
    const row = box;
    const links = () => [...el.querySelectorAll<HTMLLIElement>(":scope > ul > li")].filter((li) => li !== more.current);
    const measure = () => {
      if (!el.offsetWidth && !row.offsetWidth) return;
      links().forEach((li, i) => {
        const w = drawnWidth(li);
        if (w > 0 && ids[i] !== undefined) widths.current.set(ids[i], w);
      });
      const moreDrawn = more.current ? drawnWidth(more.current) : 0;
      if (moreDrawn > 0) moreWidth.current = moreDrawn;
      // Medium width draws at most five links (CSS); wider widths draw them all.
      const shown = Math.min(count, breakpointOf(window.innerWidth) === "medium" ? 5 : count);
      const known = ids.map((id) => widths.current.get(id) ?? 0);
      if (known.slice(0, shown).some((w) => !w)) {
        if (fit !== null) setFit(null);
        return;
      }
      const rowStyle = getComputedStyle(row);
      const rowGap = parseFloat(rowStyle.columnGap) || 0;
      const siblings = boxChildren(row).filter((c) => c !== el && !c.contains(el));
      const beside = siblings.reduce((sum, c) => {
        const least = parseFloat(getComputedStyle(c).minInlineSize);
        return sum + (least > 0 ? least : c.getBoundingClientRect().width) + rowGap;
      }, 0);
      const navStyle = getComputedStyle(el);
      const room =
        row.clientWidth -
        (parseFloat(rowStyle.paddingInlineStart) || 0) -
        (parseFloat(rowStyle.paddingInlineEnd) || 0) -
        beside -
        (parseFloat(navStyle.paddingInlineStart) || 0) -
        (parseFloat(navStyle.paddingInlineEnd) || 0);
      const gap = parseFloat(getComputedStyle(el.querySelector("ul")!).columnGap) || 0;
      let k = shown;
      const need = (n: number) => known.slice(0, n).reduce((a, b) => a + b, 0) + gap * Math.max(0, n - 1) + (n < count ? gap + moreWidth.current : 0);
      while (k > 0 && need(k) > room + 0.5) k--;
      const next = k === shown ? count : k;
      if (next !== fit) setFit(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    for (const li of [...links(), ...(more.current ? [more.current] : [])]) observer.observe((li.firstElementChild as HTMLElement | null) ?? li);
    return () => observer.disconnect();
    // `key` stands for `ids`: the effect runs again when the links change, not when an equal list is passed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fit, key]);
  return { nav, more, fit };
}

export function NavLinksItem({
  item,
  ctx,
  label,
}: {
  item: ItemOf<"navLinks">;
  ctx: ItemContext;
  label: string;
}) {
  const entries = linkEntries(item, ctx);
  const { nav, more, fit } = useLinksThatFit(entries.map((d) => d.id));
  // Medium width shows five links; the rest move into an engine-added More disclosure. Links that do not fit
  // beside the bar's other controls move there too, at any width.
  const overflowing = fit !== null && fit < entries.length;
  const extra = entries.slice(overflowing ? fit : 5);
  return (
    <nav ref={nav} aria-label={label} className={slots.navScroll}>
      <ul className={slots.navList}>
        {entries.map((d, i) => {
          const href = d.href;
          const moved = overflowing && i >= fit;
          return (
            <li key={d.id} hidden={moved || undefined} className={cx(slots.navItem, i >= 5 && !moved ? slots.showExpanded : undefined)}>
              <NavLink
                href={href}
                isCurrent={isCurrentPath(href, ctx.currentPath)}
                trailing={d.count && <NavCount count={d.count} placement="inline" />}
                className={slots.navItem}
              >
                {d.label}
              </NavLink>
            </li>
          );
        })}
        {extra.length > 0 && (
          <li ref={more} className={cx(slots.navItem, overflowing ? undefined : slots.showMedium)}>
            <DialogTrigger>
              <Button
                emphasis={emphasisOf("text")}
                aria-label={`${ui.copy.more}`}
              >
                {ui.copy.more}
              </Button>
              <Popover title={ui.copy.more} placement="bottom start">
                <ul className={slots.navList}>
                  {extra.map((d) => {
                    const href = d.href;
                    return (
                      <li key={d.id}>
                        <NavLink
                          href={href}
                          isCurrent={isCurrentPath(href, ctx.currentPath)}
                        >
                          {d.label}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </Popover>
            </DialogTrigger>
          </li>
        )}
      </ul>
    </nav>
  );
}

/** A navLinks item's links: the app's destinations when it supplies sections, else the item's own list. */
function linkEntries(item: ItemOf<"navLinks">, ctx: ItemContext): { id: string; label: string; href: string; count?: NavItem["count"] }[] {
  if (ctx.sections) return itemsOf(ctx).map((d) => ({ id: d.id, label: d.label, href: d.href, count: d.count }));
  return item.destinations
    .map((id) => destinationOf(id))
    .filter((d) => d !== undefined)
    .map((d) => ({ id: d.id, label: d.label, href: hrefOf(d.id, ctx.hrefFor) }));
}

/** Primary navigation with mega panels: plain links and disclosure buttons that open panels (not ARIA menus). */
export function MegaNav({
  items,
  ctx,
  label,
}: {
  items: readonly SlotItem[];
  ctx: ItemContext;
  label: string;
}) {
  const entries: NavigationEntry[] = [];
  for (const item of items) {
    if (item.kind === "navLinks")
      for (const d of linkEntries(item, ctx)) entries.push(d);
    if (item.kind === "megaMenu")
      item.groups.forEach((group, i) =>
        entries.push({
          id: `group-${i}`,
          label: group.title,
          groups: [
            {
              title: group.title,
              links: group.links.map((id) => ({
                label: ui.links[id]?.label ?? id,
                href: ui.links[id]?.url ?? "#",
              })),
            },
          ],
        }),
      );
  }
  return (
    <NavigationMenu items={entries} label={label} className={slots.mega} />
  );
}

// ------------------------------------------------------------ search

/** Search as a field-like button that opens the command palette (search-first and dialog mode). */
export function SearchButton({
  placeholder,
  ctx,
}: {
  placeholder: string;
  ctx: ItemContext;
}) {
  return (
    <AriaButton className={slots.searchButton} onPress={ctx.openSearch}>
      <span className={slots.searchIcon} aria-hidden="true">
        <SearchIcon />
      </span>
      <span className={slots.searchText}>{placeholder}</span>
      <kbd className={slots.searchKey} aria-hidden="true">
        {copy.searchShortcut}
      </kbd>
    </AriaButton>
  );
}

/** A search field in the bar (inline mode). */
export function InlineSearch({
  placeholder,
  ctx,
  autoFocus,
  onBlur,
  onEscape,
}: {
  placeholder: string;
  ctx: ItemContext;
  autoFocus?: boolean;
  onBlur?: () => void;
  onEscape?: () => void;
}) {
  return (
    <SearchField
      label={<VisuallyHidden>{ui.copy.search}</VisuallyHidden>}
      placeholder={placeholder}
      autoFocus={autoFocus}
      onBlur={onBlur}
      onKeyDown={(e) => {
        if (e.key === "Escape") onEscape?.();
      }}
      onSubmit={() => ctx.onAction?.("open-search")}
      className={slots.searchField}
    />
  );
}

/** An icon that expands into a field (expand mode); Escape or leaving the field collapses it. */
export function ExpandSearch({
  placeholder,
  ctx,
}: {
  placeholder: string;
  ctx: ItemContext;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const reopen = useRef(false);
  useEffect(() => {
    if (!open && reopen.current) trigger.current?.focus();
    reopen.current = false;
  }, [open]);
  if (open)
    return (
      <InlineSearch
        placeholder={placeholder}
        ctx={ctx}
        autoFocus
        onBlur={() => setOpen(false)}
        onEscape={() => {
          reopen.current = true;
          setOpen(false);
        }}
      />
    );
  return (
    <IconButton
      ref={trigger}
      label={ui.copy.search}
      onPress={() => setOpen(true)}
    >
      <SearchIcon />
    </IconButton>
  );
}

export function SearchIconButton({ ctx }: { ctx: ItemContext }) {
  return (
    <IconButton label={ui.copy.search} onPress={ctx.openSearch}>
      <SearchIcon />
    </IconButton>
  );
}

// ------------------------------------------------------------ actions

export function ActionItem({
  item,
  ctx,
}: {
  item: ItemOf<"action">;
  ctx: ItemContext;
}) {
  return (
    <IconAction
      label={item.label}
      icon={<Icon id={item.icon} />}
      {...targetPress(item.target, ctx)}
    />
  );
}

export function BadgeActionItem({
  item,
  ctx,
}: {
  item: ItemOf<"badgeAction">;
  ctx: ItemContext;
}) {
  const count = ctx.counts?.[item.count] ?? 0;
  return (
    <span className={slots.badgeAnchor}>
      <IconAction
        label={item.label}
        name={count ? `${item.label}, ${count}` : item.label}
        icon={<Icon id={item.icon} />}
        {...targetPress(item.target, ctx)}
      />
      {count > 0 && (
        <Badge
          kind="count"
          tone="danger"
          count={count}
          aria-hidden="true"
          className={slots.badge}
        />
      )}
    </span>
  );
}

export function CtaItem({
  item,
  ctx,
}: {
  item: ItemOf<"cta">;
  ctx: ItemContext;
}) {
  const { href, onPress } = targetPress(item.target, ctx);
  if (href)
    return (
      <ButtonLink href={href} emphasis={item.emphasis}>
        {item.label}
      </ButtonLink>
    );
  return (
    <Button emphasis={emphasisOf(item.emphasis, "filled")} onPress={onPress}>
      {item.label}
    </Button>
  );
}

/** Signed in: the avatar opens the account menu. Signed out: sign-in (and sign-up) buttons. */
export function AccountItem({
  item,
  ctx,
  compactSignUp,
}: {
  item: ItemOf<"accountMenu">;
  ctx: ItemContext;
  compactSignUp: boolean;
}) {
  if (!ctx.user)
    return (
      <>
        <span className={slots.showCompact}>
          <IconButton label={ui.copy.signIn} onPress={() => ctx.onAction?.("sign-in")}>
            <LogInIcon />
          </IconButton>
        </span>
        <span className={slots.showMediumUp}>
          <Button
            emphasis={emphasisOf(
              item.signedOut === "sign-in" ? "outlined" : "text",
              "text",
            )}
            onPress={() => ctx.onAction?.("sign-in")}
          >
            {ui.copy.signIn}
          </Button>
        </span>
        {item.signedOut === "sign-in-and-up" && (
          <span className={compactSignUp ? slots.showMediumUp : slots.showExpanded}>
            <Button
              emphasis={emphasisOf("filled")}
              onPress={() => ctx.onAction?.("sign-up")}
            >
              {ui.copy.signUp}
            </Button>
          </span>
        )}
      </>
    );
  const user = ctx.user;
  return (
    <MenuTrigger>
      <AriaButton
        className={slots.avatarButton}
        // The visible initials stand alone in the name, not in parentheses, which axe's label-in-name check does not see through.
        aria-label={`${copy.account}, ${user.name}, ${initialsOf(user.name)}`}
      >
        <Avatar name={user.name} src={user.avatarUrl} size="md" decorative />
      </AriaButton>
      <Menu
        aria-label={copy.account}
        placement="bottom end"
        onAction={(key) => {
          const target = item.items[Number(key)]?.target;
          if (target?.kind === "action") ctx.onAction?.(target.action);
        }}
      >
        {item.items.map((entry, i) => (
          <MenuItem
            key={i}
            id={i}
            icon={<Icon id={entry.icon} />}
            href={resolveTarget(entry.target, ctx.hrefFor).href}
          >
            {entry.label}
          </MenuItem>
        ))}
      </Menu>
    </MenuTrigger>
  );
}

/** The signed-out buttons for the compact drawer. */
export function SignedOutActions({
  item,
  ctx,
}: {
  item: ItemOf<"accountMenu">;
  ctx: ItemContext;
}) {
  return (
    <>
      {item.signedOut === "sign-in-and-up" && (
        <Button
          emphasis={emphasisOf("filled")}
          onPress={() => ctx.onAction?.("sign-up")}
        >
          {ui.copy.signUp}
        </Button>
      )}
      <Button
        emphasis={emphasisOf("outlined", "text")}
        onPress={() => ctx.onAction?.("sign-in")}
      >
        {ui.copy.signIn}
      </Button>
    </>
  );
}

/** Utility items past the second at medium width, as one overflow menu. */
export function OverflowMenu({
  items,
  actions = [],
  ctx,
}: {
  items: readonly SlotItem[];
  /** The page's secondary actions, listed first. */
  actions?: readonly HeaderAction[];
  ctx: ItemContext;
}) {
  type Entry = {
    id: string;
    label: string;
    icon?: ReactNode;
    href?: string;
    run?: () => void;
    isDisabled?: boolean;
  };
  const sections: { id: string; title?: string; entries: Entry[] }[] = [];
  const plain: Entry[] = actions.map((a) => ({
    id: `page-${a.id}`,
    label: a.label,
    icon: a.icon,
    href: a.isDisabled ? undefined : a.href,
    run: a.onAction,
    isDisabled: a.isDisabled,
  }));
  items.forEach((item, i) => {
    if (item.kind === "action" || item.kind === "badgeAction") {
      const { href, action } = resolveTarget(item.target, ctx.hrefFor);
      const count =
        item.kind === "badgeAction" ? ctx.counts?.[item.count] : undefined;
      plain.push({
        id: `a${i}`,
        label: count ? `${item.label} (${count})` : item.label,
        icon: <Icon id={item.icon} />,
        href,
        run: action ? () => ctx.onAction?.(action) : undefined,
      });
    }
    if (item.kind === "search")
      plain.push({
        id: `s${i}`,
        label: ui.copy.search,
        icon: <SearchIcon />,
        run: ctx.openSearch,
      });
    if (item.kind === "appearanceSwitcher" && system.modes.length > 1)
      sections.push({
        id: `m${i}`,
        title: navigationCopy.appearance,
        entries: (["light", "dark", "system"] as const).map((m) => ({
          id: `mode-${m}`,
          label: ui.copy.appearance[m],
          run: () => setAppearance({ mode: m }),
        })),
      });
    if (item.kind === "localeSwitcher" && ctx.locales?.length)
      sections.push({
        id: `l${i}`,
        title: navigationCopy.language,
        entries: ctx.locales.map((l) => ({
          id: `locale-${l.code}`,
          label: l.label,
        })),
      });
  });
  const all = [...plain, ...sections.flatMap((s) => s.entries)];
  if (!all.length) return null;
  const render = (e: Entry) => (
    <MenuItem key={e.id} id={e.id} icon={e.icon} href={e.href} isDisabled={e.isDisabled}>
      {e.label}
    </MenuItem>
  );
  return (
    <MenuTrigger>
      <IconButton label={copy.moreOptions}>
        <MoreVerticalIcon />
      </IconButton>
      <Menu
        aria-label={copy.moreOptions}
        placement="bottom end"
        onAction={(key: Key) => all.find((e) => e.id === key)?.run?.()}
      >
        {plain.map(render)}
        {sections.map((s) => (
          <MenuSection key={s.id} id={s.id} title={s.title}>
            {s.entries.map(render)}
          </MenuSection>
        ))}
      </Menu>
    </MenuTrigger>
  );
}

// ------------------------------------------------------------ rows under the bar

export function SegmentedItem({ item }: { item: ItemOf<"segmented"> }) {
  const [value, setValue] = useState<Key>(item.options[0]?.value ?? "");
  return (
    <ToggleButtonGroup
      aria-label={copy.view}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[value]}
      onSelectionChange={(keys) => {
        const next = [...keys][0];
        if (next !== undefined) setValue(next);
      }}
      className={slots.drawerList}
    >
      {item.options.map((o) => (
        <ToggleButton key={o.value} id={o.value}>
          {o.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

export function ProgressItem({
  item,
  step = 1,
}: {
  item: ItemOf<"progress">;
  step?: number;
}) {
  const current = Math.min(Math.max(step, 1), item.steps);
  return (
    <ProgressBar
      label={fill(copy.step, { step: current, steps: item.steps })}
      showValue={false}
      value={current}
      minValue={0}
      maxValue={item.steps}
      size="sm"
      className={slots.searchField}
    />
  );
}

export function AnnouncementItem({ item }: { item: ItemOf<"announcement"> }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const link = item.link ? ui.links[item.link] : undefined;
  const tone =
    bannerOptions.tone.find((t: string) => t === "brand") ??
    (bannerOptions.tone[0] as BannerTone);
  return (
    <Banner
      tone={tone}
      hideIcon
      onDismiss={item.dismissible ? () => setOpen(false) : undefined}
    >
      {item.text}
      {link && (
        <>
          {" "}
          <Link href={link.url} context="inline">
            {link.label}
          </Link>
        </>
      )}
    </Banner>
  );
}

// ------------------------------------------------------------ dispatch

/** One utility, meta or account item. */
export function SlotItemView({
  item,
  ctx,
  label,
  compactSignUp = false,
  size,
}: {
  item: SlotItem;
  ctx: ItemContext;
  label: string;
  compactSignUp?: boolean;
  /** The switchers' size: sm in the meta row, md beside the bar's icon buttons. */
  size?: "sm" | "md";
}) {
  switch (item.kind) {
    case "navLinks":
      return <NavLinksItem item={item} ctx={ctx} label={label} />;
    case "action":
      return <ActionItem item={item} ctx={ctx} />;
    case "badgeAction":
      return <BadgeActionItem item={item} ctx={ctx} />;
    case "cta":
      return <CtaItem item={item} ctx={ctx} />;
    case "accountMenu":
      return (
        <AccountItem item={item} ctx={ctx} compactSignUp={compactSignUp} />
      );
    case "appearanceSwitcher":
      return <AppearanceSwitcher size={size} />;
    case "localeSwitcher":
      return <LocaleSwitcher locales={ctx.locales} size={size} />;
    case "search":
      return item.mode === "inline" ? (
        <InlineSearch placeholder={item.placeholder} ctx={ctx} />
      ) : item.mode === "expand" ? (
        <ExpandSearch placeholder={item.placeholder} ctx={ctx} />
      ) : (
        <SearchIconButton ctx={ctx} />
      );
    case "text":
      return <span>{item.text}</span>;
    default:
      return null;
  }
}
