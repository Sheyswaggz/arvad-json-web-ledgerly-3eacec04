// Generated from the recipe and the definition's choices; do not edit.
export const settingsOptions = {
} as const;


export interface SettingsVariantProps {
}

export const settingsDefaults = {} as const;

/** The root's class and data attributes for these variant props. */
export function settingsAttributes(props: SettingsVariantProps): Record<string, string> {
  return {
    className: "ds-settings",
  };
}

/** Component-owned copy (English), from the recipe. */
export const settingsCopy = {"sectionsLabel":"Settings sections","preferences":"Preferences","appearance":"Appearance","reduceMotion":"Reduce motion","reduceMotionHelp":"Turn off animations, whatever your device is set to","sounds":"Sounds","soundsHelp":"Play a short sound when you finish something","language":"Language","account":"Account","deleteAccount":"Delete account","deleteHelp":"Permanently delete your account and your personal data.","deleteTitle":"Delete your account?","deleteBody":"We'll delete your account and the data that belongs to it. You can't undo this.","cancel":"Cancel","loading":"Loading settings"} as const;

/** Slot class names. */
export const settingsSlots = {"root":"ds-settings","heading":"ds-settings-heading","columns":"ds-settings-columns","nav":"ds-settings-nav","links":"ds-settings-links","sections":"ds-settings-sections","section":"ds-settings-section","rows":"ds-settings-rows","toggleRow":"ds-settings-toggle-row","toggleText":"ds-settings-toggle-text","toggle":"ds-settings-toggle"} as const;
