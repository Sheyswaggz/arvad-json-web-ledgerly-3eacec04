import { magicLinkClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export type AppMode = "demo" | "production";
export interface RuntimeInfo {
  mode: AppMode;
  modes: AppMode[];
  /** The mode's current time when the server answered: the demo clock in demo mode. */
  now: string;
}

/** The switch page's path parameter as a page of this app, or "/": the link it came from never chooses the origin. */
export function appPath(next: unknown): string {
  if (typeof next !== "string" || next.length > 2048 || !next.startsWith("/")) return "/";
  // Browsers read a backslash as a slash and drop tabs and newlines, so "/\evil.example" would leave the origin.
  if (
    next.includes("\\") ||
    [...next].some((ch) => ch.charCodeAt(0) < 0x20 || ch.charCodeAt(0) === 0x7f)
  )
    return "/";
  const base = "http://app.invalid";
  let url: URL;
  try {
    url = new URL(next, base);
  } catch {
    return "/";
  }
  if (url.origin !== base || url.pathname === "/switch-mode" || /^\/(api|rpc)\//.test(url.pathname))
    return "/";
  return `${url.pathname}${url.search}${url.hash}`;
}

export const authClient = createAuthClient({ basePath: "/api/auth", plugins: [magicLinkClient()] });

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`${res.status}`);
  return (await res.json()) as T;
}

export const runtimeApi = {
  info: () => fetch("/api/runtime").then((r) => json<RuntimeInfo>(r)),
  /** Moves the visitor to `mode`; `landing` is where to go next: `next` when it is a page of this app, else "/". */
  setMode: (mode: AppMode, next?: string) =>
    fetch("/api/shell/mode", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode, next }),
    }).then((r) => json<{ mode: AppMode; landing: string }>(r)),
  /** Which adapters deliver in this mode (email sends links only when its keys are set). */
  capabilities: () =>
    fetch("/api/shell/capabilities").then((r) => json<Record<string, boolean>>(r)),
  providers: () => fetch("/api/shell/providers").then((r) => json<{ providers: string[] }>(r)),
  demoState: () =>
    fetch("/api/demo/state").then((r) =>
      json<{ started: boolean; people: { id: string; name: string; role: string }[] }>(r),
    ),
  demoStart: () => fetch("/api/demo/start", { method: "POST" }),
  demoReset: () => fetch("/api/demo/reset", { method: "POST" }).then((r) => json<{ ok: true }>(r)),
  demoSignIn: (personId: string) =>
    fetch("/api/demo/sign-in", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ personId }),
    }).then((r) => json<{ ok: true }>(r)),
};
