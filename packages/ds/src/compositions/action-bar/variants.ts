// Generated from the recipe and the definition's choices; do not edit.
export const actionBarOptions = {
  "style": ["solid","floating","inline"],
  "lead": ["none","price","count"],
  "hide-from": ["never","expanded"],
  "arrange": ["end","fill"],
} as const;

export type ActionBarStyle = "solid" | "floating" | "inline";
export type ActionBarLead = "none" | "price" | "count";
export type ActionBarHideFrom = "never" | "expanded";
export type ActionBarArrange = "end" | "fill";

export interface ActionBarVariantProps {
  /** solid: a solid bar across the bottom; floating: a floating card above the page; inline: inline at the end of the content. Default: solid. */
  style?: ActionBarStyle;
  /** none: actions only; price: a price summary beside the actions; count: a selection count beside the actions. Default: none. */
  lead?: ActionBarLead;
  /** never: shown at every width; expanded: hidden from the expanded breakpoint up, where a side panel holds the actions. Default: never. */
  hideFrom?: ActionBarHideFrom;
  /** end: the actions at the bar's end; fill: one group of controls across the bar, from the page margin to the content edge (a media player on a phone). Default: end. */
  arrange?: ActionBarArrange;
}

export const actionBarDefaults = {"style":"solid","lead":"none","hideFrom":"never","arrange":"end"} as const;

/** The root's class and data attributes for these variant props. */
export function actionBarAttributes(props: ActionBarVariantProps): Record<string, string> {
  return {
    className: "ds-action-bar",
    "data-style": props.style ?? actionBarDefaults.style,
    "data-lead": props.lead ?? actionBarDefaults.lead,
    "data-hide-from": props.hideFrom ?? actionBarDefaults.hideFrom,
    "data-arrange": props.arrange ?? actionBarDefaults.arrange,
  };
}

/** Component-owned copy (English), from the recipe. */
export const actionBarCopy = {"label":"Actions"} as const;

/** Slot class names. */
export const actionBarSlots = {"root":"ds-action-bar","inner":"ds-action-bar-inner","summary":"ds-action-bar-summary","actions":"ds-action-bar-actions"} as const;
