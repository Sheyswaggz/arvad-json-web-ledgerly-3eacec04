// Generated from the recipe and the definition's choices; do not edit.
export const inlineNotificationOptions = {
  "tone": ["info","success","warning","danger"],
} as const;

export type InlineNotificationTone = "info" | "success" | "warning" | "danger";

export interface InlineNotificationVariantProps {
  /** info: neutral information the reader may act on; success: an action finished as intended; warning: something needs attention before it becomes a problem; danger: an error or a blocked action. Default: info. */
  tone?: InlineNotificationTone;
}

export const inlineNotificationDefaults = {"tone":"info"} as const;

/** The root's class and data attributes for these variant props. */
export function inlineNotificationAttributes(props: InlineNotificationVariantProps): Record<string, string> {
  return {
    className: "ds-inline-notification",
    "data-tone": props.tone ?? inlineNotificationDefaults.tone,
  };
}

/** Component-owned copy (English), from the recipe. */
export const inlineNotificationCopy = {"info":"Information","success":"Success","warning":"Warning","danger":"Error","dismiss":"Dismiss"} as const;

/** Slot class names. */
export const inlineNotificationSlots = {"root":"ds-inline-notification","icon":"ds-inline-notification-icon","content":"ds-inline-notification-content","title":"ds-inline-notification-title","body":"ds-inline-notification-body","actions":"ds-inline-notification-actions","action":"ds-inline-notification-action","dismiss":"ds-inline-notification-dismiss"} as const;
