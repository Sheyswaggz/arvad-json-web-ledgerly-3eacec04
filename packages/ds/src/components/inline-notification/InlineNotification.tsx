"use client";
import { useId, type HTMLAttributes, type ReactNode, type Ref } from "react";
import {
  CheckCircleIcon,
  CloseIcon,
  ErrorCircleIcon,
  InfoIcon,
  WarningIcon,
} from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { system } from "../../lib/system.js";
import { Button } from "../button/Button.js";
import {
  inlineNotificationAttributes,
  inlineNotificationCopy,
  inlineNotificationSlots,
  type InlineNotificationTone,
  type InlineNotificationVariantProps,
} from "./variants.js";

const ICONS = {
  info: InfoIcon,
  success: CheckCircleIcon,
  warning: WarningIcon,
  danger: ErrorCircleIcon,
} as const;

export interface InlineNotificationAction {
  label: string;
  onPress: () => void;
}

export interface InlineNotificationProps
  extends
    Omit<
      HTMLAttributes<HTMLDivElement>,
      "className" | "style" | "children" | "title" | "role"
    >,
    InlineNotificationVariantProps {
  /** One line: what happened. */
  title?: ReactNode;
  /** What it means and what to do next. */
  children?: ReactNode;
  /** Up to two follow-up actions, shown under the message. */
  actions?: InlineNotificationAction[];
  /** Shows a dismiss button when set. */
  onDismiss?: () => void;
  /**
   * Announce the message when it appears: "polite" for status, "assertive" for errors that block the task.
   * Leave unset for messages present when the page loads.
   */
  live?: "polite" | "assertive";
  /**
   * Hide the icon of an info or success message. Ignored when the system requires status icons
   * (its brand hue is close to a status hue) and for warning and danger, which always show it.
   */
  hideIcon?: boolean;
  /** The icon's accessible name per tone, so the tone is announced as well as seen. */
  toneLabels?: Partial<Record<InlineNotificationTone, string>>;
  dismissLabel?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const TONE_LABELS: Record<InlineNotificationTone, string> = inlineNotificationCopy;

/** Whether a status message of this tone shows its icon. */
function statusIconShown(tone: string, hideIcon?: boolean) {
  return (
    system.statusIconRequired ||
    tone === "warning" ||
    tone === "danger" ||
    !hideIcon
  );
}

/** A status message inside the content it is about. See GUIDE.md. */
export function InlineNotification({
  tone,
  title,
  children,
  actions,
  onDismiss,
  live,
  hideIcon,
  toneLabels,
  dismissLabel = inlineNotificationCopy.dismiss,
  className,
  ref,
  ...rest
}: InlineNotificationProps) {
  const { className: root, ...data } = inlineNotificationAttributes({ tone });
  const resolved = (data["data-tone"] ?? "info") as InlineNotificationTone;
  const Icon = ICONS[resolved];
  const titleId = useId();
  const role =
    live === "assertive" ? "alert" : live === "polite" ? "status" : undefined;
  return (
    <div
      ref={ref}
      role={role}
      aria-labelledby={title && !role ? titleId : undefined}
      {...rest}
      {...data}
      className={cx(root, className)}
    >
      {statusIconShown(resolved, hideIcon) && (
        <span className={inlineNotificationSlots.icon}>
          <Icon title={{ ...TONE_LABELS, ...toneLabels }[resolved]} />
        </span>
      )}
      <div className={inlineNotificationSlots.content}>
        {title && (
          <p id={titleId} className={inlineNotificationSlots.title}>
            {title}
          </p>
        )}
        {children && (
          <div className={inlineNotificationSlots.body}>{children}</div>
        )}
        {actions && actions.length > 0 && (
          <div className={inlineNotificationSlots.actions}>
            {actions.map((a) => (
              <Button
                key={a.label}
                emphasis="text"
                size="sm"
                className={inlineNotificationSlots.action}
                onPress={a.onPress}
              >
                {a.label}
              </Button>
            ))}
          </div>
        )}
      </div>
      {onDismiss && (
        <Button
          emphasis="text"
          size="sm"
          aria-label={dismissLabel}
          leadingIcon={<CloseIcon />}
          className={inlineNotificationSlots.dismiss}
          onPress={onDismiss}
        />
      )}
    </div>
  );
}
