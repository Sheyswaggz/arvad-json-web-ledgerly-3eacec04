"use client";
import type { ReactNode } from "react";
import {
  Button as AriaButton,
  DialogTrigger,
  Link as AriaLink,
  VisuallyHidden,
} from "react-aria-components";
import { Sheet } from "../../components/sheet/Sheet.js";
import { MoreHorizontalIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { useCloseOnDestination } from "./closing.js";
import { NavCount } from "./count.js";
import { NavGroups } from "./groups.js";
import { ItemPlaces, LoadingLabel, type PendingNavigation } from "./places.js";
import {
  Icon,
  currentHrefOf,
  hrefsOfItem,
  itemsOf,
  resolveTarget,
  ui,
  type BuiltInAction,
  type NavItem,
  type NavigationContext,
  type TargetConfig,
} from "./shared.js";
import {
  navigationAttributes,
  navigationCopy,
  navigationSlots as slots,
  type NavigationFrame,
  type NavigationLabels,
  type NavigationStyle,
} from "./variants.js";

export interface BottomNavCenterAction {
  icon: string;
  label: string;
  target: TargetConfig;
}

export interface BottomNavProps extends NavigationContext, PendingNavigation {
  /** Bar or floating pill; default from the definition. */
  style?: NavigationStyle;
  /** Labels under every icon or under the current one only; default from the definition. */
  labels?: NavigationLabels;
  /** fixed pins it to the viewport (the app shell); inline renders it in the page flow. */
  frame?: NavigationFrame;
  /** The raised centre button; default from the definition, null for none. */
  centerAction?: BottomNavCenterAction | null;
  /** Called for a centre action that is a built-in action. */
  onAction?: (action: BuiltInAction) => void;
  /** Slots in the bar, centre action included (3 to 5). Default 5. */
  slots?: number;
  /** The nav landmark's name. */
  label?: string;
  className?: string;
}

const MAX_SLOTS = 5;

/**
 * App-style navigation at the bottom of a phone screen: up to five destinations with icons and
 * labels. A centre action counts as one of the five; more destinations go into a More sheet.
 */
export function BottomNav({
  style,
  labels,
  frame = "fixed",
  centerAction,
  onAction,
  currentPath,
  hrefFor,
  sections,
  slots: slotCount = MAX_SLOTS,
  label = navigationCopy.label,
  state = "ready",
  loadingItems,
  className,
}: BottomNavProps) {
  const configured = ui.footer.bottomNav;
  const center =
    centerAction === undefined
      ? configured?.centerAction
      : (centerAction ?? undefined);
  const labelMode = labels ?? configured?.labels ?? "always";
  const { className: root, ...data } = navigationAttributes({
    container: "bottom-nav",
    style: style ?? configured?.style,
    labels: labelMode,
    frame,
  });

  // The More sheet lists its destinations as the drawer does: the sheet is portalled out of the bar, so its
  // list carries a navigation root of its own.
  const { className: sheetRoot, ...sheetData } = navigationAttributes({ container: "drawer" });

  const all = itemsOf({ sections, hrefFor });
  const room = Math.min(Math.max(slotCount, 3), MAX_SLOTS) - (center ? 1 : 0);
  const shown = all.length > room ? all.slice(0, room - 1) : all;
  const overflow = all.length > room ? all.slice(room - 1) : [];
  const hrefs = all.flatMap(hrefsOfItem);
  const currentHref = currentHrefOf(hrefs, currentPath);

  const entries: ReactNode[] = shown.map((item) => (
    <Destination key={item.id} item={item} currentHref={currentHref} labelMode={labelMode} />
  ));
  if (overflow.length)
    entries.push(
      <li key="more" className={slots.entry}>
        <DialogTrigger>
          <AriaButton className={slots.item}>
            <span className={slots.itemIcon} aria-hidden="true">
              <MoreHorizontalIcon />
            </span>
            <span className={slots.itemLabel}>{ui.copy.more}</span>
          </AriaButton>
          <Sheet title={navigationCopy.moreTitle}>
            <MoreDestinations className={sheetRoot} data={sheetData}>
              <NavGroups sections={[{ id: "more", items: overflow }]} currentPath={currentPath} scope={hrefs} />
            </MoreDestinations>
          </Sheet>
        </DialogTrigger>
      </li>,
    );
  if (center) {
    const resolved = resolveTarget(center.target, hrefFor);
    const content = (
      <span className={slots.centerIcon} aria-hidden="true">
        <Icon id={center.icon} />
      </span>
    );
    entries.splice(
      Math.floor(entries.length / 2),
      0,
      <li key="center" className={slots.entry}>
        {resolved.href ? (
          <AriaLink
            href={resolved.href}
            aria-label={center.label}
            className={slots.center}
          >
            {content}
          </AriaLink>
        ) : (
          <AriaButton
            aria-label={center.label}
            className={slots.center}
            onPress={() => resolved.action && onAction?.(resolved.action)}
          >
            {content}
          </AriaButton>
        )}
      </li>,
    );
  }

  if (state === "loading")
    return (
      <nav aria-label={label} aria-busy="true" {...data} className={cx(root, className)}>
        <LoadingLabel text={navigationCopy.loading} />
        <ul className={slots.list}>
          <ItemPlaces count={Math.min(loadingItems ?? ui.navigation.destinations.length, Math.min(Math.max(slotCount, 3), MAX_SLOTS))} />
        </ul>
      </nav>
    );
  return (
    <nav aria-label={label} {...data} className={cx(root, className)}>
      <ul className={slots.list}>{entries}</ul>
    </nav>
  );
}

function Destination({
  item,
  currentHref,
  labelMode,
}: {
  item: NavItem;
  currentHref?: string;
  labelMode: NavigationLabels;
}) {
  // A parent item is one entry here, current while the page is any of its children.
  const current = currentHref !== undefined && hrefsOfItem(item).includes(currentHref);
  const text = <span className={slots.itemLabel}>{item.label}</span>;
  return (
    <li className={slots.entry}>
      <AriaLink
        href={item.href}
        aria-current={current ? "page" : undefined}
        className={slots.item}
      >
        <span className={slots.itemIcon} aria-hidden="true">
          <Icon id={item.icon} />
        </span>
        {labelMode === "selected" && !current ? (
          <VisuallyHidden>{text}</VisuallyHidden>
        ) : (
          text
        )}
        <NavCount count={item.count} />
      </AriaLink>
    </li>
  );
}

/** Reserves the bottom bar's height at the end of the page so the fixed bar never covers content. */
export function BottomNavSpacer({ className }: { className?: string }) {
  const { className: root, ...data } = navigationAttributes({
    container: "drawer",
    frame: "inline",
  });
  return (
    <div aria-hidden="true" {...data} className={cx(root, className)}>
      <div className={slots.spacer} />
    </div>
  );
}

/** The More sheet's list: inside the sheet's trigger, so choosing a destination closes the sheet. */
function MoreDestinations({
  className,
  data,
  children,
}: {
  className: string;
  data: Omit<ReturnType<typeof navigationAttributes>, "className">;
  children: ReactNode;
}) {
  const closeOnDestination = useCloseOnDestination();
  return (
    <nav aria-label={navigationCopy.moreTitle} {...data} className={className} onClickCapture={closeOnDestination}>
      {children}
    </nav>
  );
}
