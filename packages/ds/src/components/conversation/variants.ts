// Generated from the recipe and the definition's choices; do not edit.
export const conversationOptions = {
  "avatarShape": ["circle"],
  "mark": ["day","unread"],
} as const;

export type ConversationAvatarShape = "circle";
export type ConversationMark = "day" | "unread";

export interface ConversationVariantProps {
  /** circle: loading messages show a round avatar. Default: circle. */
  avatarShape?: ConversationAvatarShape;
  /** day: where one day's messages start; unread: where the messages the person has not read start. Default: day. */
  mark?: ConversationMark;
}

export const conversationDefaults = {"avatarShape":"circle","mark":"day"} as const;

/** The root's class and data attributes for these variant props. */
export function conversationAttributes(props: ConversationVariantProps): Record<string, string> {
  return {
    className: "ds-conversation",
    "data-avatarShape": props.avatarShape ?? conversationDefaults.avatarShape,
    "data-mark": props.mark ?? conversationDefaults.mark,
  };
}

/** Component-owned copy (English), from the recipe. */
export const conversationCopy = {"unread":"New messages","loading":"Loading messages"} as const;

/** Slot class names. */
export const conversationSlots = {"root":"ds-conversation","log":"ds-conversation-log","list":"ds-conversation-list","item":"ds-conversation-item","divider":"ds-conversation-divider","dividerLabel":"ds-conversation-divider-label","dividerRule":"ds-conversation-divider-rule","composer":"ds-conversation-composer","placeholderAvatar":"ds-conversation-placeholder-avatar"} as const;
