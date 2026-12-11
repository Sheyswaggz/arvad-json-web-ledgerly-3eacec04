"use client";
import type { Ref } from "react";
import {
  DateInput,
  DatePicker as AriaDatePicker,
  DateSegment,
  Dialog,
  Popover,
  type DatePickerProps as AriaDatePickerProps,
  type DateValue,
} from "react-aria-components";
import { CalendarIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { Calendar } from "../calendar/Calendar.js";
import {
  FieldAction,
  FieldControl,
  FieldHelp,
  FieldLabel,
  type FieldTextProps,
} from "../field/FieldParts.js";
import { useFieldFrame, type FieldFrameVariants } from "../field/frame.js";
import { fieldSlots } from "../field/variants.js";
import { datePickerAttributes, datePickerSlots } from "./variants.js";

export interface DatePickerProps<T extends DateValue>
  extends
    Omit<AriaDatePickerProps<T>, "className" | "style" | "children">,
    FieldFrameVariants,
    FieldTextProps {
  /** Overrides the calendar button's accessible name. */
  openLabel?: string;
  className?: string;
  "data-ds-state"?: string;
  ref?: Ref<HTMLDivElement>;
}

const COPY = { open: "Choose a date" } as const;

/** A date input with typed segments and a calendar popover. */
export function DatePicker<T extends DateValue>({
  label,
  labelHidden,
  description,
  errorMessage,
  necessityIndicator,
  requiredText,
  optionalText,
  openLabel,
  appearance,
  placement,
  case: labelCase,
  size,
  className,
  ref,
  "data-ds-state": dsState,
  ...rest
}: DatePickerProps<T>) {
  // The segments always show the date's format, so a floating label stays raised.
  const frame = useFieldFrame({
    labelHidden,
    appearance,
    placement,
    case: labelCase,
    size,
    dsState,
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
  const popover = datePickerAttributes({});
  return (
    <AriaDatePicker
      ref={ref}
      {...rest}
      {...frame.rootProps}
      className={cx(frame.className, className)}
    >
      {!frame.floating && fieldLabel}
      <FieldControl group {...frame.controlProps}>
        <span className={fieldSlots.inputArea}>
          {frame.floating && fieldLabel}
          <DateInput className={cx(fieldSlots.input, fieldSlots.segments)}>
            {(segment) => (
              <DateSegment
                segment={segment}
                className={({ isPlaceholder }) =>
                  cx(
                    fieldSlots.segment,
                    segment.type === "literal" && fieldSlots.segmentLiteral,
                    isPlaceholder && fieldSlots.segmentPlaceholder,
                  )
                }
              />
            )}
          </DateInput>
        </span>
        <FieldAction aria-label={openLabel ?? COPY.open}>
          <CalendarIcon />
        </FieldAction>
      </FieldControl>
      <FieldHelp description={description} errorMessage={errorMessage} />
      <Popover offset={4} placement="bottom start" {...popover}>
        <Dialog className={datePickerSlots.dialog}>
          <Calendar />
        </Dialog>
      </Popover>
    </AriaDatePicker>
  );
}
