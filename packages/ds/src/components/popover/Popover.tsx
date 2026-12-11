"use client";
import { useId, type ReactNode, type Ref } from "react";
import {
  Dialog as AriaDialog,
  Heading,
  Popover as AriaPopover,
  type PopoverProps as AriaPopoverProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { popoverAttributes, popoverSlots } from "./variants.js";

export { DialogTrigger } from "react-aria-components";

export interface PopoverProps extends Omit<
  AriaPopoverProps,
  "className" | "style" | "children"
> {
  /** The popover's heading and accessible name. */
  title: ReactNode;
  children?: ReactNode;
  /** Actions at the bottom; a function receives `close`. */
  actions?: ReactNode | ((close: () => void) => ReactNode);
  /** Render in the page flow without a trigger, for documentation. */
  frame?: "overlay" | "inline";
  className?: string;
  ref?: Ref<HTMLElement>;
}

/**
 * A non-modal panel anchored to its trigger. Put it inside <DialogTrigger> after the trigger
 * button. Focus moves into it; Escape or a press outside closes it and focus returns to the trigger.
 */
export function Popover({
  title,
  children,
  actions,
  frame,
  offset = 8,
  className,
  ref,
  ...rest
}: PopoverProps) {
  const { className: root, ...data } = popoverAttributes({});
  const titleId = useId();
  const body = (close: () => void) => (
    <>
      {children && <div className={popoverSlots.body}>{children}</div>}
      {actions && (
        <div className={popoverSlots.footer}>
          {typeof actions === "function" ? actions(close) : actions}
        </div>
      )}
    </>
  );

  if (frame === "inline")
    return (
      <div {...data} className={cx(root, className)}>
        <section className={popoverSlots.dialog} aria-labelledby={titleId}>
          <h2 id={titleId} className={popoverSlots.title}>
            {title}
          </h2>
          {body(() => {})}
        </section>
      </div>
    );

  return (
    <AriaPopover
      ref={ref}
      offset={offset}
      {...rest}
      {...data}
      className={cx(root, className)}
    >
      <AriaDialog className={popoverSlots.dialog}>
        {({ close }) => (
          <>
            <Heading slot="title" className={popoverSlots.title}>
              {title}
            </Heading>
            {body(close)}
          </>
        )}
      </AriaDialog>
    </AriaPopover>
  );
}
