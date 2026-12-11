"use client";
import type { Ref } from "react";
import {
  Input,
  SearchField as AriaSearchField,
  type SearchFieldProps as AriaSearchFieldProps,
} from "react-aria-components";
import { CloseIcon, SearchIcon } from "../../icons/index.js";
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
import { searchFieldAttributes, searchFieldSlots } from "./variants.js";

export interface SearchFieldProps
  extends
    Omit<AriaSearchFieldProps, "className" | "style" | "children">,
    FieldFrameVariants,
    FieldTextProps {
  placeholder?: string;
  /** Overrides the clear button's accessible name. */
  clearLabel?: string;
  className?: string;
  "data-ds-state"?: string;
  ref?: Ref<HTMLInputElement>;
}

const COPY = { clear: "Clear search" } as const;

/** A search input; Escape clears it and Enter submits. */
export function SearchField({
  label,
  labelHidden,
  description,
  errorMessage,
  necessityIndicator,
  requiredText,
  optionalText,
  placeholder,
  clearLabel,
  appearance,
  placement,
  case: labelCase,
  size,
  className,
  ref,
  "data-ds-state": dsState,
  ...rest
}: SearchFieldProps) {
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
    <AriaSearchField
      {...rest}
      {...frame.rootProps}
      className={cx(
        frame.className,
        searchFieldAttributes({}).className,
        className,
      )}
      onChange={(value) => {
        track(value);
        rest.onChange?.(value);
      }}
      onClear={() => {
        track("");
        rest.onClear?.();
      }}
    >
      {!frame.floating && fieldLabel}
      <FieldControl {...frame.controlProps}>
        <FieldAdornment>
          <SearchIcon />
        </FieldAdornment>
        <span className={fieldSlots.inputArea}>
          {frame.floating && fieldLabel}
          <Input
            ref={ref}
            className={cx(fieldSlots.input, searchFieldSlots.input)}
            placeholder={placeholder}
          />
        </span>
        {filled && (
          <FieldAction aria-label={clearLabel ?? COPY.clear}>
            <CloseIcon />
          </FieldAction>
        )}
      </FieldControl>
      <FieldHelp description={description} errorMessage={errorMessage} />
    </AriaSearchField>
  );
}
