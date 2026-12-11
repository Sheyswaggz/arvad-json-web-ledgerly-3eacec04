import { Card, Link, Stack, Text } from "@app/ds";
import { GlyphTile } from "./GlyphTile";
import { SkeletonLine } from "./Loading";
import { RECENT_LIMIT, type RecentRow } from "./recent";
import { RelativeTime } from "./RelativeTime";
import "./RecentList.css";

export { recentRows, recentTitle, RECENT_LIMIT, type RecentRow } from "./recent";

/**
 * A module's recent records (research/ui-quality.md §5): each row its tile, its title opening its detail and when it
 * was added, with a way to the full list; nothing when there are none.
 */
export function RecentList({
  title,
  rows,
  viewAll,
}: {
  title: string;
  rows: readonly RecentRow[];
  /** The module's list page, linked from the card's foot. */
  viewAll?: { label: string; href: string };
}) {
  if (!rows.length) return null;
  return (
    <Card
      title={title}
      headingLevel={2}
      footer={viewAll ? <Link href={viewAll.href}>{viewAll.label}</Link> : undefined}
    >
      <Stack as="ul" gap="sm">
        {rows.map((r) => (
          <Stack as="li" key={r.id} direction="row" gap="sm" align="center">
            <GlyphTile seed={r.id} name={r.title} size="sm" />
            <Stack gap="none">
              <Link href={r.href}>{r.title}</Link>
              <Text role="caption" tone="secondary">
                <RelativeTime iso={r.at} />
              </Text>
            </Stack>
          </Stack>
        ))}
      </Stack>
    </Card>
  );
}

/** A recent list while its rows load: the real title and foot, and each row's tile, title and time in place. */
export function RecentListSkeleton({
  title,
  rows = RECENT_LIMIT,
  viewAll,
}: {
  title: string;
  rows?: number;
  viewAll?: { label: string; href: string };
}) {
  return (
    <Card
      title={title}
      headingLevel={2}
      footer={viewAll ? <Link href={viewAll.href}>{viewAll.label}</Link> : undefined}
    >
      <Stack as="ul" gap="sm">
        {Array.from({ length: rows }, (_, i) => (
          <Stack as="li" key={i} direction="row" gap="sm" align="center">
            <GlyphTile seed="" size="sm" state="loading" />
            <Stack gap="none" className="shell-recent-text">
              <SkeletonLine role="label.lg" width={i % 2 ? "md" : "lg"} />
              <SkeletonLine role="caption" width="xs" />
            </Stack>
          </Stack>
        ))}
      </Stack>
    </Card>
  );
}
