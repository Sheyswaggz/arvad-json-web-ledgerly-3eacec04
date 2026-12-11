/** The fields grouping and ordering read; a notification item carries these and its display fields. */
export interface Dated {
  id: string;
  createdAt: string;
  read: boolean;
}

/** Newest first; equal times fall back to the id so the order never depends on the input order. */
export function newestFirst<T extends Dated>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) =>
      Date.parse(b.createdAt) - Date.parse(a.createdAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

/** The inbox's two groups: unread items under New and read items under Earlier, each newest first. */
export function groupNotifications<T extends Dated>(
  items: readonly T[],
): { unread: T[]; read: T[] } {
  const ordered = newestFirst(items);
  return { unread: ordered.filter((i) => !i.read), read: ordered.filter((i) => i.read) };
}

export function unreadCount(items: readonly Dated[]): number {
  return items.reduce((count, item) => count + (item.read ? 0 : 1), 0);
}

/**
 * Where focus goes once `id` leaves the New group: the next unread item's Mark as read button, else the
 * previous one's, else null (the caller then focuses the Earlier heading).
 */
export function focusAfterMarkRead(unreadIds: readonly string[], id: string): string | null {
  const at = unreadIds.indexOf(id);
  if (at === -1) return null;
  return unreadIds[at + 1] ?? unreadIds[at - 1] ?? null;
}
