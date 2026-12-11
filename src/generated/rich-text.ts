// Generated: the app's rich-text fields and the sanitiser every stored value passes through.
/** The app has no rich-text fields, so nothing reaches this. */
export function sanitizeStoredRichText(html: string): string {
  throw new Error(`this app has no rich-text field (given ${html.length} characters)`);
}
/** Each table's rich-text columns, sanitised as the demo seed is written. */
export const RICH_TEXT_COLUMNS: Record<string, readonly string[]> = {};
