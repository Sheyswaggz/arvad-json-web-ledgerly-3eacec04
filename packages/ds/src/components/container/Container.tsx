import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { containerAttributes, type ContainerVariantProps } from "./variants.js";

export type ContainerElement = "div" | "main" | "section" | "header" | "footer" | "article";

export interface ContainerProps extends Omit<HTMLAttributes<HTMLElement>, "className" | "style" | "children">, ContainerVariantProps {
  as?: ContainerElement;
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** Page content inside the page margins. Server-safe. */
export function Container({ as = "div", width, margin, spacing, children, className, ref, ...rest }: ContainerProps) {
  const { className: root, ...data } = containerAttributes({ width, margin, spacing });
  const Element = as as "div";
  return (
    <Element ref={ref as Ref<HTMLDivElement>} {...rest} {...data} className={cx(root, className)}>
      {children}
    </Element>
  );
}
