"use client";
import type { ReactNode, Ref } from "react";
import {
  CheckboxGroup as AriaCheckboxGroup,
  type CheckboxGroupProps as AriaCheckboxGroupProps,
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
import { checkboxGroupAttributes } from "./variants.js";

export interface CheckboxGroupProps
  extends
    Omit<AriaCheckboxGroupProps, "className" | "style" | "children">,
    Pick<FieldVariantProps, "case">,
    FieldTextProps {
  /** Checkbox elements, each with a value. */
  children: ReactNode;
  /** vertical (default) stacks the options; horizontal lets short options share a row. */
  orientation?: "vertical" | "horizontal";
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** Several independent choices under one legend, with shared help and error. */
export function CheckboxGroup({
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
}: CheckboxGroupProps) {
  const { className: root, ...data } = fieldAttributes({ case: labelCase });
  return (
    <AriaCheckboxGroup
      ref={ref}
      {...rest}
      {...data}
      className={cx(root, checkboxGroupAttributes({}).className, className)}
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
    </AriaCheckboxGroup>
  );
}
