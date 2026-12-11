"use client";
import type { Ref } from "react";
import { ProgressBar, type ProgressBarProps } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { progressRingAttributes, progressRingSlots, type ProgressRingVariantProps } from "./variants.js";

export interface ProgressRingProps extends Omit<ProgressBarProps, "className" | "style" | "children">, ProgressRingVariantProps {
  /** What is progressing; the ring has no visible label. */
  "aria-label": string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

// A circle of radius 15.9155 has a circumference of 100, so dash lengths are percentages.
const R = 15.9155;

/** Circular progress; exposes role="progressbar" with aria values. */
export function ProgressRing({ size, tone, className, ref, ...rest }: ProgressRingProps) {
  const { className: root, ...data } = progressRingAttributes({ size, tone });
  return (
    <ProgressBar ref={ref} {...rest} {...data} className={cx(root, className)}>
      {({ percentage, valueText, isIndeterminate }) => (
        <>
          <svg className={progressRingSlots.svg} viewBox="0 0 36 36" aria-hidden="true" focusable="false" data-ds-spin={isIndeterminate ? "" : undefined}>
            <circle className={progressRingSlots.track} cx="18" cy="18" r={R} />
            <circle
              className={progressRingSlots.arc}
              cx="18"
              cy="18"
              r={R}
              transform="rotate(-90 18 18)"
              strokeDasharray={`${isIndeterminate ? 25 : (percentage ?? 0)} 100`}
              opacity={!isIndeterminate && !percentage ? 0 : undefined}
            />
          </svg>
          {!isIndeterminate && (
            <span className={progressRingSlots.value} aria-hidden="true">
              {valueText}
            </span>
          )}
        </>
      )}
    </ProgressBar>
  );
}
