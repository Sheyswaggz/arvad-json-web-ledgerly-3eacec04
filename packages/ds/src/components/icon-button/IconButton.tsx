"use client";
import type { ReactNode, Ref } from "react";
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { iconButtonAttributes, iconButtonSlots, type IconButtonVariantProps } from "./variants.js";

export interface IconButtonProps extends Omit<AriaButtonProps, "className" | "style" | "children">, IconButtonVariantProps {
  /** The accessible name: what pressing the button does. */
  label: string;
  /** The icon (decorative; the label names the button). */
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
}

/** Starts an action shown by an icon alone; the label is its accessible name. */
export function IconButton({ label, emphasis, size, children, className, ref, ...rest }: IconButtonProps) {
  const { className: root, ...data } = iconButtonAttributes({ emphasis, size });
  return (
    <AriaButton ref={ref} aria-label={label} {...rest} {...data} className={cx(root, className)}>
      <span className={iconButtonSlots.icon} aria-hidden="true">
        {children}
      </span>
    </AriaButton>
  );
}
