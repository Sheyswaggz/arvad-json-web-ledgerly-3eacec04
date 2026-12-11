import { Children, type ReactNode, type Ref } from "react";
import { cx } from "../../lib/cx.js";
import { messageAttributes, messageSlots } from "../message/variants.js";
import { Skeleton } from "../skeleton/Skeleton.js";
import { conversationAttributes, conversationCopy, conversationSlots as slots } from "./variants.js";

export interface ConversationProps {
  /** The thread's name: its subject, a ticket's title, a channel's name. */
  label: string;
  /** Messages, day separators and the unread marker, oldest first. */
  children?: ReactNode;
  /** The reply box under the thread (a TextArea and Send), supplied by the app. */
  composer?: ReactNode;
  /** loading shows placeholder messages in Message's geometry until the history arrives. */
  state?: "ready" | "loading";
  /** What is loading, read by screen readers. Default "Loading messages". */
  loadingLabel?: string;
  /** Placeholder messages while loading. Default 3. */
  loadingMessages?: number;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/**
 * A thread of messages between people as a live log: new items are announced politely, oldest first, with
 * the app's reply box under it. Server-safe. See GUIDE.md.
 */
export function Conversation({
  label,
  children,
  composer,
  state = "ready",
  loadingLabel = conversationCopy.loading,
  loadingMessages = 3,
  className,
  ref,
}: ConversationProps) {
  const { className: root, ...data } = conversationAttributes({});
  const { className: message, ...messageData } = messageAttributes({});
  return (
    <section ref={ref} {...data} aria-label={label} className={cx(root, className)}>
      {state === "loading" ? (
        // Not the log: the history arrives into a new log element, so it is not announced as new messages.
        <div key="loading" aria-busy="true" className={slots.log}>
          <span className="ds-visually-hidden">{loadingLabel}</span>
          <div className={slots.list}>
            {Array.from({ length: Math.max(1, loadingMessages) }, (_, i) => (
              <div key={i} className={slots.item}>
                <div {...messageData} className={message}>
                  <span className={messageSlots.avatar}>
                    <span className={slots.placeholderAvatar}>
                      <Skeleton shape="fill" />
                    </span>
                  </span>
                  <div className={messageSlots.content}>
                    <div className={messageSlots.header}>
                      <Skeleton role="label.lg" lines={1} width="short" />
                    </div>
                    <Skeleton role="body.md" lines={(i % 3) + 1} width={i % 2 ? "long" : "full"} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div key="log" role="log" aria-label={label} className={slots.log}>
          <ol className={slots.list}>
            {Children.map(children, (child) => child !== null && child !== undefined && child !== false && <li className={slots.item}>{child}</li>)}
          </ol>
        </div>
      )}
      {composer && <div className={slots.composer}>{composer}</div>}
    </section>
  );
}

/** A line with words in a conversation: where a day starts, or where the unread messages start. */
export function ConversationDivider({ label, kind = "day" }: { label?: string; kind?: "day" | "unread" }) {
  const { className: root, ...data } = conversationAttributes({ mark: kind });
  return (
    <div {...data} className={cx(root, slots.divider)}>
      <span className={slots.dividerRule} aria-hidden="true" />
      <p className={slots.dividerLabel}>{label ?? conversationCopy.unread}</p>
      <span className={slots.dividerRule} aria-hidden="true" />
    </div>
  );
}
