"use client";
import type { ReactNode, Ref } from "react";
import { Link, type LinkProps } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import {
  navLinkAttributes,
  navLinkSlots,
  type NavLinkVariantProps,
} from "./variants.js";

export interface NavLinkProps
  extends
    Omit<LinkProps, "className" | "style" | "children">,
    NavLinkVariantProps {
  children: ReactNode;
  /** A decorative icon before the label. */
  icon?: ReactNode;
  /** Content at the link's end, after the label (a count). It is part of the link's name. */
  trailing?: ReactNode;
  /** This link is the page being viewed: sets aria-current="page" and the indicator. */
  isCurrent?: boolean;
  className?: string;
  ref?: Ref<HTMLAnchorElement>;
}

/** A link in site or app navigation. See GUIDE.md. */
export function NavLink({
  indicator,
  size,
  icon,
  trailing,
  isCurrent,
  children,
  className,
  ref,
  ...rest
}: NavLinkProps) {
  const { className: root, ...data } = navLinkAttributes({ indicator, size });
  return (
    <Link
      ref={ref}
      aria-current={isCurrent ? "page" : undefined}
      {...rest}
      {...data}
      className={cx(root, className)}
    >
      {icon && (
        <span className={navLinkSlots.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      <span className={navLinkSlots.label}>{children}</span>
      {trailing && <span className={navLinkSlots.trailing}>{trailing}</span>}
    </Link>
  );
}
