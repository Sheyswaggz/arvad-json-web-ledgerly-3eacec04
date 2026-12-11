import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Heading,
  IconButton,
  Link,
  Skeleton,
  Text,
  Tooltip,
  TooltipTrigger,
} from "@app/ds";
import { BellIcon, CheckIcon } from "@app/ds/icons";
import { useEffect, useId, useMemo, useRef, type ReactNode } from "react";
import { focusAfterMarkRead, groupNotifications, type Dated } from "./group";
import { absoluteTime, relativeTime } from "./time";
import "./NotificationInbox.css";

export interface NotificationItem extends Dated {
  /** Unique within the list; passed back to onMarkRead and onOpen. */
  id: string;
  /** What happened, as a sentence. The row is one link, so the message holds no links or buttons of its own. */
  message: ReactNode;
  /** The person who acted, drawn as an initials avatar; system notifications show a bell instead. */
  actor?: string;
  /** The record the notification is about; the row becomes a link to it. */
  href?: string;
  /** When it happened, as an ISO string. */
  createdAt: string;
  /** Read items sit under Earlier, unread ones under New. */
  read: boolean;
}

export interface NotificationInboxLabels {
  /** The heading over unread items. */
  newGroup: string;
  /** The heading over read items. */
  earlier: string;
  markAllRead: string;
  markRead: string;
  /** Read before an unread row's message, so the state is part of the row's name. */
  unread: string;
  /** The unread count, beside the New heading and in the status line screen readers hear. */
  unreadSummary: (count: number) => string;
  /** The status line once nothing is unread. */
  allRead: string;
  emptyTitle: string;
  emptyBody: string;
  loading: string;
  errorTitle: string;
  errorBody: string;
  retry: string;
}

export const notificationInboxLabels: NotificationInboxLabels = {
  newGroup: "New",
  earlier: "Earlier",
  markAllRead: "Mark all read",
  markRead: "Mark as read",
  unread: "Unread",
  unreadSummary: (count) => `${count} unread`,
  allRead: "All notifications read",
  emptyTitle: "You're all caught up",
  emptyBody: "Notifications about your work appear here.",
  loading: "Loading notifications",
  errorTitle: "Notifications didn't load",
  errorBody: "Check your connection, then try again.",
  retry: "Try again",
};

export interface NotificationInboxProps {
  /** Every notification, in any order; the inbox groups and sorts them. */
  items: readonly NotificationItem[];
  /** The app's clock as an ISO string, so relative times are the same on the server and in the browser. */
  now: string;
  /** Marks one notification read; the inbox moves focus to the next unread row once the item turns read. */
  onMarkRead: (id: string) => void;
  /** Marks every notification read; shown only while something is unread. */
  onMarkAllRead: () => void;
  /** Called when a row's link is followed, before navigation; apps usually mark the item read here. */
  onOpen?: (id: string) => void;
  /** "loading" shows skeleton rows, "error" the error state with onRetry. Default "ready". */
  state?: "ready" | "loading" | "error";
  /** The error state's Try again action; without it the error state has no action. */
  onRetry?: () => void;
  /** Overrides for the English defaults in notificationInboxLabels. */
  labels?: Partial<NotificationInboxLabels>;
  /** The level of the New and Earlier headings in the page outline. Default 2. */
  headingLevel?: 2 | 3 | 4;
  /** The locale of relative and absolute times. Default "en-US". */
  locale?: string;
  /** The time zone of absolute times; the runtime's when absent. */
  timeZone?: string;
  /** The empty state's illustration (the app's inbox-zero drawing); without it the empty state shows its icon. */
  emptyIllustration?: ReactNode;
}

interface PendingFocus {
  /** The item that must turn read (or "all") before focus moves. */
  waitFor: string;
  /** The row whose Mark as read button takes focus; null for the Earlier heading. */
  target: string | null;
}

const SKELETON_ROWS = 4;

/** An app's notification list: New and Earlier, read state, mark one or all read, empty, loading and error. */
export function NotificationInbox({
  items,
  now,
  onMarkRead,
  onMarkAllRead,
  onOpen,
  state = "ready",
  onRetry,
  labels: overrides,
  headingLevel = 2,
  locale = "en-US",
  timeZone,
  emptyIllustration,
}: NotificationInboxProps) {
  const labels = { ...notificationInboxLabels, ...overrides };
  const { unread, read } = useMemo(() => groupNotifications(items), [items]);
  const markButtons = useRef(new Map<string, HTMLButtonElement>());
  const earlierHeading = useRef<HTMLHeadingElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const pending = useRef<PendingFocus | null>(null);
  const newId = useId();
  const earlierId = useId();

  // The pressed button leaves the page with its row, so focus moves only once the parent's update lands.
  useEffect(() => {
    const next = pending.current;
    if (!next) return;
    const waiting =
      next.waitFor === "all" ? unread.length > 0 : unread.some((i) => i.id === next.waitFor);
    if (waiting) return;
    pending.current = null;
    const button = next.target ? markButtons.current.get(next.target) : undefined;
    (button ?? earlierHeading.current ?? root.current)?.focus();
  }, [unread]);

  if (state === "loading")
    return (
      <div className="kit-inbox" aria-busy="true">
        <span role="status" className="ds-visually-hidden">
          {labels.loading}
        </span>
        <div className="kit-inbox-group" aria-hidden="true">
          <div className="kit-inbox-group-header">
            <Skeleton shape="text" lines={1} className="kit-inbox-skeleton-heading" />
          </div>
          <ul className="kit-inbox-list">
            {Array.from({ length: SKELETON_ROWS }, (_, i) => (
              <li key={i} className="kit-inbox-row">
                <span className="kit-inbox-marker" />
                <Skeleton shape="circle" className="kit-inbox-skeleton-avatar" />
                <Skeleton shape="text" lines={2} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    );

  if (state === "error")
    return (
      <ErrorState
        title={labels.errorTitle}
        headingLevel={headingLevel}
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

  if (items.length === 0)
    return (
      <EmptyState
        title={labels.emptyTitle}
        headingLevel={headingLevel}
        illustration={emptyIllustration}
        icon={<BellIcon />}
      >
        {labels.emptyBody}
      </EmptyState>
    );

  const markRead = (id: string) => {
    pending.current = {
      waitFor: id,
      target: focusAfterMarkRead(
        unread.map((i) => i.id),
        id,
      ),
    };
    onMarkRead(id);
  };
  const markAllRead = () => {
    pending.current = { waitFor: "all", target: null };
    onMarkAllRead();
  };
  const row = (item: NotificationItem) => (
    <NotificationRow
      key={item.id}
      item={item}
      now={now}
      labels={labels}
      locale={locale}
      timeZone={timeZone}
      onOpen={onOpen}
      onMarkRead={markRead}
      buttonRef={(el) => {
        if (el) markButtons.current.set(item.id, el);
        else markButtons.current.delete(item.id);
      }}
    />
  );

  return (
    <div className="kit-inbox" ref={root} tabIndex={-1}>
      <span role="status" className="ds-visually-hidden">
        {unread.length ? labels.unreadSummary(unread.length) : labels.allRead}
      </span>
      {unread.length > 0 && (
        <section className="kit-inbox-group" aria-labelledby={newId}>
          <div className="kit-inbox-group-header">
            <Heading level={headingLevel} role="title.sm" id={newId}>
              {labels.newGroup}
            </Heading>
            <Badge
              kind="count"
              tone="primary"
              emphasis="tonal"
              count={unread.length}
              label={labels.unreadSummary(unread.length)}
            />
            <span className="kit-inbox-group-action">
              <Button emphasis="text" size="sm" leadingIcon={<CheckIcon />} onPress={markAllRead}>
                {labels.markAllRead}
              </Button>
            </span>
          </div>
          <ul className="kit-inbox-list">{unread.map(row)}</ul>
        </section>
      )}
      {read.length > 0 && (
        <section className="kit-inbox-group" aria-labelledby={earlierId}>
          <div className="kit-inbox-group-header">
            <Heading
              level={headingLevel}
              role="title.sm"
              id={earlierId}
              ref={earlierHeading}
              tabIndex={-1}
            >
              {labels.earlier}
            </Heading>
          </div>
          <ul className="kit-inbox-list">{read.map(row)}</ul>
        </section>
      )}
    </div>
  );
}

interface NotificationRowProps {
  item: NotificationItem;
  now: string;
  labels: NotificationInboxLabels;
  locale: string;
  timeZone: string | undefined;
  onOpen: ((id: string) => void) | undefined;
  onMarkRead: (id: string) => void;
  buttonRef: (el: HTMLButtonElement | null) => void;
}

function NotificationRow({
  item,
  now,
  labels,
  locale,
  timeZone,
  onOpen,
  onMarkRead,
  buttonRef,
}: NotificationRowProps) {
  const messageId = useId();
  const timeId = useId();
  const unread = !item.read;
  const absolute = absoluteTime(item.createdAt, locale, timeZone);
  const message = (
    <>
      {unread && <span className="ds-visually-hidden">{`${labels.unread}: `}</span>}
      {item.message}
    </>
  );
  return (
    <li
      className="kit-inbox-row"
      data-unread={unread ? "" : undefined}
      data-linked={item.href ? "" : undefined}
    >
      <span className="kit-inbox-marker">{unread && <Badge kind="dot" tone="primary" />}</span>
      {item.actor ? (
        <Avatar name={item.actor} size="md" decorative />
      ) : (
        <span className="kit-inbox-glyph" aria-hidden="true">
          <BellIcon />
        </span>
      )}
      <span className="kit-inbox-body">
        <Text
          as="p"
          role={unread ? "label.lg" : "body.md"}
          id={messageId}
          className="kit-inbox-message"
        >
          {item.href ? (
            <Link
              href={item.href}
              context="inline"
              className="kit-inbox-link"
              aria-describedby={timeId}
              onPress={onOpen ? () => onOpen(item.id) : undefined}
            >
              {message}
            </Link>
          ) : (
            message
          )}
        </Text>
        <Text role="caption" tone="secondary">
          <time id={timeId} dateTime={item.createdAt} title={absolute} className="kit-inbox-time">
            {relativeTime(item.createdAt, now, locale)}
            <span className="ds-visually-hidden">{`, ${absolute}`}</span>
          </time>
        </Text>
      </span>
      {unread && (
        <span className="kit-inbox-action">
          <TooltipTrigger>
            <IconButton
              ref={buttonRef}
              label={labels.markRead}
              size="sm"
              aria-describedby={messageId}
              onPress={() => onMarkRead(item.id)}
            >
              <CheckIcon />
            </IconButton>
            <Tooltip>{labels.markRead}</Tooltip>
          </TooltipTrigger>
        </span>
      )}
    </li>
  );
}
