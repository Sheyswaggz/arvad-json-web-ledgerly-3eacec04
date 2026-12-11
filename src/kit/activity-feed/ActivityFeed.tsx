import {
  Avatar,
  Button,
  EmptyState,
  ErrorState,
  Link,
  Skeleton,
  Text,
  Tooltip,
  TooltipTrigger,
} from "@app/ds";
import * as Icons from "@app/ds/icons";
import { HistoryIcon, ZapIcon, type IconId } from "@app/ds/icons";
import { useId, type ComponentType, type ReactNode } from "react";
import { Focusable, VisuallyHidden } from "react-aria-components";
import { absoluteTime, dayHeading, dayKey, entryTime, prepareFeed } from "./feed";
import "./ActivityFeed.css";

export type ActivityTone = "neutral" | "primary" | "info" | "success" | "warning" | "danger";

/** A field that changed value, shown as "Status: Open → Done". */
export interface ActivityChange {
  /** The field's label. */
  field: string;
  /** The value before; null or absent when the field was empty. */
  from?: string | null;
  /** The value after; null or absent when the field was cleared. */
  to?: string | null;
}

/** One thing that happened: who did what to which record, and when. */
export interface ActivityFeedEntry {
  id: string;
  /** The person's name, or null when the system acted. */
  actor: string | null;
  /** What they did, read after the actor's name: "moved", "commented on". */
  summary: ReactNode;
  /** The record's title, read after the summary. */
  record?: string | null;
  /** Where the record opens; the title is plain text without it. */
  href?: string;
  /**
   * The kind of event: an icon on the actor's avatar (or in the system mark), its tone, and its accessible name
   * ("Item completed"); without a label the icon is decorative.
   */
  kind?: { icon: IconId; tone?: ActivityTone; label?: string };
  /** When it happened, ISO 8601. */
  at: string;
  /** Free text under the sentence, such as a comment's first line. */
  detail?: ReactNode;
  /** Field changes under the sentence. */
  changes?: readonly ActivityChange[];
}

/** Every visible string, with English defaults. */
export interface ActivityFeedLabels {
  today: string;
  yesterday: string;
  /** The actor's name when the system acted. */
  system: string;
  viewAll: string;
  /** The list's name when it is not grouped by day. */
  feed: string;
  justNow: string;
  /** Read before a change's old value by screen readers. */
  changeFrom: string;
  /** Read before a change's new value by screen readers; shown as an arrow. */
  changeTo: string;
  /** A change's empty old or new value. */
  emptyValue: string;
  emptyTitle: string;
  emptyBody: string;
  loading: string;
  errorTitle: string;
  errorBody: string;
  retry: string;
}

export const activityFeedLabels: ActivityFeedLabels = {
  today: "Today",
  yesterday: "Yesterday",
  system: "System",
  viewAll: "View all activity",
  feed: "Activity",
  justNow: "just now",
  changeFrom: "from",
  changeTo: "to",
  emptyValue: "None",
  emptyTitle: "No activity yet",
  emptyBody: "Changes people make to records appear here, newest first.",
  loading: "Loading activity",
  errorTitle: "Activity could not load",
  errorBody: "Check the connection and try again.",
  retry: "Try again",
};

export interface ActivityFeedProps {
  /** The entries in any order; the feed shows them newest first. */
  entries: readonly ActivityFeedEntry[];
  /** The current instant, ISO 8601: relative times and Today and Yesterday count from it. */
  now: string;
  /** compact for a dashboard card or side panel; comfortable for a page, with a timeline rule. Default comfortable. */
  density?: "compact" | "comfortable";
  /** Day headings over each local date, or one list. Default day. */
  groupBy?: "day" | "none";
  /** Show at most this many entries, newest first. */
  limit?: number;
  /** The full activity page; adds a "View all" link under the entries. */
  viewAllHref?: string;
  /** ready shows the entries (or the empty state); loading a skeleton; error a retry. Default ready. */
  state?: "ready" | "loading" | "error";
  /** Called by the error state's retry button; the button shows only when this is set. */
  onRetry?: () => void;
  /** The level of the day headings and of the empty and error titles. Default 3. */
  headingLevel?: 2 | 3 | 4;
  /** The IANA time zone dates are read in. Default the viewer's own. */
  timeZone?: string;
  /** The locale for dates and relative times. Default en-US. */
  locale?: string;
  labels?: Partial<ActivityFeedLabels>;
  /** The empty state's illustration (the app's first-run drawing); without it the empty state shows its icon. */
  emptyIllustration?: ReactNode;
}

const ICONS_BY_NAME = Icons as unknown as Record<string, ComponentType<Icons.IconProps>>;
const pascal = (id: string) =>
  id.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());

function KindIcon({ id }: { id: IconId }) {
  const Icon = ICONS_BY_NAME[`${pascal(id)}Icon`];
  return Icon ? <Icon /> : null;
}

/** The system mark is an image named by the kind's label, else hidden from assistive technology. */
const kindName = (kind: ActivityFeedEntry["kind"]) =>
  kind?.label ? { role: "img", "aria-label": kind.label } : { "aria-hidden": true as const };

/** A time-ordered stream of who did what to which record, grouped under day headings. */
export function ActivityFeed({
  entries,
  now,
  density = "comfortable",
  groupBy = "day",
  limit,
  viewAllHref,
  state = "ready",
  onRetry,
  headingLevel = 3,
  timeZone,
  locale = "en-US",
  labels: labelOverrides,
  emptyIllustration,
}: ActivityFeedProps) {
  const labels = { ...activityFeedLabels, ...labelOverrides };
  const baseId = useId();

  if (state === "loading")
    return (
      <div className="kit-activity-feed" data-density={density} aria-busy="true">
        <VisuallyHidden>{labels.loading}</VisuallyHidden>
        <div className="kit-activity-feed-list">
          {Array.from({ length: Math.min(limit ?? 5, 6) }, (_, i) => (
            <div key={i} className="kit-activity-feed-entry">
              <Skeleton shape="circle" className="kit-activity-feed-mark" />
              <Skeleton shape="text" lines={2} className="kit-activity-feed-body" />
            </div>
          ))}
        </div>
      </div>
    );

  if (state === "error")
    return (
      <ErrorState
        size="section"
        headingLevel={headingLevel}
        title={labels.errorTitle}
        actions={
          onRetry && (
            <Button emphasis="outlined" onPress={onRetry}>
              {labels.retry}
            </Button>
          )
        }
      >
        {labels.errorBody}
      </ErrorState>
    );

  const feed = prepareFeed(entries, { groupBy, limit, timeZone });
  if (!feed.total)
    return (
      <EmptyState
        size="section"
        headingLevel={headingLevel}
        title={labels.emptyTitle}
        illustration={emptyIllustration}
        icon={<HistoryIcon />}
      >
        {labels.emptyBody}
      </EmptyState>
    );

  const Heading = `h${headingLevel}` as const;
  const todayKey = dayKey(now, timeZone);
  const timeOptions = { locale, timeZone, justNow: labels.justNow };
  return (
    <div className="kit-activity-feed" data-density={density}>
      {feed.groups.map((group) => {
        const headingId = `${baseId}-${group.key}`;
        return (
          <div key={group.key} className="kit-activity-feed-group">
            {groupBy === "day" && (
              <Heading id={headingId} className="kit-activity-feed-heading">
                {dayHeading(group.key, todayKey, { ...labels, locale })}
              </Heading>
            )}
            <ol
              className="kit-activity-feed-list"
              aria-labelledby={groupBy === "day" ? headingId : undefined}
              aria-label={groupBy === "day" ? undefined : labels.feed}
            >
              {group.entries.map((entry) => (
                <Entry
                  key={entry.id}
                  entry={entry}
                  labels={labels}
                  density={density}
                  time={entryTime(entry.at, now, groupBy === "day", timeOptions)}
                  absolute={absoluteTime(entry.at, locale, timeZone)}
                />
              ))}
            </ol>
          </div>
        );
      })}
      {viewAllHref && (
        <div className="kit-activity-feed-footer">
          <Link href={viewAllHref}>{labels.viewAll}</Link>
        </div>
      )}
    </div>
  );
}

interface EntryProps {
  entry: ActivityFeedEntry;
  labels: ActivityFeedLabels;
  density: "compact" | "comfortable";
  time: string;
  absolute: string;
}

function Entry({ entry, labels, density, time, absolute }: EntryProps) {
  const { actor, kind, record, href, changes, detail } = entry;
  return (
    <li className="kit-activity-feed-entry">
      <span className="kit-activity-feed-mark">
        {actor ? (
          <Avatar
            name={actor}
            size={density === "compact" ? "sm" : "md"}
            decorative
            badge={
              kind && density === "comfortable"
                ? {
                    icon: <KindIcon id={kind.icon} />,
                    tone: kind.tone ?? "neutral",
                    label: kind.label,
                  }
                : undefined
            }
          />
        ) : (
          <span
            className="kit-activity-feed-system"
            data-tone={kind?.tone ?? "neutral"}
            {...kindName(kind)}
          >
            {kind ? <KindIcon id={kind.icon} /> : <ZapIcon />}
          </span>
        )}
      </span>
      <div className="kit-activity-feed-body">
        <Text
          as="p"
          role={density === "compact" ? "body.sm" : "body.md"}
          className="kit-activity-feed-sentence"
        >
          <span className="kit-activity-feed-actor">{actor ?? labels.system}</span> {entry.summary}
          {record && (
            <>
              {" "}
              {href ? (
                <Link href={href} context="inline">
                  {record}
                </Link>
              ) : (
                <span className="kit-activity-feed-record">{record}</span>
              )}
            </>
          )}{" "}
          <span className="kit-activity-feed-when">
            <span className="kit-activity-feed-separator" aria-hidden="true">
              {"· "}
            </span>
            <TooltipTrigger>
              <Focusable>
                <time className="kit-activity-feed-time" dateTime={entry.at} tabIndex={0}>
                  {time}
                </time>
              </Focusable>
              <Tooltip>{absolute}</Tooltip>
            </TooltipTrigger>
          </span>
        </Text>
        {changes && changes.length > 0 && (
          <ul className="kit-activity-feed-changes">
            {changes.map((change, i) => (
              <li key={`${i}-${change.field}`} className="kit-activity-feed-change">
                <span className="kit-activity-feed-field">{change.field}:</span>{" "}
                <VisuallyHidden>{labels.changeFrom} </VisuallyHidden>
                <span className="kit-activity-feed-from">{change.from || labels.emptyValue}</span>
                <span className="kit-activity-feed-arrow" aria-hidden="true">
                  <Icons.ArrowRightIcon />
                </span>
                <VisuallyHidden> {labels.changeTo} </VisuallyHidden>
                <span className="kit-activity-feed-to">{change.to || labels.emptyValue}</span>
              </li>
            ))}
          </ul>
        )}
        {detail && (
          <Text as="div" role="body.sm" tone="secondary" className="kit-activity-feed-detail">
            {detail}
          </Text>
        )}
      </div>
    </li>
  );
}
