import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { gridItemAttributes, type GridItemVariantProps } from "./variants.js";

export type GridItemElement = "div" | "section" | "article" | "aside" | "li";

export interface GridItemProps
  extends
    Omit<HTMLAttributes<HTMLElement>, "className" | "style" | "children">,
    GridItemVariantProps {
  /** li inside a Grid rendered as ul or ol. */
  as?: GridItemElement;
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/**
 * One cell of a twelve-column Grid (columns "1/12") spanning `span` columns from 600 px up, or `spanMedium`
 * columns from 600 to 1024 px; the whole row below 600 px. Server-safe.
 */
export function GridItem({
  as = "div",
  span,
  spanMedium,
  children,
  className,
  ref,
  ...rest
}: GridItemProps) {
  const { className: root, ...data } = gridItemAttributes({ span, spanMedium });
  const Element = as as "div";
  return (
    <Element
      ref={ref as Ref<HTMLDivElement>}
      {...rest}
      {...data}
      className={cx(root, className)}
    >
      {children}
    </Element>
  );
}
