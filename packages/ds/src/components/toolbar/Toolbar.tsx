"use client";
import { createContext, useContext, type ReactNode, type Ref } from "react";
import { Separator, Toolbar as AriaToolbar, type ToolbarProps as AriaToolbarProps } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { toolbarAttributes, toolbarSlots, type ToolbarVariantProps } from "./variants.js";

type Named = { "aria-label": string; "aria-labelledby"?: string } | { "aria-label"?: string; "aria-labelledby": string };

export type ToolbarProps = Omit<AriaToolbarProps, "className" | "style" | "children" | "orientation"> &
  ToolbarVariantProps &
  Named & {
    children: ReactNode;
    className?: string;
    ref?: Ref<HTMLDivElement>;
  };

/** The toolbar's orientation, for its separators. */
const OrientationContext = createContext<"horizontal" | "vertical">("horizontal");

/** Controls for one thing, reached with one Tab; arrow keys move between them. Needs a name. See GUIDE.md. */
export function Toolbar({ orientation, children, className, ref, ...rest }: ToolbarProps) {
  const { className: root, ...data } = toolbarAttributes({ orientation });
  const resolved = data["data-orientation"] === "vertical" ? "vertical" : "horizontal";
  return (
    <AriaToolbar ref={ref} {...rest} {...data} orientation={resolved} className={cx(root, className)}>
      <OrientationContext.Provider value={resolved}>{children}</OrientationContext.Provider>
    </AriaToolbar>
  );
}

/** A line between groups of controls in a toolbar. */
export function ToolbarSeparator() {
  // A separator runs across the toolbar: vertical in a row of controls, horizontal in a column.
  const orientation = useContext(OrientationContext) === "horizontal" ? "vertical" : "horizontal";
  return <Separator orientation={orientation} className={toolbarSlots.separator} />;
}
