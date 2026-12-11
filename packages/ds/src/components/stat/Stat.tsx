import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { ArrowDownIcon, ArrowUpIcon, MinusIcon } from "../../icons/index.js";
import { Skeleton } from "../skeleton/Skeleton.js";
import { statAttributes, statCopy, statSlots, type StatVariantProps } from "./variants.js";

export interface StatDelta {
  /** The size of the change without its sign, e.g. "12.4%" or "$1,200". */
  value: string;
  direction: "up" | "down" | "flat";
  /** Whether the change is good. Default: up is positive, down is negative. */
  sentiment?: "positive" | "negative" | "neutral";
  /** What the change compares with, e.g. "vs last month". */
  comparison?: ReactNode;
}

export interface StatProps extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "style" | "children">, Omit<StatVariantProps, "trend"> {
  label: ReactNode;
  /** The figure; required unless loading. */
  value?: ReactNode;
  delta?: StatDelta;
  description?: ReactNode;
  /** Words for the direction, read by screen readers before the change. */
  directionLabels?: { up: string; down: string; flat: string };
  /** loading keeps the label and shows skeletons for the value and the change. */
  state?: "ready" | "loading";
  /** Whether a change will show once loaded, so the loading tile holds its line or leaves it out. Default true. */
  loadingDelta?: boolean;
  /** What screen readers hear while loading. Default "Loading figure". */
  loadingLabel?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const SIGN = { up: "+", down: "−", flat: "" } as const;
const SENTIMENT = { up: "positive", down: "negative", flat: "neutral" } as const;
/** The value's type role at each size, so its skeleton takes the figure's line height. */
const VALUE_ROLE = { sm: "title.lg", md: "headline.lg", lg: "display.sm" } as const;

/** A key figure, its label and its change. Server-safe. */
export function Stat({
  label,
  value,
  delta,
  description,
  directionLabels = { up: "Up", down: "Down", flat: "No change" },
  state = "ready",
  loadingLabel = statCopy.loading,
  loadingDelta = true,
  size,
  align,
  className,
  ref,
  ...rest
}: StatProps) {
  const trend = delta ? (delta.sentiment ?? SENTIMENT[delta.direction]) : undefined;
  const { className: root, ...data } = statAttributes({ size, align, trend });
  const Icon = delta?.direction === "up" ? ArrowUpIcon : delta?.direction === "down" ? ArrowDownIcon : MinusIcon;
  if (state === "loading")
    return (
      <div ref={ref} role="group" {...rest} {...data} aria-busy="true" className={cx(root, className)}>
        <span className={statSlots.label}>{label}</span>
        <span className="ds-visually-hidden">{loadingLabel}</span>
        <span className={statSlots.placeholder}>
          <Skeleton lines={1} role={VALUE_ROLE[data["data-size"] as keyof typeof VALUE_ROLE] ?? "headline.lg"} />
        </span>
        {loadingDelta && (
          <span className={statSlots.placeholder}>
            <Skeleton lines={1} role="label.md" width="half" />
          </span>
        )}
        {description && <span className={statSlots.description}>{description}</span>}
      </div>
    );
  return (
    <div ref={ref} role="group" {...rest} {...data} className={cx(root, className)}>
      <span className={statSlots.label}>{label}</span>
      <span className={statSlots.value}>{value}</span>
      {delta && (
        <span className={statSlots.delta}>
          <span className={statSlots.deltaIcon} aria-hidden="true">
            <Icon />
          </span>
          <span aria-hidden="true">{`${SIGN[delta.direction]}${delta.value}`}</span>
          <span className="ds-visually-hidden">{`${directionLabels[delta.direction]} ${delta.value}`}</span>
          {delta.comparison && <span className={statSlots.comparison}>{delta.comparison}</span>}
        </span>
      )}
      {description && <span className={statSlots.description}>{description}</span>}
    </div>
  );
}
