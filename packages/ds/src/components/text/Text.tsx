import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { textAttributes, type TextVariantProps } from "./variants.js";

/** Elements Text may render: inline and paragraph text only. Headings use Heading. */
export type TextElement = "span" | "p" | "div" | "strong" | "em" | "small" | "code" | "time";

export interface TextProps extends Omit<HTMLAttributes<HTMLElement>, "className" | "style" | "children" | "role">, TextVariantProps {
  as?: TextElement;
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** Text in a type role and a text tone. Server-safe. */
export function Text({ as = "span", role, tone, truncate, align, children, className, ref, ...rest }: TextProps) {
  const { className: root, ...data } = textAttributes({ role, tone, truncate, align });
  const Element = as as "span";
  return (
    <Element
      ref={ref as Ref<HTMLSpanElement>}
      title={data["data-truncate"] === "line" && typeof children === "string" ? children : undefined}
      {...rest}
      {...data}
      className={cx(root, className)}
    >
      {children}
    </Element>
  );
}
