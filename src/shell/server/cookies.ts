import type { CookieOptions } from "hono/utils/cookie";

export const MODE_COOKIE = "app_mode";
export const DEMO_SESSION_COOKIE = "app_demo_sid";
export const CLIENT_IP_HEADER = "x-app-client-ip";
/** The workspace the client acts in; the server checks membership before using it. */
export const WORKSPACE_HEADER = "x-app-workspace";

export function cookieOptions(origin: string): CookieOptions {
  return { httpOnly: true, sameSite: "Lax", path: "/", secure: origin.startsWith("https://") };
}
