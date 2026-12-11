"use client";
import type { ReactNode, Ref } from "react";
import {
  Tab as AriaTab,
  TabList as AriaTabList,
  TabPanel as AriaTabPanel,
  Tabs as AriaTabs,
  type TabListProps as AriaTabListProps,
  type TabPanelProps as AriaTabPanelProps,
  type TabProps as AriaTabProps,
  type TabsProps as AriaTabsProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import {
  tabsAttributes,
  tabsSlots,
  type TabsVariantProps,
} from "./variants.js";

export interface TabsProps
  extends
    Omit<AriaTabsProps, "className" | "style" | "orientation">,
    Omit<TabsVariantProps, "style"> {
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Tabs: a TabList of Tab, then one TabPanel per tab with the same id. Arrow keys move between tabs
 * and select them; Tab moves into the panel. The style follows the system's tabs choice.
 */
export function Tabs({ className, ref, ...rest }: TabsProps) {
  const { className: root, ...data } = tabsAttributes({});
  return (
    <AriaTabs ref={ref} {...rest} {...data} className={cx(root, className)} />
  );
}

export interface TabListProps<T extends object> extends Omit<
  AriaTabListProps<T>,
  "className" | "style"
> {
  /** Name the tab list, e.g. "Course sections", when no heading labels it. */
  "aria-label"?: string;
}

export function TabList<T extends object>(props: TabListProps<T>) {
  return <AriaTabList<T> {...props} className={tabsSlots.list} />;
}


export interface TabProps extends Omit<
  AriaTabProps,
  "className" | "style" | "children"
> {
  children: ReactNode;
  /** A decorative icon before the label. */
  icon?: ReactNode;
  /** Show a state statically in documentation: "hovered", "selected", "focusVisible", "disabled". */
  "data-ds-state"?: string;
}

export function Tab({ children, icon, ...rest }: TabProps) {
  return (
    <AriaTab
      {...rest}
      className={tabsSlots.tab}
    >
      {icon && (
        <span className={tabsSlots.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </AriaTab>
  );
}

export interface TabPanelProps extends Omit<
  AriaTabPanelProps,
  "className" | "style"
> {}

export function TabPanel(props: TabPanelProps) {
  return <AriaTabPanel {...props} className={tabsSlots.panel} />;
}
