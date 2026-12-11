// Generated from the recipe and the definition's choices; do not edit.
export const avatarOptions = {
  "size": ["sm","md","lg","xl"],
  "shape": ["circle"],
  "placeholder": ["pulse"],
  "tone": ["primary","secondary","tertiary","info","success","warning","neutral"],
  "badgeTone": ["none","neutral","primary","info","success","warning","danger"],
} as const;

export type AvatarSize = "sm" | "md" | "lg" | "xl";
export type AvatarShape = "circle";
export type AvatarPlaceholder = "pulse";
export type AvatarTone = "primary" | "secondary" | "tertiary" | "info" | "success" | "warning" | "neutral";
export type AvatarBadgeTone = "none" | "neutral" | "primary" | "info" | "success" | "warning" | "danger";

export interface AvatarVariantProps {
  /** sm: dense lists and avatar groups in tables; md: the default: comments and list rows; lg: profile cards; xl: profile headers. Default: md. */
  size?: AvatarSize;
  /** circle: circular, for people. Default: circle. */
  shape?: AvatarShape;
  /** pulse: a pending avatar pulses. Default: pulse. */
  placeholder?: AvatarPlaceholder;
  /** primary: categorical tone 1; secondary: categorical tone 2; tertiary: categorical tone 3; info: categorical tone 4; success: categorical tone 5; warning: categorical tone 6; neutral: categorical tone 7, and organisations. Default: primary. */
  tone?: AvatarTone;
  /** none: no badge; neutral: a badge in the neutral fill; primary: a badge in the primary fill (an action, the person's own); info: a badge in the info fill; success: a badge in the success fill (done, online); warning: a badge in the warning fill (attention); danger: a badge in the danger fill (failed, removed). Default: none. */
  badgeTone?: AvatarBadgeTone;
}

export const avatarDefaults = {"size":"md","shape":"circle","placeholder":"pulse","tone":"primary","badgeTone":"none"} as const;

/** The root's class and data attributes for these variant props. */
export function avatarAttributes(props: AvatarVariantProps): Record<string, string> {
  return {
    className: "ds-avatar",
    "data-size": props.size ?? avatarDefaults.size,
    "data-shape": props.shape ?? avatarDefaults.shape,
    "data-placeholder": props.placeholder ?? avatarDefaults.placeholder,
    "data-tone": props.tone ?? avatarDefaults.tone,
    "data-badgeTone": props.badgeTone ?? avatarDefaults.badgeTone,
  };
}

/** Component-owned copy (English), from the recipe. */
export const avatarCopy = {"loading":"Loading"} as const;

/** Slot class names. */
export const avatarSlots = {"root":"ds-avatar","image":"ds-avatar-image","initials":"ds-avatar-initials","badge":"ds-avatar-badge"} as const;
