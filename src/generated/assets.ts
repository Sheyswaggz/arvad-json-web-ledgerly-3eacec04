// Generated from the app definition and its asset lockfile; regenerate instead of editing.

/** One compile-time image the app serves. */
export interface AssetFile {
  /** URL path the server answers it on. */
  path: string;
  /** Content type the server sends, never sniffed. */
  type: string;
  /** Width in px. */
  width: number;
  /** Height in px. */
  height: number;
}

/** Asset key → its file. */
export const ASSETS: Readonly<Record<string, AssetFile>> = {
  "apple-touch-icon": {
    path: "/brand/apple-touch-icon.81a41c42aea4.png",
    type: "image/png",
    width: 180,
    height: 180,
  },
  favicon: { path: "/favicon.ico", type: "image/x-icon", width: 48, height: 48 },
  "icon-192": {
    path: "/brand/icon-192.ba760041d4f5.png",
    type: "image/png",
    width: 192,
    height: 192,
  },
  "icon-512": {
    path: "/brand/icon-512.19b59bcfcd06.png",
    type: "image/png",
    width: 512,
    height: 512,
  },
  "icon-maskable-512": {
    path: "/brand/icon-maskable-512.4e3b672b6651.png",
    type: "image/png",
    width: 512,
    height: 512,
  },
  "icon-svg": {
    path: "/brand/icon.55a8c85c64f0.svg",
    type: "image/svg+xml",
    width: 48,
    height: 48,
  },
  "og-card": { path: "/brand/og.a6fc53f7135b.png", type: "image/png", width: 1200, height: 630 },
};
