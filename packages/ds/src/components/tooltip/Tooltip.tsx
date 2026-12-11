"use client";
import type { ReactNode, Ref } from "react";
import {
  Tooltip as AriaTooltip,
  type TooltipProps as AriaTooltipProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { tooltipAttributes } from "./variants.js";

export { TooltipTrigger } from "react-aria-components";

export interface TooltipProps extends Omit<
  AriaTooltipProps,
  "className" | "style" | "children"
> {
  /** A few words. The trigger keeps its own accessible name; the tooltip only describes it. */
  children: ReactNode;
  /** Render in the page flow without a trigger, for documentation. */
  frame?: "overlay" | "inline";
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A short hint, shown on hover and keyboard focus. Put it inside <TooltipTrigger> after a focusable
 * trigger. Never put essential or interactive content in it: touch screens do not show tooltips.
 */
export function Tooltip({
  children,
  frame,
  offset = 6,
  className,
  ref,
  ...rest
}: TooltipProps) {
  const { className: root, ...data } = tooltipAttributes({});
  if (frame === "inline")
    return (
      <div ref={ref} role="tooltip" {...data} className={cx(root, className)}>
        {children}
      </div>
    );
  return (
    <AriaTooltip
      ref={ref}
      offset={offset}
      {...rest}
      {...data}
      className={cx(root, className)}
    >
      {children}
    </AriaTooltip>
  );
}
