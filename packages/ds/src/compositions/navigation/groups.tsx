"use client";
import { useId } from "react";
import {
  Button as AriaButton,
  Disclosure,
  DisclosurePanel,
} from "react-aria-components";
import { NavLink } from "../../components/nav-link/NavLink.js";
import {
  navLinkAttributes,
  navLinkSlots,
} from "../../components/nav-link/variants.js";
import { cx } from "../../lib/cx.js";
import { NavCount } from "./count.js";
import { ParentChevron, useParentOpen } from "./parent.js";
import {
  currentHrefOf,
  hrefsOf,
  hrefsOfItem,
  Icon,
  MAX_NAV_CHILDREN,
  type NavItem,
  type NavSection,
} from "./shared.js";
import { navigationSlots as slots } from "./variants.js";

/**
 * A parent item: a toggle button (the item's icon, label, count and a chevron; aria-expanded) over its
 * children's links, indented so their labels line up with the parent's. Collapsed over the current page, the
 * toggle is drawn as the current item; aria-current stays on the one child link.
 */
function Parent({ item, current }: { item: NavItem; current?: string }) {
  const within = current !== undefined && hrefsOfItem(item).includes(current);
  const [open, setOpen] = useParentOpen(within);
  const { className: linkRoot, ...linkData } = navLinkAttributes({});
  return (
    <Disclosure
      isExpanded={open}
      onExpandedChange={setOpen}
      className={slots.parent}
    >
      <AriaButton
        slot="trigger"
        {...linkData}
        data-ds-state={within && !open ? "current" : undefined}
        className={cx(linkRoot, slots.link, slots.toggle)}
      >
        <span className={navLinkSlots.icon} aria-hidden="true">
          <Icon id={item.icon} />
        </span>
        <span className={navLinkSlots.label}>{item.label}</span>
        <span className={navLinkSlots.trailing}>
          {item.count && <NavCount count={item.count} placement="inline" />}
          <ParentChevron open={open} />
        </span>
      </AriaButton>
      <DisclosurePanel className={slots.children}>
        <ul className={cx(slots.links, slots.childList)}>
          {(item.children ?? []).slice(0, MAX_NAV_CHILDREN).map((child) => (
            <li key={child.id} className={slots.childEntry}>
              <NavLink
                href={child.href}
                trailing={
                  child.count && (
                    <NavCount count={child.count} placement="inline" />
                  )
                }
                isCurrent={child.href === current}
                className={slots.link}
              >
                {child.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </DisclosurePanel>
    </Disclosure>
  );
}

function Links({
  section,
  current,
  labelledBy,
}: {
  section: NavSection;
  current?: string;
  labelledBy?: string;
}) {
  return (
    <ul className={slots.links} aria-labelledby={labelledBy}>
      {section.items.map((item) => (
        <li key={item.id}>
          {item.children?.length ? (
            <Parent item={item} current={current} />
          ) : (
            <NavLink
              href={item.href}
              icon={<Icon id={item.icon} />}
              trailing={
                item.count && <NavCount count={item.count} placement="inline" />
              }
              isCurrent={item.href === current}
              className={slots.link}
            >
              {item.label}
            </NavLink>
          )}
        </li>
      ))}
    </ul>
  );
}

function Group({
  section,
  current,
}: {
  section: NavSection;
  current?: string;
}) {
  const id = useId();
  if (!section.label) return <Links section={section} current={current} />;
  return (
    <div className={slots.group}>
      <p id={id} className={slots.groupLabel}>
        {section.label}
      </p>
      <Links section={section} current={current} labelledBy={id} />
    </div>
  );
}

/**
 * Destinations as labelled groups of links: each group's list is named by its label. `scope` is every destination
 * the page can belong to when these groups show only part of them (a More sheet); default: the groups' own.
 * One destination is current: the longest address, among items and their children, that holds the page.
 */
export function NavGroups({
  sections,
  currentPath,
  scope,
}: {
  sections: readonly NavSection[];
  currentPath?: string;
  scope?: readonly string[];
}) {
  const current = currentHrefOf(scope ?? hrefsOf(sections), currentPath);
  return (
    <>
      {sections.map((section) => (
        <Group key={section.id} section={section} current={current} />
      ))}
    </>
  );
}
