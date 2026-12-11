// Appearance: the user's light / dark / system and contrast settings, applied
// as data-mode and data-contrast on <html> (the token sheet keys every colour
// set on them). themeScript runs inline in <head> before first paint, so a
// saved dark mode never flashes light; useAppearance changes the settings.

export type AppearanceSetting = "light" | "dark" | "system";
export type ContrastSetting = "standard" | "more" | "system";
export type MotionSetting = "full" | "reduce" | "system";

const KEYS = { mode: "ds-appearance", contrast: "ds-contrast", motion: "ds-motion" } as const;

/**
 * Resolve the settings against the media queries and write the attributes.
 * Self-contained (no outer references): themeScriptFor inlines its source.
 */
export function applyAppearance(modes: readonly ("light" | "dark")[]): void {
  const keys = { mode: "ds-appearance", contrast: "ds-contrast", motion: "ds-motion" };
  const root = document.documentElement;
  const read = (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const media = (q: string) => window.matchMedia(q).matches;
  const savedMode = read(keys.mode) ?? "system";
  const preferred = savedMode === "system" ? (media("(prefers-color-scheme: dark)") ? "dark" : "light") : savedMode;
  root.dataset.mode = modes.includes(preferred as "light" | "dark") ? preferred : modes[0];
  const savedContrast = read(keys.contrast) ?? "system";
  root.dataset.contrast = savedContrast === "system" ? (media("(prefers-contrast: more)") ? "more" : "standard") : savedContrast;
  const savedMotion = read(keys.motion) ?? "system";
  if (savedMotion === "system") delete root.dataset.motion;
  else root.dataset.motion = savedMotion;
}

/**
 * The inline script for <head>: <script dangerouslySetInnerHTML={{ __html: themeScript }} />.
 * It is a constant string (no user input), so it is safe to inline.
 */
export function themeScriptFor(modes: readonly ("light" | "dark")[]): string {
  return `(${applyAppearance.toString()})(${JSON.stringify(modes)});["(prefers-color-scheme: dark)","(prefers-contrast: more)"].forEach(function(q){window.matchMedia(q).addEventListener("change",function(){(${applyAppearance.toString()})(${JSON.stringify(modes)})})});`;
}

export function saveAppearance(modes: readonly ("light" | "dark")[], setting: { mode?: AppearanceSetting; contrast?: ContrastSetting; motion?: MotionSetting }) {
  try {
    if (setting.mode) localStorage.setItem(KEYS.mode, setting.mode);
    if (setting.contrast) localStorage.setItem(KEYS.contrast, setting.contrast);
    if (setting.motion) localStorage.setItem(KEYS.motion, setting.motion);
  } catch {
    // Storage can be unavailable (private mode); the attributes still change for this page.
  }
  applyAppearance(modes);
}

/** The saved settings, as the user chose them ("system" when unset or unavailable). */
export function readAppearance(): { mode: AppearanceSetting; contrast: ContrastSetting; motion: MotionSetting } {
  const read = <T extends string>(key: string, allowed: readonly T[]): T => {
    try {
      const v = localStorage.getItem(key);
      return (allowed as readonly string[]).includes(v ?? "") ? (v as T) : ("system" as T);
    } catch {
      return "system" as T;
    }
  };
  return {
    mode: read(KEYS.mode, ["light", "dark", "system"] as const),
    contrast: read(KEYS.contrast, ["standard", "more", "system"] as const),
    motion: read(KEYS.motion, ["full", "reduce", "system"] as const),
  };
}
