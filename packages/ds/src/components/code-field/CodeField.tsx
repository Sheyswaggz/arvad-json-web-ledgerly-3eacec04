"use client";
import type { Ref } from "react";
import {
  Group,
  Input,
  TextField as AriaTextField,
  type TextFieldProps as AriaTextFieldProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import {
  FieldHelp,
  FieldLegend,
  type FieldTextProps,
} from "../field/FieldParts.js";
import {
  useFieldFrame,
  useFilled,
  type FieldFrameVariants,
} from "../field/frame.js";
import {
  codeFieldAttributes,
  codeFieldSlots,
  type CodeFieldVariantProps,
} from "./variants.js";

export interface CodeFieldProps
  extends
    Omit<
      AriaTextFieldProps,
      "className" | "style" | "children" | "maxLength" | "type"
    >,
    Omit<FieldFrameVariants, "appearance" | "placement">,
    CodeFieldVariantProps,
    FieldTextProps {
  /** How many characters the code has. Default 6. */
  length?: number;
  /** numeric (default) accepts digits only; alphanumeric accepts letters too. */
  characters?: "numeric" | "alphanumeric";
  className?: string;
  "data-ds-state"?: string;
  ref?: Ref<HTMLInputElement>;
}

/** A one-time code input drawn as cells; one real input underneath. */
export function CodeField({
  label,
  labelHidden,
  description,
  errorMessage,
  necessityIndicator,
  requiredText,
  optionalText,
  length = 6,
  characters = "numeric",
  appearance,
  case: labelCase,
  size,
  className,
  ref,
  "data-ds-state": dsState,
  ...rest
}: CodeFieldProps) {
  const { track, value } = useFilled(rest.value, rest.defaultValue);
  // The label always sits above the cells (the legend slot), whatever the system's label placement.
  const frame = useFieldFrame({
    labelHidden,
    appearance,
    case: labelCase,
    size,
    dsState,
    raised: true,
  });
  const pattern = characters === "numeric" ? /[^0-9]/g : /[^0-9a-z]/gi;
  const active = Math.min(value.length, length - 1);
  return (
    <AriaTextField
      autoComplete="one-time-code"
      {...rest}
      {...frame.rootProps}
      value={value}
      maxLength={length}
      className={cx(
        frame.className,
        codeFieldAttributes({ appearance }).className,
        className,
      )}
      onChange={(next) => {
        const clean = next.replace(pattern, "").slice(0, length).toUpperCase();
        track(clean);
        rest.onChange?.(clean);
      }}
    >
      <FieldLegend
        visuallyHidden={labelHidden}
        elementType="label"
        isRequired={rest.isRequired}
        necessityIndicator={necessityIndicator}
        requiredText={requiredText}
        optionalText={optionalText}
      >
        {label}
      </FieldLegend>
      <Group
        role="presentation"
        className={codeFieldSlots.cells}
        {...frame.controlProps}
      >
        {Array.from({ length }, (_, i) => (
          <span
            key={i}
            className={cx(
              codeFieldSlots.cell,
              i === active && codeFieldSlots.cellActive,
            )}
            aria-hidden="true"
          >
            {value[i] ?? ""}
          </span>
        ))}
        <Input
          ref={ref}
          className={codeFieldSlots.input}
          inputMode={characters === "numeric" ? "numeric" : "text"}
          pattern={characters === "numeric" ? "[0-9]*" : undefined}
        />
      </Group>
      <FieldHelp description={description} errorMessage={errorMessage} />
    </AriaTextField>
  );
}
