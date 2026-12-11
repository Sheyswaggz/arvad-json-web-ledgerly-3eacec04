"use client";
import type { ReactNode, Ref } from "react";
import {
  Header,
  Keyboard,
  Menu as AriaMenu,
  MenuItem as AriaMenuItem,
  MenuSection as AriaMenuSection,
  Popover,
  Separator,
  Text,
  type MenuItemProps as AriaMenuItemProps,
  type MenuProps as AriaMenuProps,
  type MenuSectionProps as AriaMenuSectionProps,
  type PopoverProps,
} from "react-aria-components";
import { CheckIcon, ChevronRightIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { menuAttributes, menuSlots } from "./variants.js";

export { MenuTrigger, SubmenuTrigger } from "react-aria-components";

export interface MenuProps<T extends object>
  extends
    Omit<AriaMenuProps<T>, "className" | "style">,
    Pick<PopoverProps, "placement" | "offset" | "shouldFlip"> {
  /** Render the menu in the page flow without a popover, for documentation. */
  frame?: "overlay" | "inline";
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A menu of actions or options. Put it inside <MenuTrigger> after its trigger button; nest one
 * inside <SubmenuTrigger> after a MenuItem for a submenu. Arrow keys move, Enter chooses, Escape closes,
 * and typing jumps to an item.
 */
export function Menu<T extends object>({
  frame,
  placement = "bottom start",
  offset = 4,
  shouldFlip,
  className,
  ref,
  ...rest
}: MenuProps<T>) {
  const { className: root, ...data } = menuAttributes({});
  const list = <AriaMenu<T> {...rest} className={menuSlots.list} />;
  if (frame === "inline")
    return (
      <div ref={ref} {...data} className={cx(root, className)}>
        {list}
      </div>
    );
  return (
    <Popover
      ref={ref}
      placement={placement}
      offset={offset}
      shouldFlip={shouldFlip}
      {...data}
      className={cx(root, className)}
    >
      {list}
    </Popover>
  );
}

export interface MenuItemProps<T extends object> extends Omit<
  AriaMenuItemProps<T>,
  "className" | "style" | "children"
> {
  /** The item's label. */
  children: ReactNode;
  /** A decorative icon before the label. */
  icon?: ReactNode;
  /** A second line under the label. */
  description?: ReactNode;
  /** The keyboard shortcut, as shown: "⌘D". Wire the shortcut itself in the app. */
  shortcut?: string;
  /** "danger" for destructive actions. */
  tone?: "default" | "danger";
  /** Show a state statically in documentation: "focused", "selected", "focusVisible". */
  "data-ds-state"?: string;
}

/** One action or option in a Menu. */
export function MenuItem<T extends object>({
  children,
  icon,
  description,
  shortcut,
  tone = "default",
  textValue,
  ...rest
}: MenuItemProps<T>) {
  return (
    <AriaMenuItem<T>
      {...rest}
      textValue={
        textValue ?? (typeof children === "string" ? children : undefined)
      }
      className={cx(menuSlots.item, tone === "danger" && menuSlots.dangerItem)}
    >
      {(r) => (
        <>
          {r.selectionMode !== "none" && (
            <span className={menuSlots.check} aria-hidden="true">
              {r.isSelected && <CheckIcon />}
            </span>
          )}
          {icon && (
            <span className={menuSlots.icon} aria-hidden="true">
              {icon}
            </span>
          )}
          <span className={menuSlots.text}>
            <Text slot="label" className={menuSlots.label}>
              {children}
            </Text>
            {description && (
              <Text slot="description" className={menuSlots.description}>
                {description}
              </Text>
            )}
          </span>
          {shortcut && (
            <Keyboard className={menuSlots.shortcut}>{shortcut}</Keyboard>
          )}
          {r.hasSubmenu && (
            <span className={menuSlots.submenu} aria-hidden="true">
              <ChevronRightIcon />
            </span>
          )}
        </>
      )}
    </AriaMenuItem>
  );
}

export interface MenuSectionProps<T extends object> extends Omit<
  AriaMenuSectionProps<T>,
  "className" | "style" | "children"
> {
  /** The section's visible heading; it also names the group. */
  title?: string;
  children: ReactNode;
}

/** A labelled group of items. Selection (selectionMode) can be set per section. */
export function MenuSection<T extends object>({
  title,
  children,
  ...rest
}: MenuSectionProps<T>) {
  return (
    <AriaMenuSection<T> {...rest} className={menuSlots.section}>
      {title && <Header className={menuSlots.header}>{title}</Header>}
      {children}
    </AriaMenuSection>
  );
}

/** A line between groups of items. */
export function MenuSeparator() {
  return <Separator className={menuSlots.separator} />;
}
