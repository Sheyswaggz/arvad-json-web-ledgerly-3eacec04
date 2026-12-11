"use client";
import type { Ref } from "react";
import {
  TextArea as AriaTextArea,
  TextField as AriaTextField,
  type TextFieldProps as AriaTextFieldProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import {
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
import { textAreaAttributes, textAreaSlots } from "./variants.js";

export interface TextAreaProps
  extends
    Omit<AriaTextFieldProps, "className" | "style" | "children">,
    FieldFrameVariants,
    FieldTextProps {
  placeholder?: string;
  /** Visible lines before the box scrolls. Default 4. */
  rows?: number;
  /** Shows the characters used against maxLength. */
  showCount?: boolean;
  className?: string;
  "data-ds-state"?: string;
  ref?: Ref<HTMLTextAreaElement>;
}

/** A multi-line text input with its label, help, count and error. */
export function TextArea({
  label,
  labelHidden,
  description,
  errorMessage,
  necessityIndicator,
  requiredText,
  optionalText,
  placeholder,
  rows = 4,
  showCount,
  appearance,
  placement,
  case: labelCase,
  size,
  className,
  ref,
  "data-ds-state": dsState,
  ...rest
}: TextAreaProps) {
  const { filled, track, value } = useFilled(rest.value, rest.defaultValue);
  const frame = useFieldFrame({
    labelHidden,
    appearance,
    placement,
    case: labelCase,
    size,
    dsState,
    filled,
    raised: true,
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
  const count =
    showCount && rest.maxLength !== undefined ? (
      <span className={textAreaSlots.counter} aria-hidden="true">
        {value.length}/{rest.maxLength}
      </span>
    ) : undefined;
  return (
    <AriaTextField
      {...rest}
      {...frame.rootProps}
      className={cx(
        frame.className,
        textAreaAttributes({}).className,
        className,
      )}
      onChange={(next) => {
        track(next);
        rest.onChange?.(next);
      }}
    >
      {!frame.floating && fieldLabel}
      <FieldControl {...frame.controlProps} className={textAreaSlots.control}>
        <span className={fieldSlots.inputArea}>
          {frame.floating && fieldLabel}
          <AriaTextArea
            ref={ref}
            rows={rows}
            className={cx(fieldSlots.input, textAreaSlots.input)}
            placeholder={placeholder}
          />
        </span>
      </FieldControl>
      <FieldHelp
        description={description}
        errorMessage={errorMessage}
        aside={count}
      />
    </AriaTextField>
  );
}
