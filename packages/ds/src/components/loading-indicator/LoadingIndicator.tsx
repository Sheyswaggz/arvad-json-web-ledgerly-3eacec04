"use client";
import type { Ref } from "react";
import { Label, ProgressBar, type ProgressBarProps } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import {
  loadingIndicatorAttributes,
  loadingIndicatorCopy,
  loadingIndicatorSlots,
  type LoadingIndicatorVariantProps,
} from "./variants.js";

export interface LoadingIndicatorProps
  extends
    Omit<
      ProgressBarProps,
      | "className"
      | "style"
      | "children"
      | "isIndeterminate"
      | "value"
      | "aria-label"
    >,
    LoadingIndicatorVariantProps {
  /** What is loading, such as "Loading your courses". Always announced; shown unless `hideLabel`. */
  label?: string;
  /** Keep the label for assistive technology only (inside a button or a dense cell). */
  hideLabel?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** An indeterminate spinner with an accessible name. See GUIDE.md. */
export function LoadingIndicator({
  size,
  layout,
  label = loadingIndicatorCopy.label,
  hideLabel,
  className,
  ref,
  ...rest
}: LoadingIndicatorProps) {
  const { className: root, ...data } = loadingIndicatorAttributes({
    size,
    layout,
  });
  return (
    <ProgressBar
      ref={ref}
      isIndeterminate
      aria-label={hideLabel ? label : undefined}
      {...rest}
      {...data}
      className={cx(root, className)}
    >
      <span
        className={loadingIndicatorSlots.spinner}
        aria-hidden="true"
        data-ds-spin=""
      />
      {!hideLabel && (
        <Label className={loadingIndicatorSlots.label}>{label}</Label>
      )}
    </ProgressBar>
  );
}
