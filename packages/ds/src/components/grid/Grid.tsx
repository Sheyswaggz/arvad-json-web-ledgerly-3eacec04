import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { gridAttributes, type GridVariantProps } from "./variants.js";

export type GridElement = "div" | "section" | "ul" | "ol";

export interface GridProps extends Omit<HTMLAttributes<HTMLElement>, "className" | "style" | "children">, GridVariantProps {
  as?: GridElement;
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** Equal columns with a token gap; a responsive count such as "1/2/3" reflows at the breakpoints. Server-safe. */
export function Grid({ as = "div", columns, gap, align, children, className, ref, ...rest }: GridProps) {
  const { className: root, ...data } = gridAttributes({ columns, gap, align });
  const Element = as as "div";
  return (
    <Element ref={ref as Ref<HTMLDivElement>} {...rest} {...data} className={cx(root, className)}>
      {children}
    </Element>
  );
}
