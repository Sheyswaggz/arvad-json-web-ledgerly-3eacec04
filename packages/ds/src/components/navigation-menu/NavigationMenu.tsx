"use client";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import {
  Button,
  Disclosure,
  DisclosurePanel,
  Link,
} from "react-aria-components";
import { ChevronDownIcon, ChevronUpIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import {
  navigationMenuAttributes,
  navigationMenuCopy,
  navigationMenuSlots as slots,
  type NavigationMenuVariantProps,
} from "./variants.js";

export interface NavigationLink {
  label: string;
  href: string;
  description?: string;
}

export interface NavigationGroup {
  title: string;
  links: NavigationLink[];
}

export interface NavigationEntry {
  id: string;
  label: string;
  /** A plain link at the top level (no panel). */
  href?: string;
  /** The panel's link groups; makes the entry a disclosure trigger. */
  groups?: NavigationGroup[];
}

export interface NavigationMenuProps extends NavigationMenuVariantProps {
  items: NavigationEntry[];
  /** The nav landmark's name. */
  label?: string;
  /** The panel open on first render (documentation). */
  defaultExpandedId?: string;
  /** Show states statically in documentation: { courses: "hovered" }. */
  dsStates?: Record<string, string>;
  className?: string;
  ref?: Ref<HTMLElement>;
}


/**
 * The site header's mega menu. Each entry with groups is a disclosure button that opens a panel of
 * links; one panel is open at a time. Escape closes the panel and returns focus to its trigger; a press
 * outside or moving focus out of the navigation closes it too.
 */
export function NavigationMenu({
  items,
  frame,
  label = navigationMenuCopy.label,
  defaultExpandedId,
  dsStates,
  className,
  ref,
}: NavigationMenuProps) {
  const { className: root, ...data } = navigationMenuAttributes({ frame });
  const [expanded, setExpanded] = useState<string | null>(
    defaultExpandedId ?? null,
  );
  const nav = useRef<HTMLElement | null>(null);
  const triggers = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    if (!expanded) return;
    const onPointer = (e: PointerEvent) => {
      if (nav.current && !nav.current.contains(e.target as Node))
        setExpanded(null);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [expanded]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !expanded) return;
    const trigger = triggers.current.get(expanded);
    setExpanded(null);
    trigger?.focus();
  };

  return (
    <nav
      ref={(el) => {
        nav.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
      aria-label={label}
      onKeyDown={onKeyDown}
      onBlur={(e) => {
        if (
          !e.currentTarget.contains(e.relatedTarget as Node | null) &&
          e.relatedTarget
        )
          setExpanded(null);
      }}
      {...data}
      className={cx(root, className)}
    >
      <ul className={slots.list}>
        {items.map((entry) => {
          const forced = dsStates?.[entry.id];
          if (!entry.groups)
            return (
              <li key={entry.id} className={slots.item}>
                <Link
                  href={entry.href}
                  className={slots.trigger}
                  data-ds-state={forced}
                >
                  {entry.label}
                </Link>
              </li>
            );
          const isOpen = expanded === entry.id;
          return (
            <li key={entry.id} className={slots.item}>
              <Disclosure
                className={slots.disclosure}
                isExpanded={isOpen}
                onExpandedChange={(open) => setExpanded(open ? entry.id : null)}
              >
                <Button
                  slot="trigger"
                  ref={(el) => {
                    if (el) triggers.current.set(entry.id, el);
                    else triggers.current.delete(entry.id);
                  }}
                  className={slots.trigger}
                  data-ds-state={forced}
                >
                  {entry.label}
                  <span className={slots.chevron} aria-hidden="true">
                    {isOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}
                  </span>
                </Button>
                <DisclosurePanel className={slots.panel}>
                  <div className={slots.panelInner}>
                    {entry.groups.map((group) => (
                      <PanelGroup key={group.title} group={group} />
                    ))}
                  </div>
                </DisclosurePanel>
              </Disclosure>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function PanelGroup({ group }: { group: NavigationGroup }): ReactNode {
  const titleId = useId();
  return (
    <div role="group" className={slots.group} aria-labelledby={titleId}>
      <p id={titleId} className={slots.groupTitle}>
        {group.title}
      </p>
      <ul className={slots.groupList}>
        {group.links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className={slots.link}
            >
              <span className={slots.linkLabel}>{link.label}</span>
              {link.description && (
                <span className={slots.linkDescription}>
                  {link.description}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
