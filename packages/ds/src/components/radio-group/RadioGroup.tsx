"use client";
import type { ReactNode, Ref } from "react";
import {
  RadioButton,
  RadioField,
  RadioGroup as AriaRadioGroup,
  type RadioFieldProps,
  type RadioGroupProps as AriaRadioGroupProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import {
  FieldHelp,
  FieldLegend,
  type FieldTextProps,
} from "../field/FieldParts.js";
import {
  fieldAttributes,
  fieldSlots,
  type FieldVariantProps,
} from "../field/variants.js";
import { radioGroupAttributes, radioGroupSlots } from "./variants.js";

export interface RadioGroupProps
  extends
    Omit<AriaRadioGroupProps, "className" | "style" | "children">,
    Pick<FieldVariantProps, "case">,
    FieldTextProps {
  /** Radio elements. */
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** Picks one option from a short list; arrow keys move between options. */
export function RadioGroup({
  label,
  labelHidden,
  description,
  errorMessage,
  necessityIndicator,
  requiredText,
  optionalText,
  case: labelCase,
  orientation = "vertical",
  children,
  className,
  ref,
  ...rest
}: RadioGroupProps) {
  const { className: root, ...data } = fieldAttributes({ case: labelCase });
  return (
    <AriaRadioGroup
      ref={ref}
      orientation={orientation}
      {...rest}
      {...data}
      className={cx(root, radioGroupAttributes({}).className, className)}
    >
      <FieldLegend
        visuallyHidden={labelHidden}
        isRequired={rest.isRequired}
        necessityIndicator={necessityIndicator}
        requiredText={requiredText}
        optionalText={optionalText}
      >
        {label}
      </FieldLegend>
      <div
        className={
          orientation === "horizontal"
            ? fieldSlots.optionsRow
            : fieldSlots.options
        }
      >
        {children}
      </div>
      <FieldHelp description={description} errorMessage={errorMessage} />
    </AriaRadioGroup>
  );
}

export interface RadioProps extends Omit<
  RadioFieldProps,
  "className" | "style" | "children"
> {
  /** The option's name. */
  children: ReactNode;
  /** A second line under the name: a price, a delivery date. */
  detail?: ReactNode;
  className?: string;
  /** Static states for docs, applied to the clickable row. */
  "data-ds-state"?: string;
  ref?: Ref<HTMLDivElement>;
}

/** One option of a RadioGroup. */
export function Radio({
  children,
  detail,
  className,
  ref,
  "data-ds-state": dsState,
  ...rest
}: RadioProps) {
  return (
    <RadioField ref={ref} {...rest} className={className}>
      <RadioButton data-ds-state={dsState} className={radioGroupSlots.radio}>
        <span className={radioGroupSlots.indicator} aria-hidden="true">
          <span className={radioGroupSlots.dot} />
        </span>
        <span className={radioGroupSlots.label}>
          <span>{children}</span>
          {detail && <span className={radioGroupSlots.detail}>{detail}</span>}
        </span>
      </RadioButton>
    </RadioField>
  );
}
