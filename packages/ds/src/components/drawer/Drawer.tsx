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
import { useScrollableRegion } from "../dialog/scrollable.js";
import { Button } from "../button/Button.js";
import {
  drawerAttributes,
  drawerCopy,
  drawerSlots,
  type DrawerVariantProps,
} from "./variants.js";

export interface DrawerProps
  extends
    Omit<ModalOverlayProps, "className" | "style" | "children">,
    DrawerVariantProps {
  /** The panel's heading and accessible name. */
  title: ReactNode;
  children?: ReactNode;
  /** Footer actions; a function receives `close`. */
  actions?: ReactNode | ((close: () => void) => ReactNode);
  closeLabel?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A modal side panel. Put it inside <DialogTrigger> after its trigger, or control it with
 * isOpen / onOpenChange. Escape, the close button and a press on the scrim close it; focus returns
 * to the trigger. `frame="inline"` renders it in the page flow for documentation.
 */
export function Drawer({
  title,
  children,
  actions,
  side,
  frame,
  closeLabel = drawerCopy.close,
  isDismissable = true,
  className,
  ref,
  ...rest
}: DrawerProps) {
  const { className: root, ...data } = drawerAttributes({
    side,
    frame,
  });
  const titleId = useId();
  const body = useScrollableRegion<HTMLDivElement>(titleId);

  const content = (close: () => void, heading: ReactNode) => (
    <>
      <div className={drawerSlots.header}>
        {heading}
        <Button
          slot="close"
          emphasis="text"
          size="sm"
          aria-label={closeLabel}
          leadingIcon={<CloseIcon />}
          className={drawerSlots.close}
        />
      </div>
      <div ref={body.ref} {...body.props} className={drawerSlots.body}>{children}</div>
      {actions && (
        <div className={drawerSlots.footer}>
          {typeof actions === "function" ? actions(close) : actions}
        </div>
      )}
    </>
  );

  if (frame === "inline")
    return (
      <div ref={ref} {...data} className={cx(root, className)}>
        <div className={drawerSlots.panel}>
          <section className={drawerSlots.dialog} aria-labelledby={titleId}>
            {content(
              () => {},
              <h2 id={titleId} className={drawerSlots.title}>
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
      isDismissable={isDismissable}
      {...rest}
      {...data}
      className={cx(root, className)}
    >
      <Modal className={drawerSlots.panel}>
        <AriaDialog className={drawerSlots.dialog}>
          {({ close }) =>
            content(
              close,
              <Heading slot="title" id={titleId} className={drawerSlots.title}>
                {title}
              </Heading>,
            )
          }
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}
