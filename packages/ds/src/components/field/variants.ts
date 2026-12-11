// Generated from the recipe and the definition's choices; do not edit.
export const fieldOptions = {
  "appearance": ["outlined"],
  "placement": ["above"],
  "size": ["sm","md","lg"],
  "case": ["sentence"],
  "float": ["rest","raised"],
  "label-visibility": ["shown","hidden"],
} as const;

export type FieldAppearance = "outlined";
export type FieldPlacement = "above";
export type FieldSize = "sm" | "md" | "lg";
export type FieldCase = "sentence";
export type FieldFloat = "rest" | "raised";
export type FieldLabelVisibility = "shown" | "hidden";

export interface FieldVariantProps {
  /** outlined: a bordered box. Default: outlined. */
  appearance?: FieldAppearance;
  /** above: the label sits above the control. Default: above. */
  placement?: FieldPlacement;
  /** sm: dense toolbars, filter rows and property lists, beside small buttons; md: the default, beside default buttons in a toolbar or form; lg: roomy forms; the only size with a floating label. Default: md. */
  size?: FieldSize;
  /** sentence: labels as written. Default: sentence. */
  case?: FieldCase;
  /** rest: a floating label resting in an empty, unfocused control (set by the input); raised: a floating label raised above the value (set by the input). Default: rest. */
  float?: FieldFloat;
  /** shown: the label is drawn; hidden: the label is read by screen readers only, where a heading or the row already names the field (set by the input's labelHidden). Default: shown. */
  labelVisibility?: FieldLabelVisibility;
}

export const fieldDefaults = {"appearance":"outlined","placement":"above","size":"md","case":"sentence","float":"rest","labelVisibility":"shown"} as const;

/** The root's class and data attributes for these variant props. */
export function fieldAttributes(props: FieldVariantProps): Record<string, string> {
  return {
    className: "ds-field",
    "data-appearance": props.appearance ?? fieldDefaults.appearance,
    "data-placement": props.placement ?? fieldDefaults.placement,
    "data-size": props.size ?? fieldDefaults.size,
    "data-case": props.case ?? fieldDefaults.case,
    "data-float": props.float ?? fieldDefaults.float,
    "data-label-visibility": props.labelVisibility ?? fieldDefaults.labelVisibility,
  };
}

/** Component-owned copy (English), from the recipe. */
export const fieldCopy = {"required":"(required)","optional":"(optional)"} as const;

/** Slot class names. */
export const fieldSlots = {"root":"ds-field","label":"ds-field-label","necessity":"ds-field-necessity","legend":"ds-field-legend","control":"ds-field-control","inputArea":"ds-field-input-area","input":"ds-field-input","adornment":"ds-field-adornment","action":"ds-field-action","trigger":"ds-field-trigger","value":"ds-field-value","valuePlaceholder":"ds-field-value-placeholder","segments":"ds-field-segments","segment":"ds-field-segment","segmentPlaceholder":"ds-field-segment-placeholder","segmentLiteral":"ds-field-segment-literal","options":"ds-field-options","optionsRow":"ds-field-options-row","footer":"ds-field-footer","choiceHelp":"ds-field-choice-help","description":"ds-field-description","error":"ds-field-error","errorIcon":"ds-field-error-icon"} as const;
