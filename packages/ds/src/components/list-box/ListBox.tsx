"use client";
import { createContext, useContext, type ReactNode, type Ref } from "react";
import {
  ListBox as AriaListBox,
  ListBoxItem as AriaListBoxItem,
  Text,
  type ListBoxItemProps as AriaListBoxItemProps,
  type ListBoxProps as AriaListBoxProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { CheckIcon } from "../../icons/index.js";
import { Skeleton, type SkeletonWidth } from "../skeleton/Skeleton.js";
import { listBoxAttributes, listBoxCopy, listBoxSlots, type ListBoxVariantProps } from "./variants.js";

export interface ListBoxProps<T extends object> extends Omit<AriaListBoxProps<T>, "className" | "style">, ListBoxVariantProps {
  /** loading shows placeholder options in the loaded options' geometry while fetched options arrive. */
  state?: "ready" | "loading";
  /** What is loading, read by screen readers. Default "Loading options". */
  loadingLabel?: string;
  /** Placeholder options while loading. Default 3. */
  loadingRows?: number;
  /** Placeholder options start with an icon. */
  loadingIcon?: boolean;
  /** Placeholder options have a description line. */
  loadingDescription?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const LABEL_WIDTHS: SkeletonWidth[] = ["long", "half", "long", "full", "half"];
/** Whether the list keeps a leading column on every option. */
const LeadingColumn = createContext(false);

/** A list of options to select from. Name it with aria-label or aria-labelledby. */
export function ListBox<T extends object>({
  selection,
  leadingColumn,
  state = "ready",
  loadingLabel = listBoxCopy.loading,
  loadingRows = 3,
  loadingIcon,
  loadingDescription,
  className,
  ref,
  ...rest
}: ListBoxProps<T>) {
  const { className: root, ...data } = listBoxAttributes({ selection, leadingColumn });
  const reserved = data["data-leading-column"] !== "none";
  if (state === "loading")
    // A plain group, not a listbox: a listbox without options is invalid, and the options are not there yet.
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
          <div key={i} className={listBoxSlots.item}>
            {(loadingIcon || reserved) && <span className={listBoxSlots.icon}>{loadingIcon && <Skeleton shape="fill" />}</span>}
            <span className={listBoxSlots.text}>
              <Skeleton role="label.lg" lines={1} width={LABEL_WIDTHS[i % LABEL_WIDTHS.length]} />
              {loadingDescription && <Skeleton role="body.sm" lines={1} width="half" />}
            </span>
          </div>
        ))}
      </div>
    );
  return (
    <LeadingColumn.Provider value={reserved}>
      <AriaListBox ref={ref} {...rest} {...data} className={cx(root, className)} />
    </LeadingColumn.Provider>
  );
}

export interface ListBoxItemProps extends Omit<AriaListBoxItemProps, "className" | "style" | "children"> {
  children: ReactNode;
  description?: ReactNode;
  /** A leading icon or mark (decorative). In a list with leadingColumn, options without one keep the column empty. */
  icon?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** One option. */
export function ListBoxItem({ children, description, icon, textValue, className, ref, ...rest }: ListBoxItemProps) {
  const reserved = useContext(LeadingColumn);
  return (
    <AriaListBoxItem
      ref={ref}
      textValue={textValue ?? (typeof children === "string" ? children : undefined)}
      {...rest}
      className={cx(listBoxSlots.item, className)}
    >
      {(icon || reserved) && (
        <span className={listBoxSlots.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      <span className={listBoxSlots.text}>
        <Text slot="label" className={listBoxSlots.label}>
          {children}
        </Text>
        {description && (
          <Text slot="description" className={listBoxSlots.description}>
            {description}
          </Text>
        )}
      </span>
      <span className={listBoxSlots.check} aria-hidden="true">
        <CheckIcon />
      </span>
    </AriaListBoxItem>
  );
}
