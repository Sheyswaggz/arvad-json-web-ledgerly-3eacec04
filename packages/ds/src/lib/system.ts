// Generated: system facts components and apps need at runtime.
import { readAppearance, saveAppearance, themeScriptFor, type AppearanceSetting, type ContrastSetting, type MotionSetting } from "./appearance.js";

export { readAppearance };

export const system = {"name":"Ledgerly","slug":"ledgerly","modes":["light","dark"],"statusIconRequired":false,"sound":"celebratory","breakpoints":{"compact":0,"medium":600,"expanded":1024,"wide":1440},"rowHeight":{"comfortable":44,"compact":36}} as const;

/** The breakpoint a viewport width falls in (the same values the stylesheet's media queries use). */
export function breakpointOf(width: number): "compact" | "medium" | "expanded" | "wide" {
  return width >= system.breakpoints.wide ? "wide" : width >= system.breakpoints.expanded ? "expanded" : width >= system.breakpoints.medium ? "medium" : "compact";
}

/** Inline this in <head> before any stylesheet: it sets data-mode and data-contrast before first paint. */
export const themeScript = themeScriptFor(system.modes);

export function setAppearance(setting: { mode?: AppearanceSetting; contrast?: ContrastSetting; motion?: MotionSetting }) {
  saveAppearance(system.modes, setting);
}
