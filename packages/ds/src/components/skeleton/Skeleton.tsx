"use client";
import { useEffect, useState, type HTMLAttributes, type Ref } from "react";
import { cx } from "../../lib/cx.js";
import { createDelayedFlag, loadingDelay } from "../../lib/delay.js";
import type { TextRole } from "../text/variants.js";
import {
  skeletonAttributes,
  skeletonSlots,
  type SkeletonVariantProps,
} from "./variants.js";

/** A text line's length as a share of its row. */
export type SkeletonWidth = "full" | "long" | "half" | "short";

export interface SkeletonProps
  extends
    Omit<
      HTMLAttributes<HTMLSpanElement>,
      "className" | "style" | "children" | "role"
    >,
    SkeletonVariantProps {
  /** Lines for the text shape. Default 3. */
  lines?: number;
  /** The type role the text will have: each line takes that role's line height. Default body.md. */
  role?: TextRole;
  /** Each line's length; the last of several lines is half unless this is shorter. Default full. */
  width?: SkeletonWidth;
  /** Milliseconds before the placeholder shows; its room is kept meanwhile. Default the page-wide wait (LOADING_DELAY_MS unless setLoadingDelay changed it); 0 shows at once. */
  delay?: number;
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}

const slotKey = (prefix: "row" | "line", role: TextRole) =>
  `${prefix}${role
    .split(".")
    .map((p) => p[0]!.toUpperCase() + p.slice(1))
    .join("")}` as keyof typeof skeletonSlots;

const WIDTH = {
  full: undefined,
  long: skeletonSlots.lineLong,
  half: skeletonSlots.lineHalf,
  short: skeletonSlots.lineShort,
} as const;

/**
 * Whether a loading placeholder should show: true only once `isLoading` has held for `delay` ms, false at
 * once when it ends, so loads faster than the delay never flash a skeleton.
 */
export function useLoadingDelay(
  isLoading: boolean,
  delay: number = loadingDelay(),
): boolean {
  const [shown, setShown] = useState(isLoading && delay <= 0);
  useEffect(() => {
    if (!isLoading) {
      setShown(false);
      return;
    }
    const flag = createDelayedFlag(delay, setShown);
    flag.set(true);
    return () => flag.dispose();
  }, [isLoading, delay]);
  return shown;
}

/** A loading placeholder, hidden from assistive technology. Mark the region aria-busy and name what is loading. */
export function Skeleton({
  shape,
  animation,
  lines = 3,
  role = "body.md",
  width = "full",
  delay = loadingDelay(),
  className,
  ref,
  ...rest
}: SkeletonProps) {
  const { className: root, ...data } = skeletonAttributes({ shape, animation });
  const shown = useLoadingDelay(true, delay);
  const isText = data["data-shape"] === "text";
  const count = Math.max(1, lines);
  return (
    <span
      ref={ref}
      {...rest}
      {...data}
      data-pending={shown ? undefined : ""}
      aria-hidden="true"
      className={cx(root, className)}
    >
      {isText &&
        Array.from({ length: count }, (_, i) => {
          const last = count > 1 && i === count - 1;
          return (
            <span
              key={i}
              className={cx(
                skeletonSlots.row,
                skeletonSlots[slotKey("row", role)],
              )}
            >
              {"\u200b"}
              <span
                className={cx(
                  skeletonSlots.line,
                  skeletonSlots[slotKey("line", role)],
                  last && width !== "short"
                    ? skeletonSlots.lastLine
                    : WIDTH[width],
                )}
              />
            </span>
          );
        })}
    </span>
  );
}
