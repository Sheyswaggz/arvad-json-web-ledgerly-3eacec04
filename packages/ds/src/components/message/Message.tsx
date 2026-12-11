"use client";
import { useId, type ReactNode, type Ref } from "react";
import { cx } from "../../lib/cx.js";
import { Avatar } from "../avatar/Avatar.js";
import { messageAttributes, messageCopy, messageSlots as slots, type MessageVariantProps } from "./variants.js";

export interface MessageProps extends MessageVariantProps {
  author: { name: string; avatarUrl?: string };
  /** When it was written: the machine-readable value and the text to show, formatted in the reader's time zone. */
  time: { dateTime: string; label: string };
  /** What it says. */
  children: ReactNode;
  /** Files sent with it (FileCards). */
  attachments?: ReactNode;
  /** Shown beside the "Not sent" status of a failed message (a Retry button). */
  retry?: ReactNode;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/**
 * One message in a thread between people. An article named by its author and time; a note is labelled
 * "Internal note" in words. See GUIDE.md.
 */
export function Message({ author, time, children, attachments, retry, kind, status, className, ref }: MessageProps) {
  const { className: root, ...data } = messageAttributes({ kind, status });
  const headerId = useId();
  const isNote = data["data-kind"] === "note";
  const state = data["data-status"];
  return (
    <article ref={ref} {...data} aria-labelledby={headerId} className={cx(root, className)}>
      <span className={slots.avatar}>
        <Avatar name={author.name} src={author.avatarUrl} size="md" decorative />
      </span>
      <div className={slots.content}>
        <div id={headerId} className={slots.header}>
          <p className={slots.author}>{author.name}</p>
          {isNote && <span className={slots.kind}>{messageCopy.note}</span>}
          <time dateTime={time.dateTime} className={slots.time}>
            {time.label}
          </time>
        </div>
        <div className={slots.body}>{children}</div>
        {attachments && <div className={slots.attachments}>{attachments}</div>}
        {state !== "sent" && (
          <p className={slots.status} role={state === "failed" ? "alert" : undefined}>
            {state === "failed" ? messageCopy.failed : messageCopy.sending}
            {state === "failed" && retry}
          </p>
        )}
      </div>
    </article>
  );
}
