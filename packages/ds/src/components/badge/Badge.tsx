import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { badgeAttributes, type BadgeVariantProps } from "./variants.js";

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, "className" | "style" | "children">, BadgeVariantProps {
  /** A number for count badges; shown as max+ above max. */
  count?: number;
  /** Counts above this show as max+. Default 99. */
  max?: number;
  /** The visible text of a label badge. */
  children?: ReactNode;
  /** What the badge means to a screen reader, e.g. "3 unread messages". Dots without a label are decorative. */
  label?: string;
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}

/** A count, a status label or a dot. Server-safe. */
export function Badge({ kind, tone, emphasis, count, max = 99, label, children, className, ref, ...rest }: BadgeProps) {
  const { className: root, ...data } = badgeAttributes({ kind, tone, emphasis });
  const isDot = data["data-kind"] === "dot";
  const visible = isDot ? null : count !== undefined ? (count > max ? `${max}+` : String(count)) : children;
  return (
    <span ref={ref} {...rest} {...data} aria-hidden={isDot && !label ? true : undefined} className={cx(root, className)}>
      {label ? (
        <>
          {visible !== null && <span aria-hidden="true">{visible}</span>}
          <span className="ds-visually-hidden">{label}</span>
        </>
      ) : (
        visible
      )}
    </span>
  );
}
