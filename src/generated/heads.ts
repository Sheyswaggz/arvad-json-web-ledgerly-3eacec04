// Generated from the app definition; regenerate instead of editing.
export interface PublicHead {
  id: string;
  path: string;
  pattern: RegExp;
  params: readonly string[];
  title: string;
  description: string | null;
  tenant: { param: string; table: string; publishedColumn: string } | null;
  record: { param: string; titleColumn: string; descriptionColumn: string | null } | null;
  demoOnly: boolean;
}

/** Every public route, read by the server for document heads and the sitemap. */
export const PUBLIC_HEADS: readonly PublicHead[] = [];

/** The title of a public page whose workspace or record does not exist. */
export const NOT_FOUND_TITLE = "This page does not exist";
