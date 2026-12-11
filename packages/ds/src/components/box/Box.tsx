import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { boxAttributes, type BoxVariantProps } from "./variants.js";

export type BoxElement = "div" | "section" | "article" | "aside" | "header" | "footer" | "span";

export interface BoxProps extends Omit<HTMLAttributes<HTMLElement>, "className" | "style" | "children">, BoxVariantProps {
  as?: BoxElement;
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** A neutral container that keeps the colour context it sits in. Server-safe. See GUIDE.md. */
export function Box({ as = "div", padding, border, corner, background, children, className, ref, ...rest }: BoxProps) {
  const { className: root, ...data } = boxAttributes({ padding, border, corner, background });
  const Element = as as "div";
  return (
    <Element ref={ref as Ref<HTMLDivElement>} {...rest} {...data} className={cx(root, className)}>
      {children}
    </Element>
  );
}
