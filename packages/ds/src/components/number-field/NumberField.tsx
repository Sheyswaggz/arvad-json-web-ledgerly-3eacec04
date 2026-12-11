"use client";
import { useState, type Ref } from "react";
import {
  Input,
  NumberField as AriaNumberField,
  type NumberFieldProps as AriaNumberFieldProps,
} from "react-aria-components";
import { MinusIcon, PlusIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import {
  FieldAction,
  FieldControl,
  FieldHelp,
  FieldLabel,
  type FieldTextProps,
} from "../field/FieldParts.js";
import { useFieldFrame, type FieldFrameVariants } from "../field/frame.js";
import { fieldSlots } from "../field/variants.js";
import { numberFieldAttributes, numberFieldSlots } from "./variants.js";

export interface NumberFieldProps
  extends
    Omit<AriaNumberFieldProps, "className" | "style" | "children">,
    FieldFrameVariants,
    FieldTextProps {
  placeholder?: string;
  /** Override the stepper buttons' accessible names. */
  decrementLabel?: string;
  incrementLabel?: string;
  className?: string;
  "data-ds-state"?: string;
  ref?: Ref<HTMLInputElement>;
}

const COPY = { decrement: "Decrease", increment: "Increase" } as const;

/** A numeric input with steppers, formatted for the locale. */
export function NumberField({
  label,
  labelHidden,
  description,
  errorMessage,
  necessityIndicator,
  requiredText,
  optionalText,
  placeholder,
  decrementLabel,
  incrementLabel,
  appearance,
  placement,
  case: labelCase,
  size,
  className,
  ref,
  "data-ds-state": dsState,
  ...rest
}: NumberFieldProps) {
  const [own, setOwn] = useState(rest.defaultValue);
  const value = rest.value ?? own;
  const frame = useFieldFrame({
    labelHidden,
    appearance,
    placement,
    case: labelCase,
    size,
    dsState,
    filled: value !== undefined && !Number.isNaN(value),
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
    <AriaNumberField
      {...rest}
      {...frame.rootProps}
      className={cx(
        frame.className,
        numberFieldAttributes({}).className,
        className,
      )}
      onChange={(next) => {
        setOwn(next);
        rest.onChange?.(next);
      }}
    >
      {!frame.floating && fieldLabel}
      <FieldControl group {...frame.controlProps}>
        <span className={fieldSlots.inputArea}>
          {frame.floating && fieldLabel}
          <Input
            ref={ref}
            className={cx(fieldSlots.input, numberFieldSlots.input)}
            placeholder={placeholder}
          />
        </span>
        <FieldAction
          slot="decrement"
          aria-label={decrementLabel ?? COPY.decrement}
        >
          <MinusIcon />
        </FieldAction>
        <FieldAction
          slot="increment"
          aria-label={incrementLabel ?? COPY.increment}
        >
          <PlusIcon />
        </FieldAction>
      </FieldControl>
      <FieldHelp description={description} errorMessage={errorMessage} />
    </AriaNumberField>
  );
}
