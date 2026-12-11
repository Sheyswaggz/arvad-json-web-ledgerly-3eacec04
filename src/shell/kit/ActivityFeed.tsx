import { Card } from "@app/ds";
import { ActivityFeed as Feed } from "@app/kit/activity-feed";
import { appNow } from "../client/clock";
import { t } from "../client/i18n";

export interface ActivityEntry {
  id: string;
  actor: string | null;
  what: string;
  record: string | null;
  createdAt: string;
}

/** Recent activity from the audit log: who did what to which record, newest first. */
export function ActivityFeed({
  entries,
  href,
}: {
  entries: readonly ActivityEntry[];
  href?: string;
}) {
  if (!entries.length) return null;
  return (
    <Card title={t("shell.dashboard.activity")} headingLevel={2}>
      <Feed
        entries={entries.map((e) => ({
          id: e.id,
          actor: e.actor,
          summary: e.what,
          record: e.record,
          at: e.createdAt,
        }))}
        now={appNow().toISOString()}
        density="compact"
        groupBy="none"
        viewAllHref={href}
        labels={{
          feed: t("shell.dashboard.activity"),
          system: t("shell.activity.system"),
          viewAll: t("shell.dashboard.viewAll"),
          justNow: t("shell.activity.justNow"),
        }}
      />
    </Card>
  );
}
