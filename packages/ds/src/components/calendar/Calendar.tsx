"use client";
import type { Ref } from "react";
import {
  Calendar as AriaCalendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  Heading,
  Text,
  type CalendarProps as AriaCalendarProps,
  type DateValue,
} from "react-aria-components";
import { ChevronLeftIcon, ChevronRightIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { IconButton } from "../icon-button/IconButton.js";
import { calendarAttributes, calendarSlots } from "./variants.js";

export interface CalendarProps<T extends DateValue> extends Omit<AriaCalendarProps<T>, "className" | "style" | "children"> {
  /** Shown below the grid when the calendar is invalid. */
  errorMessage?: string;
  /** Override the month buttons' accessible names. */
  previousLabel?: string;
  nextLabel?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const COPY = { previous: "Previous month", next: "Next month" } as const;

/** A month grid for picking one date. */
export function Calendar<T extends DateValue>({ errorMessage, previousLabel, nextLabel, className, ref, ...rest }: CalendarProps<T>) {
  const { className: root, ...data } = calendarAttributes({});
  return (
    <AriaCalendar ref={ref} {...rest} {...data} className={cx(root, className)}>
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
                    cx(
                      calendarSlots.cell,
                      isToday && calendarSlots.cellToday,
                      isUnavailable && calendarSlots.cellUnavailable,
                      isOutsideMonth && calendarSlots.cellOutside,
                    )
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
    </AriaCalendar>
  );
}
