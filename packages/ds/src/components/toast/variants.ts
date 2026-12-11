// Generated from the recipe and the definition's choices; do not edit.
export const toastOptions = {
  "tone": ["neutral","info","success","warning","danger"],
  "style": ["inverse"],
  "placement": ["bottom-center"],
  "frame": ["fixed","inline"],
} as const;

export type ToastTone = "neutral" | "info" | "success" | "warning" | "danger";
export type ToastStyle = "inverse";
export type ToastPlacement = "bottom-center";
export type ToastFrame = "fixed" | "inline";

export interface ToastVariantProps {
  /** neutral: a plain confirmation: Saved to your list; info: neutral news about the action; success: the action finished: Enrolled in Data Analysis; warning: the action finished with a caveat; danger: the action failed: Couldn't save your notes. Default: neutral. */
  tone?: ToastTone;
  /** inverse: the inverse surface, high contrast against the page. Default: inverse. */
  style?: ToastStyle;
  /** bottom-center: bottom centre of the viewport. Default: bottom-center. */
  placement?: ToastPlacement;
  /** fixed: fixed to the viewport at the placement (the toast region); inline: in the page flow, for documentation previews. Default: fixed. */
  frame?: ToastFrame;
}

export const toastDefaults = {"tone":"neutral","style":"inverse","placement":"bottom-center","frame":"fixed"} as const;

/** The root's class and data attributes for these variant props. */
export function toastAttributes(props: ToastVariantProps): Record<string, string> {
  return {
    className: "ds-toast",
    "data-tone": props.tone ?? toastDefaults.tone,
    "data-style": props.style ?? toastDefaults.style,
    "data-placement": props.placement ?? toastDefaults.placement,
    "data-frame": props.frame ?? toastDefaults.frame,
  };
}

/** Component-owned copy (English), from the recipe. */
export const toastCopy = {"dismiss":"Dismiss","region":"Notifications","info":"Information","success":"Success","warning":"Warning","danger":"Error"} as const;

/** Slot class names. */
export const toastSlots = {"root":"ds-toast","icon":"ds-toast-icon","content":"ds-toast-content","title":"ds-toast-title","description":"ds-toast-description","action":"ds-toast-action","dismiss":"ds-toast-dismiss"} as const;
