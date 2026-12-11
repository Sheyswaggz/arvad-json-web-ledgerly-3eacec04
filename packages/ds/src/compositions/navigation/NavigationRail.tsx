"use client";
import { Button as AriaButton, Disclosure, DisclosurePanel, Link as AriaLink } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { Fragment } from "react";
import { NavCount } from "./count.js";
import { ParentChevron, useParentOpen } from "./parent.js";
import { ItemPlaces, LoadingLabel, type PendingNavigation } from "./places.js";
import { currentHrefOf, hrefsOf, hrefsOfItem, Icon, MAX_NAV_CHILDREN, sectionsOf, ui, type NavigationContext, type NavItem } from "./shared.js";
import { navigationAttributes, navigationCopy, navigationSlots as slots } from "./variants.js";

export interface NavigationRailProps extends NavigationContext, PendingNavigation {
  /** The nav landmark's name. */
  label?: string;
  className?: string;
}

/** A column of destinations at the rail's fixed width, icon above label, for tablet widths. */
export function NavigationRail({ currentPath, hrefFor, sections, label = navigationCopy.label, state = "ready", loadingItems = ui.navigation.destinations.length, className }: NavigationRailProps) {
  const { className: root, ...data } = navigationAttributes({ container: "rail" });
  if (state === "loading")
    return (
      <nav aria-label={label} aria-busy="true" {...data} className={cx(root, className)}>
        <LoadingLabel text={navigationCopy.loading} />
        <ul className={slots.list}>
          <ItemPlaces count={loadingItems} />
        </ul>
      </nav>
    );
  const shown = sectionsOf({ sections, hrefFor });
  const currentHref = currentHrefOf(hrefsOf(shown), currentPath);
  return (
    <nav aria-label={label} {...data} className={cx(root, className)}>
      <ul className={slots.list}>
        {shown.map((section, index) => (
          <Fragment key={section.id}>
            {section.items.map((item, at) => {
              const current = item.href === currentHref;
              // A rail has no room for group labels; a rule above a group's first item marks where it starts.
              return (
                <li key={item.id} className={cx(slots.entry, index > 0 && at === 0 ? slots.separator : undefined)}>
                  {item.children?.length ? (
                    <RailParent item={item} current={currentHref} />
                  ) : (
                  <AriaLink href={item.href} aria-current={current ? "page" : undefined} className={slots.item}>
                    <span className={slots.itemIcon} aria-hidden="true">
                      <Icon id={item.icon} />
                    </span>
                    <span className={slots.itemLabel}>{item.label}</span>
                    <NavCount count={item.count} />
                  </AriaLink>
                  )}
                </li>
              );
            })}
          </Fragment>
        ))}
      </ul>
    </nav>
  );
}

/**
 * A parent item in the rail: the entry (icon above its label and a chevron) toggles its children, which open
 * in place under it as short text links at the rail's width.
 */
function RailParent({ item, current }: { item: NavItem; current?: string }) {
  const within = current !== undefined && hrefsOfItem(item).includes(current);
  const [open, setOpen] = useParentOpen(within);
  return (
    <Disclosure isExpanded={open} onExpandedChange={setOpen} className={slots.parent}>
      <AriaButton slot="trigger" data-ds-state={within && !open ? "current" : undefined} className={cx(slots.item, slots.toggle)}>
        <span className={slots.itemIcon} aria-hidden="true">
          <Icon id={item.icon} />
        </span>
        <span className={slots.itemLabel}>
          {item.label}
          <ParentChevron open={open} />
        </span>
        <NavCount count={item.count} />
      </AriaButton>
      <DisclosurePanel className={slots.children}>
        <ul className={slots.railChildren}>
          {(item.children ?? []).slice(0, MAX_NAV_CHILDREN).map((child) => (
            <li key={child.id} className={slots.entry}>
              <AriaLink href={child.href} aria-current={child.href === current ? "page" : undefined} className={slots.railChild}>
                {/* One line in the rail: the full name shows as a tooltip, and the link is named by it. */}
                <span className={slots.itemLabel} title={child.label}>
                  {child.label}
                </span>
                <NavCount count={child.count} placement="inline" />
              </AriaLink>
            </li>
          ))}
        </ul>
      </DisclosurePanel>
    </Disclosure>
  );
}
