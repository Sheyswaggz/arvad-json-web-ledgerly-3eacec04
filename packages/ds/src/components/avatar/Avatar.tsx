"use client";
import { useState, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { cx } from "../../lib/cx.js";
import { avatarAttributes, avatarCopy, avatarOptions, avatarSlots, type AvatarBadgeTone, type AvatarTone, type AvatarVariantProps } from "./variants.js";

export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, "className" | "style" | "children">, Omit<AvatarVariantProps, "placeholder" | "badgeTone"> {
  /** The person's or organisation's name: the picture's alt text and the source of the initials. */
  name: string;
  /** The picture; initials show when it is missing or fails to load. */
  src?: string;
  /** Hide from assistive technology when the name is already next to the avatar. */
  decorative?: boolean;
  /** loading: the person is still loading; a placeholder at the avatar's size stands in. Default ready. */
  state?: "ready" | "loading";
  /** Names the placeholder while state is loading. */
  loadingLabel?: string;
  /**
   * A badge on the end corner: a status or the kind of an event, in its tone's fill inside a ring of the
   * surface, so it stands apart from the avatar in every tone. Its label joins the avatar's name, or names
   * the badge alone when the avatar is decorative.
   */
  badge?: { icon?: ReactNode; tone?: Exclude<AvatarBadgeTone, "none">; label?: string };
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}

/** Up to two initials: first and last word. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const first = Array.from(words[0])[0] ?? "";
  const last = words.length > 1 ? (Array.from(words[words.length - 1])[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** A stable categorical tone for a name. */
export function toneFor(name: string): AvatarTone {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return avatarOptions.tone[hash % avatarOptions.tone.length];
}

/**
 * A picture with an initials fallback on a categorical container tone. Until the picture decodes, and while
 * state is loading, a placeholder at the same size stands in.
 */
export function Avatar({ name, src, decorative, state = "ready", loadingLabel = avatarCopy.loading, size, shape, tone, badge, className, ref, ...rest }: AvatarProps) {
  const [failed, setFailed] = useState<string>();
  const [decoded, setDecoded] = useState<string>();
  const { className: root, ...data } = avatarAttributes({ size, shape, tone: tone ?? toneFor(name), badgeTone: badge ? (badge.tone ?? "neutral") : "none" });
  const loading = state === "loading";
  const showImage = !loading && src !== undefined && src !== "" && failed !== src;
  const pending = loading || (showImage && decoded !== src);
  return (
    <span
      ref={ref}
      {...rest}
      {...data}
      data-pending={pending ? "" : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : loading ? loadingLabel : badge?.label ? `${name}, ${badge.label}` : name}
      aria-busy={(loading && !decorative) || undefined}
      aria-hidden={(decorative && !badge?.label) || undefined}
      className={cx(root, className)}
    >
      {loading ? null : showImage ? (
        <img
          // A cached picture is complete before React attaches; the ref sees it at once.
          ref={(el) => {
            if (el?.complete && el.naturalWidth > 0) setDecoded(src);
          }}
          className={avatarSlots.image}
          src={src}
          alt=""
          onLoad={() => setDecoded(src)}
          onError={() => setFailed(src)}
        />
      ) : (
        <span className={avatarSlots.initials} aria-hidden="true">
          {initialsOf(name)}
        </span>
      )}
      {badge && !loading && (
        <span
          className={avatarSlots.badge}
          {...(decorative && badge.label ? { role: "img", "aria-label": badge.label } : { "aria-hidden": true })}
        >
          {badge.icon}
        </span>
      )}
    </span>
  );
}
