"use client";
import type { Ref } from "react";
import {
  Breadcrumb,
  Breadcrumbs as AriaBreadcrumbs,
  Link,
  type LinkProps,
} from "react-aria-components";
import { ChevronRightIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { breadcrumbsAttributes,
  breadcrumbsCopy, breadcrumbsSlots } from "./variants.js";

export interface BreadcrumbItem {
  id?: string;
  label: string;
  /** The level's URL; the last item is the current page and needs none. */
  href?: string;
  /** Client-side routing options passed to the router (see React Aria's RouterProvider). */
  routerOptions?: LinkProps["routerOptions"];
}

export interface BreadcrumbsProps {
  /** Top level first; the last item is the current page. */
  items: BreadcrumbItem[];
  /** The nav landmark's name. */
  label?: string;
  /**
   * hidden: the current page's item is read by screen readers but not drawn, where the page's h1 right below
   * names it (a detail page). The trail then ends with the parent and its separator. Default shown.
   */
  current?: "shown" | "hidden";
  className?: string;
  ref?: Ref<HTMLElement>;
}


/** A nav landmark of links to each level, ending in the current page (aria-current="page"). */
export function Breadcrumbs({
  items,
  label = breadcrumbsCopy.label,
  current = "shown",
  className,
  ref,
}: BreadcrumbsProps) {
  const { className: root, ...data } = breadcrumbsAttributes({});
  return (
    <nav ref={ref} aria-label={label} {...data} className={cx(root, className)}>
      <span className={breadcrumbsSlots.strut} aria-hidden="true">
        {"\u200b"}
      </span>
      <AriaBreadcrumbs className={breadcrumbsSlots.list}>
        {items.map((item, i) => (
          <Breadcrumb
            key={item.id ?? `${i}-${item.label}`}
            id={item.id ?? String(i)}
            className={cx(breadcrumbsSlots.item, current === "hidden" && i === items.length - 1 && "ds-visually-hidden")}
          >
            {({ isCurrent }) => (
              <>
                <Link
                  href={isCurrent ? undefined : item.href}
                  routerOptions={item.routerOptions}
                  className={breadcrumbsSlots.link}
                >
                  {item.label}
                </Link>
                {!isCurrent && (
                  <span
                    className={breadcrumbsSlots.separator}
                    aria-hidden="true"
                  >
                    <ChevronRightIcon />
                  </span>
                )}
              </>
            )}
          </Breadcrumb>
        ))}
      </AriaBreadcrumbs>
    </nav>
  );
}

