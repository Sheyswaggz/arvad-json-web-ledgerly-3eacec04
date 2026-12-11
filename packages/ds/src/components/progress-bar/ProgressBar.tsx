"use client";
import type { ReactNode, Ref } from "react";
import { ProgressBar as AriaProgressBar, Label, type ProgressBarProps as AriaProgressBarProps } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { progressBarAttributes, progressBarSlots, type ProgressBarVariantProps } from "./variants.js";

interface ProgressBarBaseProps extends Omit<AriaProgressBarProps, "className" | "style" | "children">, ProgressBarVariantProps {
  /** Show the value text (React Aria's valueText, e.g. "62%"). Default true. */
  showValue?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** A progressbar needs an accessible name: a visible label, or aria-label / aria-labelledby when there is none. */
export type ProgressBarAccessibleName =
  | { /** The visible label. */ label: Exclude<ReactNode, null | undefined | boolean>; "aria-label"?: string }
  | { label?: undefined; "aria-label": string }
  | { label?: undefined; "aria-labelledby": string };

export type ProgressBarProps = ProgressBarBaseProps & ProgressBarAccessibleName;

/** Progress toward completion; exposes role="progressbar" with aria values. */
export function ProgressBar({ label, showValue = true, size, tone, className, ref, ...rest }: ProgressBarProps) {
  const { className: root, ...data } = progressBarAttributes({ size, tone });
  return (
    <AriaProgressBar ref={ref} {...rest} {...data} className={cx(root, className)}>
      {({ percentage, valueText, isIndeterminate }) => (
        <>
          {(label || (showValue && !isIndeterminate)) && (
            <span className={progressBarSlots.header}>
              {label && <Label elementType="span" className={progressBarSlots.label}>{label}</Label>}
              {showValue && !isIndeterminate && <span className={progressBarSlots.value}>{valueText}</span>}
            </span>
          )}
          <svg className={progressBarSlots.track} aria-hidden="true" focusable="false" preserveAspectRatio="none">
            <rect
              className={cx(progressBarSlots.fill, isIndeterminate && progressBarSlots.fillIndeterminate)}
              height="100%"
              width={isIndeterminate ? "100%" : `${percentage ?? 0}%`}
            />
          </svg>
        </>
      )}
    </AriaProgressBar>
  );
}
