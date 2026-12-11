// Generated from the recipe and the definition's choices; do not edit.
export const fileCardOptions = {
} as const;


export interface FileCardVariantProps {
}

export const fileCardDefaults = {} as const;

/** The root's class and data attributes for these variant props. */
export function fileCardAttributes(props: FileCardVariantProps): Record<string, string> {
  return {
    className: "ds-file-card",
  };
}

/** Component-owned copy (English), from the recipe. */
export const fileCardCopy = {"remove":"Remove {name}","uploading":"Uploading {name}","failed":"Not uploaded","loading":"Loading file"} as const;

/** Slot class names. */
export const fileCardSlots = {"root":"ds-file-card","icon":"ds-file-card-icon","body":"ds-file-card-body","name":"ds-file-card-name","meta":"ds-file-card-meta","error":"ds-file-card-error","progress":"ds-file-card-progress","actions":"ds-file-card-actions"} as const;
