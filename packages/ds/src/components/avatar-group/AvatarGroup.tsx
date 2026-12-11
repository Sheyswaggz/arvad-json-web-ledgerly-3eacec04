"use client";
import type { HTMLAttributes, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { Avatar } from "../avatar/Avatar.js";
import { avatarGroupAttributes, avatarGroupSlots, type AvatarGroupVariantProps } from "./variants.js";

export interface AvatarGroupPerson {
  name: string;
  src?: string;
}

export interface AvatarGroupProps extends Omit<HTMLAttributes<HTMLUListElement>, "className" | "style" | "children">, AvatarGroupVariantProps {
  people: AvatarGroupPerson[];
  /** What the group is, e.g. "Instructors". */
  label: string;
  /** How many avatars to show before the overflow count. Default 4. */
  max?: number;
  /** The overflow's accessible text; {count} is replaced. */
  moreLabel?: string;
  className?: string;
  ref?: Ref<HTMLUListElement>;
}

/** Overlapping avatars with a "+N" overflow. */
export function AvatarGroup({ people, label, max = 4, moreLabel = "{count} more", size, shape, className, ref, ...rest }: AvatarGroupProps) {
  const { className: root, ...data } = avatarGroupAttributes({ size, shape });
  const shown = people.slice(0, max);
  const rest_ = people.length - shown.length;
  const avatarSize = data["data-size"] as "sm" | "md" | "lg";
  return (
    <ul ref={ref} {...rest} {...data} aria-label={label} className={cx(root, className)}>
      {shown.map((p) => (
        <li key={p.name} className={avatarGroupSlots.item}>
          <Avatar name={p.name} src={p.src} size={avatarSize} />
        </li>
      ))}
      {rest_ > 0 && (
        <li className={avatarGroupSlots.item}>
          <span className={avatarGroupSlots.overflow} role="img" aria-label={moreLabel.replace("{count}", String(rest_))}>
            <span aria-hidden="true">{`+${rest_}`}</span>
          </span>
        </li>
      )}
    </ul>
  );
}
