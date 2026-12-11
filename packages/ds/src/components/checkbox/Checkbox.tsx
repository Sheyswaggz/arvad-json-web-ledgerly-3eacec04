"use client";
import type { ReactNode, Ref } from "react";
import { CheckboxButton, CheckboxField, FieldError, Text, type CheckboxFieldProps } from "react-aria-components";
import { CheckIcon, ErrorCircleIcon, MinusIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { fieldAttributes, fieldSlots } from "../field/variants.js";
import { checkboxAttributes, checkboxSlots } from "./variants.js";

export interface CheckboxProps extends Omit<CheckboxFieldProps, "className" | "style" | "children"> {
  /** The label: what becomes true when the box is checked. */
  children: ReactNode;
  /** Help below the label. */
  description?: ReactNode;
  /** The error shown when the checkbox is invalid; defaults to the browser's validation message. */
  errorMessage?: ReactNode;
  className?: string;
  /** Static states for docs, applied to the clickable row. */
  "data-ds-state"?: string;
  ref?: Ref<HTMLDivElement>;
}

/** A checkbox with its label, help and error; help and error align with the label. */
export function Checkbox({ children, description, errorMessage, className, ref, "data-ds-state": dsState, ...rest }: CheckboxProps) {
  const { className: root, ...data } = checkboxAttributes({});
  return (
    <CheckboxField ref={ref} {...rest} className={cx(fieldAttributes({}).className, className)}>
      <CheckboxButton {...data} data-ds-state={dsState} className={root}>
        {({ isSelected, isIndeterminate }) => (
          <>
            <span className={cx(checkboxSlots.box, isIndeterminate && checkboxSlots.boxMixed)} aria-hidden="true">
              {(isSelected || isIndeterminate) && <span className={checkboxSlots.mark}>{isIndeterminate ? <MinusIcon /> : <CheckIcon />}</span>}
            </span>
            <span className={checkboxSlots.label}>{children}</span>
          </>
        )}
      </CheckboxButton>
      {description && (
        <Text slot="description" className={cx(fieldSlots.description, fieldSlots.choiceHelp)}>
          {description}
        </Text>
      )}
      <FieldError className={cx(fieldSlots.error, fieldSlots.choiceHelp)}>
        {(validation) => (
          <>
            <span className={fieldSlots.errorIcon} aria-hidden="true">
              <ErrorCircleIcon />
            </span>
            <span>{errorMessage ?? validation.validationErrors.join(" ")}</span>
          </>
        )}
      </FieldError>
    </CheckboxField>
  );
}
