// Generated from the recipe and the definition's choices; do not edit.
export const messageOptions = {
  "kind": ["message","note"],
  "status": ["sent","sending","failed"],
} as const;

export type MessageKind = "message" | "note";
export type MessageStatus = "sent" | "sending" | "failed";

export interface MessageVariantProps {
  /** message: a message the thread's people see; note: an internal note, seen by the team only. Default: message. */
  kind?: MessageKind;
  /** sent: delivered; sending: on its way; failed: not sent; the app offers a retry. Default: sent. */
  status?: MessageStatus;
}

export const messageDefaults = {"kind":"message","status":"sent"} as const;

/** The root's class and data attributes for these variant props. */
export function messageAttributes(props: MessageVariantProps): Record<string, string> {
  return {
    className: "ds-message",
    "data-kind": props.kind ?? messageDefaults.kind,
    "data-status": props.status ?? messageDefaults.status,
  };
}

/** Component-owned copy (English), from the recipe. */
export const messageCopy = {"note":"Internal note","sending":"Sending","failed":"Not sent"} as const;

/** Slot class names. */
export const messageSlots = {"root":"ds-message","avatar":"ds-message-avatar","content":"ds-message-content","header":"ds-message-header","author":"ds-message-author","time":"ds-message-time","kind":"ds-message-kind","body":"ds-message-body","attachments":"ds-message-attachments","status":"ds-message-status"} as const;
