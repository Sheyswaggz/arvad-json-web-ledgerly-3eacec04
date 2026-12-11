"use client";
import type { ReactNode, Ref } from "react";
import { Link } from "react-aria-components";
import { ChevronLeftIcon, ChevronRightIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import {
  paginationAttributes,
  paginationCopy,
  paginationSlots,
  type PaginationVariantProps,
} from "./variants.js";

export interface PaginationProps extends PaginationVariantProps {
  /** The current page, from 1. */
  page: number;
  pageCount: number;
  /** Each page's URL. Prefer links, so pages can be shared and the back button works. */
  hrefFor?: (page: number) => string;
  /** Called with the new page when a page is chosen (with or without hrefFor). */
  onPageChange?: (page: number) => void;
  /** Pages shown on each side of the current one. */
  siblings?: number;
  /** The nav landmark's name. */
  label?: string;
  previousLabel?: string;
  nextLabel?: string;
  /** A page's accessible name. */
  pageLabel?: (page: number) => string;
  /** The current page's accessible name. */
  currentLabel?: (page: number) => string;
  /** Show a page state statically in documentation: { 4: "hovered" }. */
  dsStates?: Record<number, string>;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** The page numbers to show, with "gap" where pages are skipped. */
function pagesFor(
  page: number,
  count: number,
  siblings: number,
): (number | "gap")[] {
  const out: (number | "gap")[] = [1];
  const from = Math.max(2, page - siblings);
  const to = Math.min(count - 1, page + siblings);
  if (from > 2) out.push(from === 3 ? 2 : "gap");
  for (let p = from; p <= to; p++) out.push(p);
  if (to < count - 1) out.push(to === count - 2 ? count - 1 : "gap");
  if (count > 1) out.push(count);
  return out;
}

const fill = (template: string, page: number) =>
  template.replace("{page}", String(page));

/** A nav landmark of page links; the current page has aria-current="page". See GUIDE.md. */
export function Pagination({
  page,
  pageCount,
  hrefFor,
  onPageChange,
  siblings = 1,
  labels,
  label = paginationCopy.label,
  previousLabel = paginationCopy.previous,
  nextLabel = paginationCopy.next,
  pageLabel = (p) => fill(paginationCopy.page, p),
  currentLabel = (p) => fill(paginationCopy.current, p),
  dsStates,
  className,
  ref,
}: PaginationProps) {
  const { className: root, ...data } = paginationAttributes({ labels });
  const step = (
    to: number,
    name: string,
    icon: ReactNode,
    iconFirst: boolean,
  ) => {
    const off = to < 1 || to > pageCount;
    const glyph = (
      <span className={paginationSlots.icon} aria-hidden="true">
        {icon}
      </span>
    );
    return (
      <li className={paginationSlots.item}>
        <Link
          href={off ? undefined : hrefFor?.(to)}
          isDisabled={off}
          aria-label={name}
          onPress={() => !off && onPageChange?.(to)}
          className={paginationSlots.page}
        >
          {iconFirst && glyph}
          <span className={paginationSlots.stepLabel} aria-hidden="true">
            {name}
          </span>
          {!iconFirst && glyph}
        </Link>
      </li>
    );
  };
  return (
    <nav ref={ref} aria-label={label} {...data} className={cx(root, className)}>
      <ul className={paginationSlots.list}>
        {step(page - 1, previousLabel, <ChevronLeftIcon />, true)}
        {pagesFor(page, pageCount, siblings).map((p, i) =>
          p === "gap" ? (
            <li
              key={`gap-${i}`}
              className={paginationSlots.item}
              aria-hidden="true"
            >
              <span className={paginationSlots.ellipsis}>…</span>
            </li>
          ) : (
            <li key={p} className={paginationSlots.item}>
              <Link
                href={hrefFor?.(p)}
                aria-current={p === page ? "page" : undefined}
                aria-label={p === page ? currentLabel(p) : pageLabel(p)}
                onPress={() => p !== page && onPageChange?.(p)}
                data-ds-state={dsStates?.[p]}
                className={paginationSlots.page}
              >
                {p}
              </Link>
            </li>
          ),
        )}
        {step(page + 1, nextLabel, <ChevronRightIcon />, false)}
      </ul>
    </nav>
  );
}
