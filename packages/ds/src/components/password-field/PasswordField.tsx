"use client";
import { useState, type Ref } from "react";
import {
  Input,
  TextField as AriaTextField,
  type TextFieldProps as AriaTextFieldProps,
} from "react-aria-components";
import { EyeIcon, EyeOffIcon, LockIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import {
  FieldAction,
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
import { passwordFieldAttributes } from "./variants.js";

export interface PasswordFieldProps
  extends
    Omit<AriaTextFieldProps, "className" | "style" | "children" | "type">,
    FieldFrameVariants,
    FieldTextProps {
  placeholder?: string;
  /** Overrides the reveal button's names. */
  showLabel?: string;
  hideLabel?: string;
  className?: string;
  "data-ds-state"?: string;
  ref?: Ref<HTMLInputElement>;
}

const COPY = { show: "Show password", hide: "Hide password" } as const;

/** A password input with a show and hide button. */
export function PasswordField({
  label,
  labelHidden,
  description,
  errorMessage,
  necessityIndicator,
  requiredText,
  optionalText,
  placeholder,
  showLabel,
  hideLabel,
  appearance,
  placement,
  case: labelCase,
  size,
  className,
  ref,
  "data-ds-state": dsState,
  ...rest
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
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
      autoComplete="current-password"
      {...rest}
      {...frame.rootProps}
      type={visible ? "text" : "password"}
      className={cx(
        frame.className,
        passwordFieldAttributes({}).className,
        className,
      )}
      onChange={(value) => {
        track(value);
        rest.onChange?.(value);
      }}
    >
      {!frame.floating && fieldLabel}
      <FieldControl {...frame.controlProps}>
        <FieldAdornment>
          <LockIcon />
        </FieldAdornment>
        <span className={fieldSlots.inputArea}>
          {frame.floating && fieldLabel}
          <Input
            ref={ref}
            className={fieldSlots.input}
            placeholder={placeholder}
          />
        </span>
        <FieldAction
          aria-label={
            visible ? (hideLabel ?? COPY.hide) : (showLabel ?? COPY.show)
          }
          isDisabled={rest.isDisabled}
          onPress={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </FieldAction>
      </FieldControl>
      <FieldHelp description={description} errorMessage={errorMessage} />
    </AriaTextField>
  );
}
