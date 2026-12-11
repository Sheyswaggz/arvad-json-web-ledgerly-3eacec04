// Generated from the recipe and the definition's choices; do not edit.
export const codeFieldOptions = {
  "appearance": ["outlined"],
} as const;

export type CodeFieldAppearance = "outlined";

export interface CodeFieldVariantProps {
  /** outlined: bordered cells. Default: outlined. */
  appearance?: CodeFieldAppearance;
}

export const codeFieldDefaults = {"appearance":"outlined"} as const;

/** The root's class and data attributes for these variant props. */
export function codeFieldAttributes(props: CodeFieldVariantProps): Record<string, string> {
  return {
    className: "ds-code-field",
    "data-appearance": props.appearance ?? codeFieldDefaults.appearance,
  };
}

/** Component-owned copy (English), from the recipe. */
export const codeFieldCopy = {} as const;

/** Slot class names. */
export const codeFieldSlots = {"root":"ds-code-field","cells":"ds-code-field-cells","cell":"ds-code-field-cell","cellActive":"ds-code-field-cell-active","input":"ds-code-field-input"} as const;
