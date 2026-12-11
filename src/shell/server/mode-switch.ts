import type { AppMode } from "./env";

/** The page that asks before a `?mode=` link moves a visitor to the other mode. */
export const MODE_SWITCH_PATH = "/switch-mode";
const MAX_PATH = 2048;
const BASE = "http://app.invalid";

/**
 * A page path on this app to send a visitor to, or "/" (which leads to the mode's home): never another
 * origin, never the API, and never the switch page itself, whatever the parameter holds.
 */
export function landingFor(next: unknown): string {
  if (typeof next !== "string" || next.length > MAX_PATH || !next.startsWith("/")) return "/";
  // Browsers read a backslash as a slash and drop tabs and newlines, so "/\evil.example" would leave the origin.
  if (
    next.includes("\\") ||
    [...next].some((ch) => ch.charCodeAt(0) < 0x20 || ch.charCodeAt(0) === 0x7f)
  )
    return "/";
  let url: URL;
  try {
    url = new URL(next, BASE);
  } catch {
    return "/";
  }
  if (url.origin !== BASE) return "/";
  const path = url.pathname;
  if (path === MODE_SWITCH_PATH || path.startsWith("/api/") || path.startsWith("/rpc/")) return "/";
  return `${path}${url.search}${url.hash}`;
}

/**
 * Where a page request carrying `?mode=` goes: the switch page, when both modes are enabled and the link asks for
 * the one the visitor is not in; null (the parameter is ignored) when one mode is enabled, the value names no
 * enabled mode, or the visitor is already in it.
 */
export function modeSwitchTarget(
  url: URL,
  current: AppMode,
  modes: readonly AppMode[],
): string | null {
  const asked = url.searchParams.get("mode");
  if (asked === null || modes.length < 2 || asked === current || !modes.includes(asked as AppMode))
    return null;
  const rest = new URLSearchParams(url.searchParams);
  rest.delete("mode");
  const query = rest.toString();
  const next = landingFor(`${url.pathname}${query ? `?${query}` : ""}`);
  return `${MODE_SWITCH_PATH}?${new URLSearchParams({ to: asked, next }).toString()}`;
}
