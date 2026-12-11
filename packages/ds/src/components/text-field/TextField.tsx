"use client";
import type { ReactNode, Ref } from "react";
import {
  Input,
  TextField as AriaTextField,
  type TextFieldProps as AriaTextFieldProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import {
  FieldAdornment,
  FieldControl,
  FieldHelp,
  FieldLabel,
  type FieldTextProps,
} from "../field/FieldParts.js";
import {
  useFieldFrame,
  useFilled,
  type FieldFrameVariants,
} from "../field/frame.js";
import { fieldSlots } from "../field/variants.js";

export interface TextFieldProps
  extends
    Omit<AriaTextFieldProps, "className" | "style" | "children">,
    FieldFrameVariants,
    FieldTextProps {
  /** An example of the expected value; never a substitute for the label. */
  placeholder?: string;
  /** A decorative icon before the value. */
  leadingIcon?: ReactNode;
  /** A decorative icon after the value. */
  trailingIcon?: ReactNode;
  className?: string;
  "data-ds-state"?: string;
  ref?: Ref<HTMLInputElement>;
}

/** A single-line text input with its label, help and error. */
export function TextField({
  label,
  labelHidden,
  description,
  errorMessage,
  necessityIndicator,
  requiredText,
  optionalText,
  placeholder,
  leadingIcon,
  trailingIcon,
  appearance,
  placement,
  case: labelCase,
  size,
  className,
  ref,
  "data-ds-state": dsState,
  ...rest
}: TextFieldProps) {
  const { filled, track } = useFilled(rest.value, rest.defaultValue);
  const frame = useFieldFrame({
    labelHidden,
    appearance,
    placement,
    case: labelCase,
    size,
    dsState,
    filled,
  });
  const fieldLabel = (
    <FieldLabel
      visuallyHidden={labelHidden}
      isRequired={rest.isRequired}
      necessityIndicator={necessityIndicator}
      requiredText={requiredText}
      optionalText={optionalText}
    >
      {label}
    </FieldLabel>
  );
  return (
    <AriaTextField
      {...rest}
      {...frame.rootProps}
      className={cx(frame.className, className)}
      onChange={(value) => {
        track(value);
        rest.onChange?.(value);
      }}
    >
      {!frame.floating && fieldLabel}
      <FieldControl {...frame.controlProps}>
        {leadingIcon && <FieldAdornment>{leadingIcon}</FieldAdornment>}
        <span className={fieldSlots.inputArea}>
          {frame.floating && fieldLabel}
          <Input
            ref={ref}
            className={fieldSlots.input}
            placeholder={placeholder}
          />
        </span>
        {trailingIcon && <FieldAdornment>{trailingIcon}</FieldAdornment>}
      </FieldControl>
      <FieldHelp description={description} errorMessage={errorMessage} />
    </AriaTextField>
  );
}
