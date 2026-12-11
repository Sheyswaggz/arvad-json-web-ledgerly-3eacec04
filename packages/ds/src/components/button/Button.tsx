"use client";
import type { ReactNode, Ref } from "react";
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { buttonAttributes, buttonSlots, type ButtonVariantProps } from "./variants.js";

export interface ButtonProps extends Omit<AriaButtonProps, "className" | "style" | "children">, ButtonVariantProps {
  children?: ReactNode;
  /** An icon before the label (decorative; the label names the button). */
  leadingIcon?: ReactNode;
  /** An icon after the label. */
  trailingIcon?: ReactNode;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
}

/** Starts an action. Variants and sizes come from the system's recipe; see GUIDE.md. */
export function Button({ emphasis, size, case: labelCase, leadingIcon, trailingIcon, children, className, ref, ...rest }: ButtonProps) {
  const { className: root, ...data } = buttonAttributes({ emphasis, size, case: labelCase });
  return (
    <AriaButton ref={ref} {...rest} {...data} className={cx(root, className)}>
      {({ isPending }) => (
        <>
          {isPending ? <span className={buttonSlots.spinner} aria-hidden="true" data-ds-spin="" /> : leadingIcon && <span className={buttonSlots.icon} aria-hidden="true">{leadingIcon}</span>}
          <span className={buttonSlots.label}>{children}</span>
          {trailingIcon && !isPending && <span className={buttonSlots.icon} aria-hidden="true">{trailingIcon}</span>}
        </>
      )}
    </AriaButton>
  );
}
