import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { headingAttributes, type HeadingVariantProps } from "./variants.js";

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface HeadingProps extends Omit<HTMLAttributes<HTMLHeadingElement>, "className" | "style" | "children" | "role">, HeadingVariantProps {
  /** The level in the document outline. Required, and independent of role. */
  level: HeadingLevel;
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLHeadingElement>;
}

/** A section heading. level sets h1–h6; role sets the look. Server-safe. */
export function Heading({ level, role, tone, children, className, ref, ...rest }: HeadingProps) {
  const { className: root, ...data } = headingAttributes({ role, tone });
  const Element = `h${level}` as "h2";
  return (
    <Element ref={ref} {...rest} {...data} className={cx(root, className)}>
      {children}
    </Element>
  );
}
