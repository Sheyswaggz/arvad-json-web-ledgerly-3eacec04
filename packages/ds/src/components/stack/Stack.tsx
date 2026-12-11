import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { stackAttributes, type StackVariantProps } from "./variants.js";

/** Elements a Stack may render; lists keep their semantics, the list markers are removed. */
export type StackElement = "div" | "main" | "section" | "article" | "aside" | "header" | "footer" | "nav" | "ul" | "ol" | "li" | "span";

export interface StackProps extends Omit<HTMLAttributes<HTMLElement>, "className" | "style" | "children">, StackVariantProps {
  as?: StackElement;
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** One-dimensional layout with a token gap. Server-safe. */
export function Stack({ as = "div", direction, gap, align, justify, wrap, children, className, ref, ...rest }: StackProps) {
  const { className: root, ...data } = stackAttributes({ direction, gap, align, justify, wrap });
  const Element = as as "div";
  return (
    <Element ref={ref as Ref<HTMLDivElement>} {...rest} {...data} className={cx(root, className)}>
      {children}
    </Element>
  );
}
