"use client";
import { useState, type Ref } from "react";
import {
  Text,
  UNSTABLE_Toast as AriaToast,
  UNSTABLE_ToastContent as AriaToastContent,
  UNSTABLE_ToastQueue as AriaToastQueue,
  UNSTABLE_ToastRegion as AriaToastRegion,
  UNSTABLE_ToastStateContext as AriaToastStateContext,
  type QueuedToast,
  type ToastOptions,
} from "react-aria-components";
import {
  BellIcon,
  CheckCircleIcon,
  CloseIcon,
  ErrorCircleIcon,
  InfoIcon,
  WarningIcon,
} from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { Button } from "../button/Button.js";
import {
  toastAttributes,
  toastCopy,
  toastDefaults,
  toastSlots,
  type ToastTone,
  type ToastVariantProps,
} from "./variants.js";

const ICONS = {
  neutral: BellIcon,
  info: InfoIcon,
  success: CheckCircleIcon,
  warning: WarningIcon,
  danger: ErrorCircleIcon,
} as const;
const TONE_LABELS: Record<ToastTone, string | undefined> = { ...toastCopy, neutral: undefined };

export interface ToastMessage {
  /** What happened, in a few words: "Removed from your list". */
  title: string;
  description?: string;
  tone?: ToastTone;
  /** One action, usually Undo. Pressing it runs `onAction` and closes the toast. */
  action?: { label: string; onAction: () => void };
}

/**
 * The app's toast queue. One toast shows at a time; later ones wait their turn.
 * Render <ToastRegion /> once near the root of the app.
 */
export const toastQueue = new AriaToastQueue<ToastMessage>({
  maxVisibleToasts: 1,
});

/**
 * Show a toast. Toasts without an action close after 5 seconds; toasts with an action stay until
 * dismissed, so there is time to use it (WCAG 2.2.1). Returns the key for `toastQueue.close(key)`.
 */
export function showToast(message: ToastMessage, options?: ToastOptions) {
  return toastQueue.add(message, {
    timeout: message.action ? undefined : 5000,
    ...options,
  });
}

export interface ToastProps extends Omit<
  ToastVariantProps,
  "tone" | "style" | "placement"
> {
  toast: QueuedToast<ToastMessage>;
  dismissLabel?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** One toast. Rendered by ToastRegion; use ToastPreview to show one in documentation. */
export function Toast({
  toast,
  frame,
  dismissLabel = toastCopy.dismiss,
  className,
  ref,
}: ToastProps) {
  const { title, description, tone, action } = toast.content;
  const { className: root, ...data } = toastAttributes({ tone, frame });
  const resolved = (data["data-tone"] ?? "neutral") as ToastTone;
  const Icon = ICONS[resolved];
  const inverse = (toastDefaults.style as string) === "inverse";
  return (
    <AriaToast
      ref={ref}
      toast={toast}
      {...data}
      data-surface={inverse ? "inverse" : undefined}
      className={cx(root, className)}
    >
      {({ toast: queued }) => (
        <>
          <span className={toastSlots.icon}>
            <Icon title={TONE_LABELS[resolved]} />
          </span>
          <AriaToastContent className={toastSlots.content}>
            <Text slot="title" className={toastSlots.title}>
              {title}
            </Text>
            {description && (
              <Text slot="description" className={toastSlots.description}>
                {description}
              </Text>
            )}
          </AriaToastContent>
          {action && (
            <Button
              emphasis="text"
              size="sm"
              className={toastSlots.action}
              onPress={() => {
                action.onAction();
                toastQueue.close(queued.key);
              }}
            >
              {action.label}
            </Button>
          )}
          <Button
            slot="close"
            emphasis="text"
            size="sm"
            aria-label={dismissLabel}
            leadingIcon={<CloseIcon />}
            className={toastSlots.dismiss}
          />
        </>
      )}
    </AriaToast>
  );
}

export interface ToastRegionProps {
  /** The region's landmark name. */
  label?: string;
  dismissLabel?: string;
}

/** Where toasts appear. Render once; it is a labelled landmark that F6 reaches. */
export function ToastRegion({
  label = toastCopy.region,
  dismissLabel,
}: ToastRegionProps) {
  return (
    <AriaToastRegion queue={toastQueue} aria-label={label}>
      {({ toast }) => <Toast toast={toast} dismissLabel={dismissLabel} />}
    </AriaToastRegion>
  );
}

/** A toast rendered in the page flow, for documentation and visual tests. It never times out. */
export function ToastPreview({
  message,
  dismissLabel,
}: {
  message: ToastMessage;
  dismissLabel?: string;
}) {
  const [queue] = useState(() => {
    const q = new AriaToastQueue<ToastMessage>();
    q.add(message);
    return q;
  });
  return (
    <AriaToastStateContext.Provider value={queue}>
      {queue.visibleToasts.map((t) => (
        <Toast
          key={t.key}
          toast={t}
          frame="inline"
          dismissLabel={dismissLabel}
        />
      ))}
    </AriaToastStateContext.Provider>
  );
}
