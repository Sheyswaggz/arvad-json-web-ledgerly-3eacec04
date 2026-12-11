"use client";
import type { ReactNode, Ref } from "react";
import { Meter as AriaMeter, Label, type MeterProps as AriaMeterProps } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { Skeleton } from "../skeleton/Skeleton.js";
import { meterAttributes, meterCopy, meterSlots, type MeterVariantProps } from "./variants.js";

interface MeterBaseProps extends Omit<AriaMeterProps, "className" | "style" | "children">, MeterVariantProps {
  /** Show the value text (React Aria's valueText, or your own through valueLabel). Default true. */
  showValue?: boolean;
  /** loading keeps the label and shows the value and the track as placeholders until the amount is fetched. */
  state?: "ready" | "loading";
  /** What is loading, read by screen readers after the label. Default "Loading". */
  loadingLabel?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** A meter needs an accessible name: a visible label, or aria-label / aria-labelledby when there is none. */
export type MeterAccessibleName =
  | { /** The visible label. */ label: Exclude<ReactNode, null | undefined | boolean>; "aria-label"?: string }
  | { label?: undefined; "aria-label": string }
  | { label?: undefined; "aria-labelledby": string };

export type MeterProps = MeterBaseProps & MeterAccessibleName;

/** A measured amount in a range; exposes role="meter" with aria values. */
export function Meter({ label, showValue = true, size, tone, state = "ready", loadingLabel = meterCopy.loading, className, ref, ...rest }: MeterProps) {
  const { className: root, ...data } = meterAttributes({ size, tone });
  if (state === "loading")
    // No meter role until there is a value to expose.
    return (
      <div ref={ref} aria-busy="true" {...data} className={cx(root, className)}>
        {(label || showValue) && (
          <span className={meterSlots.header}>
            {label && <span className={meterSlots.label}>{label}</span>}
            {showValue && (
              <span className={meterSlots.valuePlaceholder}>
                <Skeleton role="label.md" lines={1} />
              </span>
            )}
          </span>
        )}
        <span className="ds-visually-hidden">{label ? loadingLabel : `${rest["aria-label"] ?? ""} ${loadingLabel}`.trim()}</span>
        <span className={meterSlots.track} aria-hidden="true">
          <Skeleton shape="fill" />
        </span>
      </div>
    );
  return (
    <AriaMeter ref={ref} {...rest} {...data} className={cx(root, className)}>
      {({ percentage, valueText }) => (
        <>
          {(label || showValue) && (
            <span className={meterSlots.header}>
              {label && <Label elementType="span" className={meterSlots.label}>{label}</Label>}
              {showValue && <span className={meterSlots.value}>{valueText}</span>}
            </span>
          )}
          <svg className={meterSlots.track} aria-hidden="true" focusable="false" preserveAspectRatio="none">
            <rect className={meterSlots.fill} height="100%" width={`${percentage}%`} />
          </svg>
        </>
      )}
    </AriaMeter>
  );
}
