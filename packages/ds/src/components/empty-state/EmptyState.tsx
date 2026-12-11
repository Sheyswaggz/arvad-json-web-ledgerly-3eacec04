import type { HTMLAttributes, ReactNode, Ref } from "react";
import { InboxIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import {
  emptyStateAttributes,
  emptyStateDefaults,
  emptyStateSlots,
  type EmptyStateVariantProps,
} from "./variants.js";

export interface EmptyStateProps
  extends
    Omit<
      HTMLAttributes<HTMLElement>,
      "className" | "style" | "children" | "title"
    >,
    Omit<EmptyStateVariantProps, "art"> {
  /** What is missing, as a statement: "No saved courses yet". */
  title: ReactNode;
  /** Why, and what to do. */
  children?: ReactNode;
  /** The actions that fill the region; usually one Button. */
  actions?: ReactNode;
  /** The illustration (an <img> or <svg> with its own alt text) when the system draws empty states with illustrations. */
  illustration?: ReactNode;
  /** The icon in the disc, when the system draws icons or no illustration is given. */
  icon?: ReactNode;
  /** The heading level of the title; pick the level that fits the page outline. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** What a region shows when it has nothing yet. See GUIDE.md. */
export function EmptyState({
  size,
  title,
  children,
  actions,
  illustration,
  icon,
  headingLevel = 2,
  className,
  ref,
  ...rest
}: EmptyStateProps) {
  const { className: root, ...data } = emptyStateAttributes({ size });
  const art = emptyStateDefaults.art as string;
  const Heading = `h${headingLevel}` as const;
  return (
    <section ref={ref} {...rest} {...data} className={cx(root, className)}>
      {art !== "none" && (
        <div className={emptyStateSlots.art}>
          {art === "illustration" && illustration ? (
            <div className={emptyStateSlots.illustration}>{illustration}</div>
          ) : (
            <span className={emptyStateSlots.icon} aria-hidden="true">
              {icon ?? <InboxIcon />}
            </span>
          )}
        </div>
      )}
      <Heading className={emptyStateSlots.title}>{title}</Heading>
      {children && <p className={emptyStateSlots.body}>{children}</p>}
      {actions && <div className={emptyStateSlots.actions}>{actions}</div>}
    </section>
  );
}
