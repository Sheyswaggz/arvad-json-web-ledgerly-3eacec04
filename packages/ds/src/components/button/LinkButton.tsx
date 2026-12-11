"use client";
import type { ReactNode, Ref } from "react";
import {
  Link as AriaLink,
  type LinkProps as AriaLinkProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import {
  buttonAttributes,
  buttonSlots,
  type ButtonVariantProps,
} from "./variants.js";

export interface LinkButtonProps
  extends
    Omit<AriaLinkProps, "className" | "style" | "children" | "href">,
    ButtonVariantProps {
  /** Where the call to action goes. */
  href: string;
  children?: ReactNode;
  /** An icon before the label (decorative; the label names the link). */
  leadingIcon?: ReactNode;
  /** An icon after the label. */
  trailingIcon?: ReactNode;
  className?: string;
  ref?: Ref<HTMLAnchorElement>;
}

/** A call to action that navigates: a link that looks like a Button, with the same variants. */
export function LinkButton({
  emphasis,
  size,
  case: labelCase,
  leadingIcon,
  trailingIcon,
  children,
  className,
  ref,
  ...rest
}: LinkButtonProps) {
  const { className: root, ...data } = buttonAttributes({
    emphasis,
    size,
    case: labelCase,
  });
  return (
    <AriaLink ref={ref} {...rest} {...data} className={cx(root, className)}>
      {leadingIcon && (
        <span className={buttonSlots.icon} aria-hidden="true">
          {leadingIcon}
        </span>
      )}
      <span className={buttonSlots.label}>{children}</span>
      {trailingIcon && (
        <span className={buttonSlots.icon} aria-hidden="true">
          {trailingIcon}
        </span>
      )}
    </AriaLink>
  );
}
