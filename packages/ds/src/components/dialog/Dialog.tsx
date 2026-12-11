"use client";
import { useId, type ReactNode, type Ref } from "react";
import {
  Dialog as AriaDialog,
  Heading,
  Modal,
  ModalOverlay,
  type ModalOverlayProps,
} from "react-aria-components";
import { CloseIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { useScrollableRegion } from "./scrollable.js";
import { Button } from "../button/Button.js";
import { dialogAttributes, dialogCopy, dialogSlots, type DialogVariantProps } from "./variants.js";

export { DialogTrigger } from "react-aria-components";

export interface DialogProps
  extends
    Omit<ModalOverlayProps, "className" | "style" | "children">,
    Omit<DialogVariantProps, "compact"> {
  /** The question or task, shown as the dialog's heading and used as its accessible name. */
  title: ReactNode;
  /** The body. */
  children?: ReactNode;
  /**
   * The footer actions, main action last. A function receives `close`. Buttons with slot="close"
   * close the dialog too.
   */
  actions?: ReactNode | ((close: () => void) => ReactNode);
  closeLabel?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A modal dialog. Put it inside <DialogTrigger> after its trigger button, or control it with
 * isOpen / onOpenChange. Focus moves into the dialog, stays there, and returns to the trigger on close.
 * `frame="inline"` renders the same dialog in the page flow for documentation.
 */
export function Dialog({
  title,
  children,
  actions,
  kind,
  size,
  frame,
  closeLabel = dialogCopy.close,
  isDismissable,
  className,
  ref,
  ...rest
}: DialogProps) {
  const alert = kind === "alert";
  const { className: root, ...data } = dialogAttributes({
    kind,
    size: size ?? (alert ? "sm" : undefined),
    frame,
  });
  const titleId = useId();
  const body = useScrollableRegion<HTMLDivElement>(titleId);

  const content = (close: () => void, heading: ReactNode) => (
    <>
      <div className={dialogSlots.header}>
        {heading}
        {!alert && (
          <Button
            slot="close"
            emphasis="text"
            size="sm"
            aria-label={closeLabel}
            leadingIcon={<CloseIcon />}
            className={dialogSlots.close}
          />
        )}
      </div>
      {children && <div ref={body.ref} {...body.props} className={dialogSlots.body}>{children}</div>}
      {actions && (
        <div className={dialogSlots.footer}>
          {typeof actions === "function" ? actions(close) : actions}
        </div>
      )}
    </>
  );

  if (frame === "inline")
    return (
      <div ref={ref} {...data} className={cx(root, className)}>
        <div className={dialogSlots.modal}>
          <section className={dialogSlots.dialog} aria-labelledby={titleId}>
            {content(
              () => {},
              <h2 id={titleId} className={dialogSlots.title}>
                {title}
              </h2>,
            )}
          </section>
        </div>
      </div>
    );

  return (
    <ModalOverlay
      ref={ref}
      isDismissable={isDismissable ?? !alert}
      {...rest}
      {...data}
      className={cx(root, className)}
    >
      <Modal className={dialogSlots.modal}>
        <AriaDialog
          role={alert ? "alertdialog" : "dialog"}
          className={dialogSlots.dialog}
        >
          {({ close }) =>
            content(
              close,
              <Heading slot="title" id={titleId} className={dialogSlots.title}>
                {title}
              </Heading>,
            )
          }
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}
