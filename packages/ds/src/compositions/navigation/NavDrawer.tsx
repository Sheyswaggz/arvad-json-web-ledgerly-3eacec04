"use client";
import type { ReactNode } from "react";
import { Drawer } from "../../components/drawer/Drawer.js";
import { drawerOptions } from "../../components/drawer/variants.js";
import { Sheet } from "../../components/sheet/Sheet.js";
import { cx } from "../../lib/cx.js";
import { useCloseOnDestination } from "./closing.js";
import { NavGroups } from "./groups.js";
import { sectionsOf, ui, type NavigationContext } from "./shared.js";
import { navigationAttributes, navigationCopy, navigationSlots as slots } from "./variants.js";

export interface NavDrawerProps extends NavigationContext {
  /** A side drawer (default) or a bottom sheet. */
  kind?: "drawer" | "sheet";
  /** The panel's heading; default "Menu". */
  title?: string;
  /** Content above the destinations (a workspace switcher). */
  top?: ReactNode;
  /** More content under the destinations: secondary links, sign-in buttons, switchers. */
  children?: ReactNode;
  /** Footer actions of the panel. */
  actions?: ReactNode | ((close: () => void) => ReactNode);
  /** Controlled open state; inside <DialogTrigger> the trigger controls it. */
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  /** inline renders the open panel in the page flow (documentation). */
  frame?: "overlay" | "inline";
  /** The nav landmark's name. */
  label?: string;
  className?: string;
}

/**
 * The destinations in a modal drawer or sheet, opened by the header's menu button. Escape closes it, and so does
 * choosing a destination, which moves focus to the new page's main region.
 */
export function NavDrawer({
  kind = "drawer",
  title = ui.copy.menu,
  top,
  children,
  actions,
  isOpen,
  onOpenChange,
  frame = "overlay",
  currentPath,
  hrefFor,
  sections,
  label = navigationCopy.label,
  className,
}: NavDrawerProps) {
  const { className: root, ...data } = navigationAttributes({ container: "drawer" });
  const closeOnDestination = useCloseOnDestination(isOpen === undefined ? undefined : () => onOpenChange?.(false));
  const body = (
    <>
      {top}
      <nav aria-label={label} {...data} className={cx(root, className)} onClickCapture={closeOnDestination}>
        <NavGroups sections={sectionsOf({ sections, hrefFor })} currentPath={currentPath} />
      </nav>
      {children}
    </>
  );
  const open = isOpen === undefined ? {} : { isOpen, onOpenChange };
  if (kind === "sheet")
    return (
      <Sheet title={title} frame={frame} actions={actions} {...open}>
        {body}
      </Sheet>
    );
  const side = drawerOptions.side.find((s: string) => s === "start");
  return (
    <Drawer title={title} side={side} frame={frame} actions={actions} {...open}>
      {body}
    </Drawer>
  );
}
