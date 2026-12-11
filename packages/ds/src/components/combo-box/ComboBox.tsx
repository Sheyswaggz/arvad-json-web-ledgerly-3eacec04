"use client";
import { useRef, useState, type ReactNode, type Ref } from "react";
import {
  ComboBox as AriaComboBox,
  Input,
  ListBox,
  type ComboBoxProps as AriaComboBoxProps,
} from "react-aria-components";
import { ChevronDownIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import {
  FieldAction,
  FieldAdornment,
  FieldControl,
  FieldHelp,
  FieldLabel,
  type FieldTextProps,
} from "../field/FieldParts.js";
import { useFieldFrame, type FieldFrameVariants } from "../field/frame.js";
import { fieldSlots } from "../field/variants.js";
import {
  SelectLoadingAdornment,
  SelectLoadingRow,
  SelectPopover,
} from "../select/Select.js";
import { selectSlots, type SelectVariantProps } from "../select/variants.js";
import { comboBoxAttributes, comboBoxCopy } from "./variants.js";

export interface ComboBoxProps<T extends object>
  extends
    Omit<AriaComboBoxProps<T>, "className" | "style" | "children">,
    FieldFrameVariants,
    FieldTextProps,
    SelectVariantProps {
  /** SelectItem elements, or a function of each item in items. */
  children: ReactNode | ((item: T) => ReactNode);
  placeholder?: string;
  /** A decorative icon before the input. */
  leadingIcon?: ReactNode;
  /** Overrides the open button's accessible name. */
  openLabel?: string;
  /** loading: suggestions are being fetched; the field shows a spinner and the open list a loading row. */
  state?: "ready" | "loading";
  /** What is loading. Default "Loading suggestions". */
  loadingLabel?: string;
  className?: string;
  "data-ds-state"?: string;
  ref?: Ref<HTMLDivElement>;
}

const COPY = { open: "Show suggestions" } as const;

/** A text input that filters a popover list; options are SelectItem. */
export function ComboBox<T extends object>({
  label,
  labelHidden,
  description,
  errorMessage,
  necessityIndicator,
  requiredText,
  optionalText,
  placeholder,
  leadingIcon,
  openLabel,
  children,
  selection,
  appearance,
  placement,
  case: labelCase,
  size,
  state = "ready",
  loadingLabel = comboBoxCopy.loading,
  className,
  ref,
  "data-ds-state": dsState,
  ...rest
}: ComboBoxProps<T>) {
  const loading = state === "loading";
  const [own, setOwn] = useState(rest.defaultInputValue ?? "");
  const text = rest.inputValue ?? own;
  const controlRef = useRef<HTMLDivElement>(null);
  const frame = useFieldFrame({
    labelHidden,
    appearance,
    placement,
    case: labelCase,
    size,
    dsState,
    filled:
      text.length > 0 ||
      rest.defaultSelectedKey != null ||
      rest.defaultValue != null,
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
    <AriaComboBox
      ref={ref}
      {...rest}
      {...(loading
        ? { items: [], defaultItems: undefined, allowsEmptyCollection: true }
        : {})}
      {...frame.rootProps}
      className={cx(
        frame.className,
        comboBoxAttributes({}).className,
        className,
      )}
      onInputChange={(next) => {
        setOwn(next);
        rest.onInputChange?.(next);
      }}
    >
      {!frame.floating && fieldLabel}
      <FieldControl ref={controlRef} {...frame.controlProps}>
        {leadingIcon && <FieldAdornment>{leadingIcon}</FieldAdornment>}
        <span className={fieldSlots.inputArea}>
          {frame.floating && fieldLabel}
          <Input className={fieldSlots.input} placeholder={placeholder} />
        </span>
        {loading && <SelectLoadingAdornment />}
        <FieldAction aria-label={openLabel ?? COPY.open}>
          <ChevronDownIcon />
        </FieldAction>
      </FieldControl>
      <FieldHelp description={description} errorMessage={errorMessage} />
      <SelectPopover selection={selection} triggerRef={controlRef}>
        <ListBox
          renderEmptyState={
            loading
              ? () => <SelectLoadingRow label={loadingLabel} />
              : undefined
          }
          className={selectSlots.list}
        >
          {loading ? [] : children}
        </ListBox>
      </SelectPopover>
    </AriaComboBox>
  );
}
