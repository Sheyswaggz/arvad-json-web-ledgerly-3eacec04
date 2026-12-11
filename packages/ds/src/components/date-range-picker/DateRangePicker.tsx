"use client";
import type { Ref } from "react";
import {
  DateInput,
  DateRangePicker as AriaDateRangePicker,
  DateSegment,
  Dialog,
  Popover,
  type DateRangePickerProps as AriaDateRangePickerProps,
  type DateValue,
} from "react-aria-components";
import { CalendarIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { RangeCalendar } from "../calendar/RangeCalendar.js";
import {
  FieldAction,
  FieldControl,
  FieldHelp,
  FieldLabel,
  type FieldTextProps,
} from "../field/FieldParts.js";
import { useFieldFrame, type FieldFrameVariants } from "../field/frame.js";
import { fieldSlots } from "../field/variants.js";
import {
  dateRangePickerAttributes,
  dateRangePickerCopy,
  dateRangePickerSlots,
} from "./variants.js";

export interface DateRangePickerProps<T extends DateValue>
  extends
    Omit<AriaDateRangePickerProps<T>, "className" | "style" | "children">,
    FieldFrameVariants,
    FieldTextProps {
  /** Overrides the calendar button's accessible name. */
  openLabel?: string;
  className?: string;
  "data-ds-state"?: string;
  ref?: Ref<HTMLDivElement>;
}

function Segments({ slot }: { slot: "start" | "end" }) {
  return (
    <DateInput
      slot={slot}
      className={cx(fieldSlots.input, fieldSlots.segments)}
    >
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
  );
}

/** A start and an end date with typed segments and a range calendar popover. See GUIDE.md. */
export function DateRangePicker<T extends DateValue>({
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
}: DateRangePickerProps<T>) {
  // The segments always show the dates' format, so a floating label stays raised.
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
  const popover = dateRangePickerAttributes({});
  return (
    <AriaDateRangePicker
      ref={ref}
      {...rest}
      {...frame.rootProps}
      className={cx(frame.className, className)}
    >
      {!frame.floating && fieldLabel}
      <FieldControl group {...frame.controlProps}>
        <span className={fieldSlots.inputArea}>
          {frame.floating && fieldLabel}
          <Segments slot="start" />
          {/* React Aria names the two inputs start and end date, so the word between them is decoration. */}
          <span className={dateRangePickerSlots.separator} aria-hidden="true">
            {dateRangePickerCopy.separator}
          </span>
          <Segments slot="end" />
        </span>
        <FieldAction aria-label={openLabel ?? dateRangePickerCopy.open}>
          <CalendarIcon />
        </FieldAction>
      </FieldControl>
      <FieldHelp description={description} errorMessage={errorMessage} />
      <Popover offset={4} placement="bottom start" {...popover}>
        <Dialog className={dateRangePickerSlots.dialog}>
          <RangeCalendar />
        </Dialog>
      </Popover>
    </AriaDateRangePicker>
  );
}
