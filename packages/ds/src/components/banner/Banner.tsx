"use client";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import {
  CheckCircleIcon,
  CloseIcon,
  ErrorCircleIcon,
  InfoIcon,
  BellIcon,
  WarningIcon,
} from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { system } from "../../lib/system.js";
import { Button } from "../button/Button.js";
import {
  bannerAttributes,
  bannerCopy,
  bannerSlots,
  type BannerTone,
  type BannerVariantProps,
} from "./variants.js";

const ICONS = {
  info: InfoIcon,
  success: CheckCircleIcon,
  warning: WarningIcon,
  danger: ErrorCircleIcon,
  brand: BellIcon,
} as const;

const TONE_LABELS: Record<BannerTone, string> = bannerCopy;

export interface BannerProps
  extends
    Omit<
      HTMLAttributes<HTMLElement>,
      "className" | "style" | "children" | "title" | "role"
    >,
    BannerVariantProps {
  /** A short lead, such as "Scheduled maintenance". */
  title?: ReactNode;
  /** The message. */
  children: ReactNode;
  /** One action, such as "Update payment". */
  action?: { label: string; onPress: () => void };
  /** Shows a dismiss button when set. */
  onDismiss?: () => void;
  /** Hide the icon of an info, success or brand banner (ignored when the system requires status icons). */
  hideIcon?: boolean;
  /** Names the banner's region; defaults to the tone's name. */
  label?: string;
  toneLabels?: Partial<Record<BannerTone, string>>;
  dismissLabel?: string;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** A page-level message shown under the header. See GUIDE.md. */
export function Banner({
  tone,
  title,
  children,
  action,
  onDismiss,
  hideIcon,
  label,
  toneLabels,
  dismissLabel = bannerCopy.dismiss,
  className,
  ref,
  ...rest
}: BannerProps) {
  const { className: root, ...data } = bannerAttributes({ tone });
  const resolved = (data["data-tone"] ?? "info") as BannerTone;
  const Icon = ICONS[resolved];
  const toneLabel = { ...TONE_LABELS, ...toneLabels }[resolved];
  const showIcon =
    system.statusIconRequired ||
    resolved === "warning" ||
    resolved === "danger" ||
    !hideIcon;
  return (
    <section
      ref={ref}
      aria-label={label ?? toneLabel}
      {...rest}
      {...data}
      className={cx(root, className)}
    >
      {showIcon && (
        <span className={bannerSlots.icon}>
          <Icon title={toneLabel} />
        </span>
      )}
      <div className={bannerSlots.content}>
        {title && <p className={bannerSlots.title}>{title}</p>}
        <p className={bannerSlots.body}>{children}</p>
      </div>
      {action && (
        <Button
          emphasis="text"
          size="sm"
          className={bannerSlots.action}
          onPress={action.onPress}
        >
          {action.label}
        </Button>
      )}
      {onDismiss && (
        <Button
          emphasis="text"
          size="sm"
          aria-label={dismissLabel}
          leadingIcon={<CloseIcon />}
          className={bannerSlots.dismiss}
          onPress={onDismiss}
        />
      )}
    </section>
  );
}
