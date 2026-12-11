"use client";
import type { ReactNode, Ref } from "react";
import { ToggleButton, ToggleButtonGroup, type Key } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { segmentedControlAttributes, segmentedControlSlots as slots, type SegmentedControlVariantProps } from "./variants.js";

export interface SegmentedOption {
  id: string;
  label: string;
  /** A decorative icon beside the label. */
  icon?: ReactNode;
  isDisabled?: boolean;
}

export interface SegmentedControlProps extends SegmentedControlVariantProps {
  /** Names the group ("View"). */
  "aria-label": string;
  /** Two to five options. */
  options: SegmentedOption[];
  /** The chosen option's id. */
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  isDisabled?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** Two to five options, exactly one chosen. Arrow keys move between them. See GUIDE.md. */
export function SegmentedControl({ options, value, defaultValue, onChange, size, className, ref, ...rest }: SegmentedControlProps) {
  const { className: root, ...data } = segmentedControlAttributes({ size });
  return (
    <ToggleButtonGroup
      ref={ref}
      {...rest}
      {...data}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={value === undefined ? undefined : [value]}
      defaultSelectedKeys={defaultValue === undefined ? (value === undefined ? [options[0]?.id ?? ""] : undefined) : [defaultValue]}
      onSelectionChange={(keys: Set<Key>) => {
        const next = keys.values().next().value;
        if (next !== undefined) onChange?.(String(next));
      }}
      className={cx(root, className)}
    >
      {options.map((o) => (
        <ToggleButton key={o.id} id={o.id} isDisabled={o.isDisabled} className={slots.item}>
          {o.icon && (
            <span className={slots.icon} aria-hidden="true">
              {o.icon}
            </span>
          )}
          {o.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
