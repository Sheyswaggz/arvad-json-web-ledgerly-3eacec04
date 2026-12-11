import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { buttonGroupAttributes, type ButtonGroupVariantProps } from "./variants.js";

export interface ButtonGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "style" | "children">, ButtonGroupVariantProps {
  children: ReactNode;
  /** Names the group for assistive technology when its purpose is not obvious. */
  label?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** Lays out related buttons; announced as a group. */
export function ButtonGroup({ orientation, align, label, children, className, ref, ...rest }: ButtonGroupProps) {
  const { className: root, ...data } = buttonGroupAttributes({ orientation, align });
  return (
    <div ref={ref} role="group" aria-label={label} {...rest} {...data} className={cx(root, className)}>
      {children}
    </div>
  );
}
