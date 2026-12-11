"use client";
import type { ReactNode, Ref } from "react";
import { Link as AriaLink, VisuallyHidden, type LinkProps as AriaLinkProps } from "react-aria-components";
import { ExternalLinkIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { linkAttributes, linkSlots, type LinkVariantProps } from "./variants.js";

export interface LinkProps extends Omit<AriaLinkProps, "className" | "style" | "children">, LinkVariantProps {
  children: ReactNode;
  /** Opens in a new tab with rel="noopener noreferrer", shows the external icon and says so to screen readers. */
  isExternal?: boolean;
  /** Overrides the "(opens in a new tab)" text. */
  externalText?: string;
  className?: string;
  ref?: Ref<HTMLAnchorElement>;
}

const COPY = { external: "(opens in a new tab)" } as const;

/** Navigates to another page or place. */
export function Link({ decoration, context, isExternal, externalText, children, className, ref, ...rest }: LinkProps) {
  const { className: root, ...data } = linkAttributes({ decoration, context });
  const external = isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <AriaLink ref={ref} {...external} {...rest} {...data} className={cx(root, className)}>
      {children}
      {isExternal && (
        <>
          <span className={linkSlots.icon} aria-hidden="true">
            <ExternalLinkIcon />
          </span>
          <VisuallyHidden>{` ${externalText ?? COPY.external}`}</VisuallyHidden>
        </>
      )}
    </AriaLink>
  );
}
