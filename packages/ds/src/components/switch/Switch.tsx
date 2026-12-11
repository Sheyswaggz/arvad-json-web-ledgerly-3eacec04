"use client";
import type { ReactNode, Ref } from "react";
import { SwitchButton, SwitchField, type SwitchFieldProps } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { FieldHelp } from "../field/FieldParts.js";
import { fieldAttributes } from "../field/variants.js";
import { switchAttributes, switchSlots, type SwitchVariantProps } from "./variants.js";

export interface SwitchProps extends Omit<SwitchFieldProps, "className" | "style" | "children">, SwitchVariantProps {
  /** The setting the switch controls. */
  children: ReactNode;
  /** Help below the row. */
  description?: ReactNode;
  className?: string;
  /** Static states for docs, applied to the clickable row. */
  "data-ds-state"?: string;
  ref?: Ref<HTMLDivElement>;
}

/** Turns a setting on or off at once. */
export function Switch({ layout, children, description, className, ref, "data-ds-state": dsState, ...rest }: SwitchProps) {
  const { className: root, ...data } = switchAttributes({ layout });
  return (
    <SwitchField ref={ref} {...rest} className={cx(Boolean(description) && fieldAttributes({}).className, className)}>
      <SwitchButton {...data} data-ds-state={dsState} className={root}>
        <span className={switchSlots.track} aria-hidden="true">
          <span className={switchSlots.thumb} />
        </span>
        <span className={switchSlots.label}>{children}</span>
      </SwitchButton>
      {description && <FieldHelp description={description} />}
    </SwitchField>
  );
}
