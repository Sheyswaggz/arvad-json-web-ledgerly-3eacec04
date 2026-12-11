import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { surfaceAttributes, type SurfaceVariantProps } from "./variants.js";

export type SurfaceElement = "div" | "section" | "article" | "aside" | "header" | "footer";

export interface SurfaceProps extends Omit<HTMLAttributes<HTMLElement>, "className" | "style" | "children">, SurfaceVariantProps {
  as?: SurfaceElement;
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** A region in another colour context; writes data-surface. Server-safe. */
export function Surface({ as = "div", surface, padding, corner, children, className, ref, ...rest }: SurfaceProps) {
  const { className: root, ...data } = surfaceAttributes({ surface, padding, corner });
  const Element = as as "div";
  return (
    <Element ref={ref as Ref<HTMLDivElement>} {...rest} {...data} className={cx(root, className)}>
      {children}
    </Element>
  );
}
