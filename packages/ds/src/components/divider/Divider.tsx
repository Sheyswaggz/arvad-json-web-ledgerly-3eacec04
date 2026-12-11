import type { HTMLAttributes, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { dividerAttributes, type DividerVariantProps } from "./variants.js";

export interface DividerProps extends Omit<HTMLAttributes<HTMLElement>, "className" | "style" | "children" | "role">, DividerVariantProps {
  /** Hide the divider from assistive technology when it is purely visual. */
  decorative?: boolean;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** A hairline between groups. Horizontal dividers render <hr>; vertical ones a separator. Server-safe. */
export function Divider({ orientation, emphasis, inset, decorative, className, ref, ...rest }: DividerProps) {
  const { className: root, ...data } = dividerAttributes({ orientation, emphasis, inset });
  if ((orientation ?? data["data-orientation"]) === "vertical")
    return (
      <div
        ref={ref as Ref<HTMLDivElement>}
        {...rest}
        {...data}
        role={decorative ? "presentation" : "separator"}
        aria-orientation={decorative ? undefined : "vertical"}
        className={cx(root, className)}
      />
    );
  return <hr ref={ref as Ref<HTMLHRElement>} {...rest} {...data} aria-hidden={decorative || undefined} className={cx(root, className)} />;
}
