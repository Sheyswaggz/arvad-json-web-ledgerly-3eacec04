// Generated from the app definition; regenerate instead of editing.

/** The document's frame for a page outside the signed-in layout, drawn until the entry script runs. */
export const PAGE_FRAME =
  '<main data-shell-boot="page" aria-busy="true"><span role="status" class="ds-visually-hidden">Loading the page</span></main>';

/** The paths whose routes render outside the signed-in layout. */
export const SIGNED_OUT_PATHS: readonly RegExp[] = [
  new RegExp("^/demo-busy/?$"),
  new RegExp("^/reset-password/?$"),
  new RegExp("^/sign-in/?$"),
  new RegExp("^/switch-mode/?$"),
];

/** The comments around the document's frame. */
export const BOOT_START = "<!--boot-->";
export const BOOT_END = "<!--/boot-->";
