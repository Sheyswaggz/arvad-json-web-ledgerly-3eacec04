"use client";
import type { Ref } from "react";
import {
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  Heading,
  RangeCalendar as AriaRangeCalendar,
  Text,
  type DateValue,
  type RangeCalendarProps as AriaRangeCalendarProps,
} from "react-aria-components";
import { ChevronLeftIcon, ChevronRightIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { IconButton } from "../icon-button/IconButton.js";
import { calendarAttributes, calendarSlots } from "./variants.js";

export interface RangeCalendarProps<T extends DateValue> extends Omit<AriaRangeCalendarProps<T>, "className" | "style" | "children"> {
  /** Shown below the grid when the range is invalid. */
  errorMessage?: string;
  previousLabel?: string;
  nextLabel?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const COPY = { previous: "Previous month", next: "Next month" } as const;

/** A month grid for picking a start and an end date: the first press starts the range, the second ends it. */
export function RangeCalendar<T extends DateValue>({ errorMessage, previousLabel, nextLabel, className, ref, ...rest }: RangeCalendarProps<T>) {
  const { className: root, ...data } = calendarAttributes({});
  return (
    <AriaRangeCalendar ref={ref} {...rest} {...data} className={cx(root, className)}>
      {({ isInvalid }) => (
        <>
          <header className={calendarSlots.header}>
            <IconButton slot="previous" size="sm" label={previousLabel ?? COPY.previous}>
              <ChevronLeftIcon />
            </IconButton>
            <Heading className={calendarSlots.heading} />
            <IconButton slot="next" size="sm" label={nextLabel ?? COPY.next}>
              <ChevronRightIcon />
            </IconButton>
          </header>
          <div className={calendarSlots.viewport}>
            <CalendarGrid className={calendarSlots.grid}>
              <CalendarGridHeader>{(day) => <CalendarHeaderCell className={calendarSlots.weekday}>{day}</CalendarHeaderCell>}</CalendarGridHeader>
              <CalendarGridBody>
                {(date) => (
                  <CalendarCell
                    date={date}
                    className={({ isToday, isUnavailable, isOutsideMonth }) =>
                      cx(calendarSlots.cell, isToday && calendarSlots.cellToday, isUnavailable && calendarSlots.cellUnavailable, isOutsideMonth && calendarSlots.cellOutside)
                    }
                  />
                )}
              </CalendarGridBody>
            </CalendarGrid>
          </div>
          {isInvalid && errorMessage && (
            <Text slot="errorMessage" className={calendarSlots.error}>
              {errorMessage}
            </Text>
          )}
        </>
      )}
    </AriaRangeCalendar>
  );
}
