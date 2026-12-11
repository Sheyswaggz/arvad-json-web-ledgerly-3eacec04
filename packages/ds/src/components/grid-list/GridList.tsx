"use client";
import { createContext, useContext, type ReactNode, type Ref } from "react";
import {
  Checkbox,
  GridList as AriaGridList,
  GridListItem as AriaGridListItem,
  type GridListItemProps as AriaGridListItemProps,
  type GridListProps as AriaGridListProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { CheckIcon } from "../../icons/index.js";
import { Skeleton, type SkeletonWidth } from "../skeleton/Skeleton.js";
import { gridListAttributes, gridListCopy, gridListSlots, type GridListVariantProps } from "./variants.js";

const SelectLabel = createContext("Select");
/** Whether the list keeps a leading column on every row. */
const LeadingColumn = createContext(false);

export interface GridListProps<T extends object> extends Omit<AriaGridListProps<T>, "className" | "style">, GridListVariantProps {
  /** The selection checkboxes' accessible name. */
  selectLabel?: string;
  /** loading shows placeholder rows in the loaded rows' geometry until the rows arrive. */
  state?: "ready" | "loading";
  /** What is loading, read by screen readers. Default "Loading". */
  loadingLabel?: string;
  /** Placeholder rows while loading. Default 3. */
  loadingRows?: number;
  /** Placeholder rows start with an avatar, as rows of people do. */
  loadingAvatar?: boolean;
  /** Placeholder rows have a description line under the label. Default true. */
  loadingDescription?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const LABEL_WIDTHS: SkeletonWidth[] = ["long", "half", "long", "full", "half"];
const DETAIL_WIDTHS: SkeletonWidth[] = ["half", "short", "half"];

/** Rows to navigate, select and act on. Name it with aria-label or aria-labelledby. */
export function GridList<T extends object>({
  appearance,
  dividers,
  leadingColumn,
  selectLabel = "Select",
  state = "ready",
  loadingLabel = gridListCopy.loading,
  loadingRows = 3,
  loadingAvatar,
  loadingDescription = true,
  className,
  ref,
  ...rest
}: GridListProps<T>) {
  const { className: root, ...data } = gridListAttributes({ appearance, dividers, leadingColumn });
  const reserved = data["data-leading-column"] !== "none";
  if (state === "loading")
    // A plain group, not a grid: a grid without rows is invalid, and the rows are not there yet.
    return (
      <div
        ref={ref}
        role="group"
        aria-label={rest["aria-label"]}
        aria-labelledby={rest["aria-labelledby"]}
        aria-busy="true"
        {...data}
        className={cx(root, className)}
      >
        <span className="ds-visually-hidden">{loadingLabel}</span>
        {Array.from({ length: Math.max(1, loadingRows) }, (_, i) => (
          <div key={i} className={gridListSlots.item}>
            {(loadingAvatar || reserved) && (
              <span className={gridListSlots.leading}>
                {loadingAvatar && (
                  <span className={gridListSlots.placeholderAvatar}>
                    <Skeleton shape="fill" />
                  </span>
                )}
              </span>
            )}
            <span className={gridListSlots.content}>
              <span className={gridListSlots.text}>
                <Skeleton role="label.lg" lines={1} width={LABEL_WIDTHS[i % LABEL_WIDTHS.length]} />
                {loadingDescription && <Skeleton role="body.sm" lines={1} width={DETAIL_WIDTHS[i % DETAIL_WIDTHS.length]} />}
              </span>
            </span>
          </div>
        ))}
      </div>
    );
  return (
    <SelectLabel.Provider value={selectLabel}>
      <LeadingColumn.Provider value={reserved}>
        <AriaGridList ref={ref} {...rest} {...data} className={cx(root, className)} />
      </LeadingColumn.Provider>
    </SelectLabel.Provider>
  );
}

export interface GridListItemProps extends Omit<AriaGridListItemProps, "className" | "style" | "children"> {
  children: ReactNode;
  description?: ReactNode;
  /**
   * Quiet facts and status pills on the line under the label, after the description, so the label keeps
   * the row's width. At most two pills.
   */
  meta?: ReactNode;
  /** An avatar, icon, thumbnail or mark (an unread dot) before the text. In a list with leadingColumn, rows without one keep the column empty. */
  leading?: ReactNode;
  /** Buttons or a short value after the text. Status pills go in meta. */
  trailing?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** One row. */
export function GridListItem({ children, description, meta, leading, trailing, textValue, className, ref, ...rest }: GridListItemProps) {
  const selectLabel = useContext(SelectLabel);
  const reserved = useContext(LeadingColumn);
  const describe = description && <span className={gridListSlots.description}>{description}</span>;
  return (
    <AriaGridListItem
      ref={ref}
      textValue={textValue ?? (typeof children === "string" ? children : undefined)}
      {...rest}
      className={cx(gridListSlots.item, className)}
    >
      {({ selectionMode, selectionBehavior }) => (
        <>
          {selectionMode === "multiple" && selectionBehavior === "toggle" && (
            <Checkbox slot="selection" aria-label={selectLabel} className={gridListSlots.checkbox}>
              <span className={gridListSlots.check} aria-hidden="true">
                <CheckIcon />
              </span>
            </Checkbox>
          )}
          {(leading || reserved) && <span className={gridListSlots.leading}>{leading}</span>}
          <span className={gridListSlots.content}>
            <span className={gridListSlots.text}>
              <span className={gridListSlots.label}>{children}</span>
              {meta ? (
                <span className={gridListSlots.details}>
                  {describe}
                  <span className={gridListSlots.meta}>{meta}</span>
                </span>
              ) : (
                describe
              )}
            </span>
            {trailing && <span className={gridListSlots.trailing}>{trailing}</span>}
          </span>
        </>
      )}
    </AriaGridListItem>
  );
}
