"use client";
import type { ReactNode, Ref } from "react";
import { ToggleButton as AriaToggleButton, type ToggleButtonProps as AriaToggleButtonProps } from "react-aria-components";
import { CheckIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { toggleButtonAttributes, toggleButtonSlots, type ToggleButtonVariantProps } from "./variants.js";

export interface ToggleButtonProps extends Omit<AriaToggleButtonProps, "className" | "style" | "children">, ToggleButtonVariantProps {
  children: ReactNode;
  /** An icon before the label (decorative). */
  icon?: ReactNode;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
}

/** A button that stays on or off; React Aria announces it as pressed or not pressed. */
export function ToggleButton({ selection, size, icon, children, className, ref, ...rest }: ToggleButtonProps) {
  const { className: root, ...data } = toggleButtonAttributes({ selection, size });
  return (
    <AriaToggleButton ref={ref} {...rest} {...data} className={cx(root, className)}>
      <span className={toggleButtonSlots.check} aria-hidden="true">
        <CheckIcon />
      </span>
      {icon && (
        <span className={toggleButtonSlots.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      <span className={toggleButtonSlots.label}>{children}</span>
    </AriaToggleButton>
  );
}
