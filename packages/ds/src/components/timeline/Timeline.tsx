"use client";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import { Button, Link } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { Skeleton } from "../skeleton/Skeleton.js";
import { timelineAttributes, timelineCopy, timelineSlots } from "./variants.js";

export type TimelineTone = "neutral" | "primary" | "success" | "warning" | "danger" | "info";

export interface TimelineEvent {
  id: string;
  title: ReactNode;
  /** When it happened; pass a <time> element or text. */
  time?: ReactNode;
  description?: ReactNode;
  /** The marker's tone. Default neutral. */
  tone?: TimelineTone;
  /** An icon in the marker; a dot when absent. */
  icon?: ReactNode;
  /** Makes the whole row a link to the record. Keep the title plain text: the row is the link. */
  href?: string;
}

export interface TimelineProps extends Omit<HTMLAttributes<HTMLOListElement>, "className" | "style" | "children"> {
  events: TimelineEvent[];
  /** Opens an event's record: the whole row is one press target (pointer, Enter, Space), one tab stop per row. */
  onAction?: (id: string) => void;
  /** loading shows placeholder events in place of the events. */
  state?: "ready" | "loading";
  /** How many placeholder events show while loading. Default 3. */
  loadingEvents?: number;
  /** What screen readers hear while loading. Default "Loading activity". */
  loadingLabel?: string;
  className?: string;
  ref?: Ref<HTMLOListElement>;
}

const MARKER = {
  neutral: [timelineSlots.markerNeutral, timelineSlots.dotNeutral],
  primary: [timelineSlots.markerPrimary, timelineSlots.dotPrimary],
  success: [timelineSlots.markerSuccess, timelineSlots.dotSuccess],
  warning: [timelineSlots.markerWarning, timelineSlots.dotWarning],
  danger: [timelineSlots.markerDanger, timelineSlots.dotDanger],
  info: [timelineSlots.markerInfo, timelineSlots.dotInfo],
} as const;

/** The marker, the line to the next event and the text. */
function EventParts({ event: e, last }: { event: TimelineEvent; last: boolean }) {
  const [marker, dot] = MARKER[e.tone ?? "neutral"];
  return (
    <>
      <span className={cx(timelineSlots.marker, marker)} aria-hidden="true">
        {e.icon ?? <span className={cx(timelineSlots.dot, dot)} />}
      </span>
      {!last && <span className={timelineSlots.line} aria-hidden="true" />}
      <span className={timelineSlots.content}>
        <span className={timelineSlots.title}>{e.title}</span>
        {e.time && <span className={timelineSlots.time}>{e.time}</span>}
        {e.description && <span className={timelineSlots.description}>{e.description}</span>}
      </span>
    </>
  );
}

/** Events in time order. With onAction or an event's href, each such row opens its record. */
export function Timeline({ events, onAction, state = "ready", loadingEvents = 3, loadingLabel = timelineCopy.loading, className, ref, ...rest }: TimelineProps) {
  const { className: root, ...data } = timelineAttributes({});
  if (state === "loading") {
    const count = Math.max(1, loadingEvents);
    return (
      <ol ref={ref} {...rest} {...data} aria-busy="true" className={cx(root, className)}>
        <li className="ds-visually-hidden">{loadingLabel}</li>
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className={timelineSlots.event} aria-hidden="true">
            <span className={timelineSlots.marker}>
              <Skeleton shape="fill" />
            </span>
            {i < count - 1 && <span className={timelineSlots.line} />}
            <span className={timelineSlots.content}>
              <Skeleton lines={1} role="label.lg" width={i % 2 ? "half" : "long"} />
              <Skeleton lines={1} role="caption" width="short" />
            </span>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <ol ref={ref} {...rest} {...data} className={cx(root, className)}>
      {events.map((e, i) => {
        const parts = <EventParts event={e} last={i === events.length - 1} />;
        const press = onAction ? () => onAction(e.id) : undefined;
        // A row that opens a record is one link or button holding the whole event: one tab stop per row.
        const pressable = cx(timelineSlots.event, timelineSlots.action);
        if (e.href !== undefined)
          return (
            <li key={e.id} className={timelineSlots.item}>
              <Link href={e.href} onPress={press} className={pressable}>
                {parts}
              </Link>
            </li>
          );
        if (press)
          return (
            <li key={e.id} className={timelineSlots.item}>
              <Button onPress={press} className={pressable}>
                {parts}
              </Button>
            </li>
          );
        return (
          <li key={e.id} className={timelineSlots.event}>
            {parts}
          </li>
        );
      })}
    </ol>
  );
}
