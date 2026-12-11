"use client";
import { useId, type ReactNode, type Ref } from "react";
import {
  Dialog as AriaDialog,
  Heading,
  Modal,
  ModalOverlay,
  Text,
  type ModalOverlayProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { useScrollableRegion } from "../dialog/scrollable.js";
import {
  sheetAttributes,
  sheetSlots,
  type SheetVariantProps,
} from "./variants.js";

export interface SheetProps
  extends
    Omit<ModalOverlayProps, "className" | "style" | "children">,
    SheetVariantProps {
  /** The sheet's heading and accessible name. */
  title: ReactNode;
  /** One line under the title. */
  description?: ReactNode;
  children?: ReactNode;
  /** Footer actions, main action first; a function receives `close`. Include a visible way to close. */
  actions?: ReactNode | ((close: () => void) => ReactNode);
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A modal bottom panel. Put it inside <DialogTrigger> after its trigger, or control it with
 * isOpen / onOpenChange. Escape and a press on the scrim close it; focus returns to the trigger.
 * `frame="inline"` renders it in the page flow for documentation.
 */
export function Sheet({
  title,
  description,
  children,
  actions,
  frame,
  isDismissable = true,
  className,
  ref,
  ...rest
}: SheetProps) {
  const { className: root, ...data } = sheetAttributes({
    frame,
  });
  const titleId = useId();
  const body = useScrollableRegion<HTMLDivElement>(titleId);

  const content = (close: () => void, heading: ReactNode, desc: ReactNode) => (
    <>
      <div className={sheetSlots.header}>
        {heading}
        {desc}
      </div>
      {children && <div ref={body.ref} {...body.props} className={sheetSlots.body}>{children}</div>}
      {actions && (
        <div className={sheetSlots.footer}>
          {typeof actions === "function" ? actions(close) : actions}
        </div>
      )}
    </>
  );

  if (frame === "inline")
    return (
      <div ref={ref} {...data} className={cx(root, className)}>
        <div className={sheetSlots.panel}>
          <span className={sheetSlots.handle} aria-hidden="true" />
          <section className={sheetSlots.dialog} aria-labelledby={titleId}>
            {content(
              () => {},
              <h2 id={titleId} className={sheetSlots.title}>
                {title}
              </h2>,
              description && (
                <p className={sheetSlots.description}>{description}</p>
              ),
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
      <Modal className={sheetSlots.panel}>
        <span className={sheetSlots.handle} aria-hidden="true" />
        <AriaDialog className={sheetSlots.dialog}>
          {({ close }) =>
            content(
              close,
              <Heading slot="title" id={titleId} className={sheetSlots.title}>
                {title}
              </Heading>,
              description && (
                <Text slot="description" className={sheetSlots.description}>
                  {description}
                </Text>
              ),
            )
          }
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}
