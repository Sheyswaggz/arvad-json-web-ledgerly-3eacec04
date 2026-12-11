import { Card, Chart, Container, EmptyState, Grid, Stack } from "@app/ds";
import { ActivityFeed as Feed } from "@app/kit/activity-feed";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useRouteContext } from "@tanstack/react-router";
import { extensions } from "../../custom";
import { SHELL_FACETS } from "../../generated/config";
import { emptyIllustration } from "../../generated/illustrations";
import {
  ACTIONS,
  AUDIT_ACTIVITY,
  DASHBOARD,
  ONBOARDING,
  PALETTE,
  TOP_BAR,
} from "../../generated/registry";
import type { WidgetDef } from "../api/registry-types";
import {
  ActivityFeed,
  Checklist,
  ChecklistSkeleton,
  Loading,
  moneyFormat,
  PageHeader,
  QuickActions,
  RecentList,
  RecentListSkeleton,
  recentRows,
  RECENT_LIMIT,
  StatCard,
  statFormat,
  type Trend,
} from "../kit";
import { useActions } from "./actions";
import { appNow } from "./clock";
import { dashboardPlan } from "./dashboard-plan";
import { can } from "./guards";
import { dashboardActions } from "./header-actions";
import { t, type MessageKey } from "./i18n";
import { callPath, familyKey, queryKeyOf } from "./rpc";

type Row = { id: string; createdAt: string; [field: string]: unknown };
type AuditEvent = {
  id: string;
  kind: string;
  title: string | null;
  actor: string | null;
  createdAt: string;
};
const label = (key: string) => t(key as MessageKey);
const ONBOARDING_STATE = ["shell", "onboarding", "state"] as const;
const AUDIT_LIST = ["shell", "audit", "list"] as const;
const hrefOf = (w: WidgetDef) => {
  const a = ACTIONS[w.action];
  return a?.kind === "navigate" ? a.to : undefined;
};

/** The sections the dashboard last showed this person in this workspace, so its loading state draws only those. */
interface Layout {
  /** Whether the stats had history (a change and a trend line). */
  trends: boolean;
  chart: boolean;
  activity: boolean;
  lists: string[];
}

const NO_LAYOUT: Layout = { trends: false, chart: false, activity: false, lists: [] };

function readLayout(key: string): Layout {
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) ?? "null") as Partial<Layout> | null;
    if (!saved) return NO_LAYOUT;
    return {
      trends: saved.trends === true,
      chart: saved.chart === true,
      activity: saved.activity === true,
      lists: Array.isArray(saved.lists) ? saved.lists.filter((id) => typeof id === "string") : [],
    };
  } catch {
    return NO_LAYOUT;
  }
}

function greeting(name: string) {
  const hour = appNow().getHours();
  const part = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  return t(`shell.dashboard.greeting.${part}` as MessageKey, { name: name.split(" ")[0] ?? name });
}

/**
 * The home dashboard (research/ui-quality.md §5): a greeting, the stat row with each change and trend,
 * one chart, recent records of the first owners and quick actions. A section renders only with data behind it.
 */
export function DashboardPage() {
  const { me, runtime } = useRouteContext({ from: "/_app" });
  const actions = useActions();
  // Only the widgets the page shows are read: an app of several owners declares far more than one screen holds.
  const plan = dashboardPlan(DASHBOARD.filter((w) => can(me, w.permission)));
  const widgets = [...plan.stats, ...(plan.chart ? [plan.chart] : []), ...plan.lists];
  const results = useQueries({
    queries: widgets.map((w) => ({
      queryKey: queryKeyOf(w.source, w.kind === "list" ? {} : undefined),
      queryFn: () => callPath(w.source, w.kind === "list" ? {} : undefined),
    })),
  });
  const data = new Map(widgets.map((w, i) => [w.id, results[i]?.data]));
  const { stats, chart, lists } = plan;
  const chartTrend = chart ? (data.get(chart.id) as Trend | undefined) : undefined;
  const { primary, row: quickRow } = dashboardActions(
    { topBar: TOP_BAR, palette: PALETTE },
    actions.allowed,
  );
  const queryClient = useQueryClient();
  // The checklist reads its stored state and each item's count source: the same answers the sidebar's counts
  // and the actions read, so recording an item or adding a record refreshes it.
  const counted = ONBOARDING.flatMap((o) => ("source" in o.done ? [o.done.source] : []));
  const checklist = useQueries({
    queries: [ONBOARDING_STATE, ...counted].map((path) => ({
      queryKey: queryKeyOf(path),
      enabled: SHELL_FACETS.onboarding,
      queryFn: () => callPath(path),
    })),
  });
  const [state, ...counts] = checklist.map((q) => q.data);
  const onboarding = {
    isLoading: checklist.some((q) => q.isLoading),
    data:
      state && counts.every((c) => c !== undefined)
        ? {
            dismissed: (state as { dismissed: boolean }).dismissed,
            items: ONBOARDING.map((o) => ({
              id: o.id,
              label: label(o.label),
              href: o.to,
              done:
                "source" in o.done
                  ? (counts[counted.indexOf(o.done.source)] as { value: number }).value > 0
                  : (state as { done: string[] }).done.includes(o.id),
            })),
          }
        : undefined,
  };
  const activityShown = SHELL_FACETS.audit && me.permissions.includes("shell.audit.read");
  const activity = useQuery({
    queryKey: queryKeyOf(AUDIT_LIST),
    enabled: activityShown,
    queryFn: () => callPath(AUDIT_LIST) as Promise<AuditEvent[]>,
    // The audit page reads the same answer whole; the dashboard shows the newest few.
    select: (events: AuditEvent[]) =>
      events.slice(0, 6).map((e) => ({
        id: e.id,
        actor: e.actor,
        what: label(AUDIT_ACTIVITY[e.kind] ?? e.kind),
        record: e.title,
        createdAt: e.createdAt,
      })),
  });

  // One answer for the whole body: sections that turn out empty are left out, so the body swaps in at once rather
  // than closing gaps one by one. The header needs no data and renders at once.
  const pending = results.some((r) => r.isPending) || onboarding.isLoading || activity.isLoading;
  const hasActivity = (activity.data?.length ?? 0) > 0;
  const viewAllOf = (w: WidgetDef) => {
    const href = hrefOf(w);
    return href ? { label: t("shell.dashboard.viewAll"), href } : undefined;
  };
  const recent = lists.map((w) => (
    <RecentList
      key={w.id}
      title={label(w.label)}
      rows={recentRows((data.get(w.id) as { rows: Row[] } | undefined)?.rows ?? [], hrefOf(w))}
      viewAll={viewAllOf(w)}
    />
  ));
  const statColumns = stats.length >= 4 ? "1/2/4" : stats.length === 3 ? "1/2/3" : "1/2";

  // Below the stat row a section shows only with data, so the loading state draws the sections shown last time;
  // on a first visit it draws the stat row alone and the rest arrives below it. The checklist sits above the
  // stats, so whether it shows comes with the visitor.
  const layoutKey = `shell.dashboard.layout:${runtime.mode}:${me.workspaceId}:${me.user.id}`;
  const [layout] = useState(() => readLayout(layoutKey));
  const chartShown = !!chart && !!chartTrend?.series.some((p) => p.value > 0);
  const trendsShown = stats.some((w) => {
    const trend = data.get(w.id) as Trend | undefined;
    return !!trend && (trend.value > 0 || trend.series.some((p) => p.value > 0));
  });
  const listsShown = lists
    .filter((w) => ((data.get(w.id) as { rows: Row[] } | undefined)?.rows.length ?? 0) > 0)
    .map((w) => w.id);
  const listsKey = listsShown.join(",");
  // A workspace with no records yet (no figure, chart, activity or recent record) gets the first-run empty state
  // in place of the empty columns.
  const nothingYet = !trendsShown && !chartShown && !hasActivity && listsShown.length === 0;
  useEffect(() => {
    if (pending) return;
    try {
      window.localStorage.setItem(
        layoutKey,
        JSON.stringify({
          trends: trendsShown,
          chart: chartShown,
          activity: hasActivity,
          lists: listsKey ? listsKey.split(",") : [],
        }),
      );
    } catch {
      // Storage refused (private mode, quota): the next visit draws the stat row alone.
    }
  }, [pending, layoutKey, trendsShown, chartShown, hasActivity, listsKey]);
  const rememberedLists = lists.filter((w) => layout.lists.includes(w.id));
  const listSkeletons = rememberedLists.map((w) => (
    <RecentListSkeleton
      key={w.id}
      title={label(w.label)}
      rows={RECENT_LIMIT}
      viewAll={viewAllOf(w)}
    />
  ));

  return (
    <Container width="app" spacing="section">
      <Stack gap="xl">
        <PageHeader
          title={greeting(me.user.name)}
          description={appNow().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
          primary={
            primary
              ? { label: label(ACTIONS[primary]!.label), onPress: () => actions.run(primary) }
              : undefined
          }
        />
        <Loading pending={pending} label={t("shell.dashboard.loading")}>
          {/* Keyed apart, so no element of the skeleton is reused (and moved) by the loaded body. */}
          {pending ? (
            <Stack key="loading" gap="xl">
              {me.onboarding && <ChecklistSkeleton steps={ONBOARDING.length} />}
              {stats.length > 0 && (
                <Grid columns={statColumns} gap="md">
                  {stats.map((w) => (
                    <StatCard
                      key={w.id}
                      label={label(w.label)}
                      trend={undefined}
                      comparison=""
                      history={layout.trends}
                      loadingLabel={t("shell.dashboard.loadingFigure")}
                    />
                  ))}
                </Grid>
              )}
              {(layout.chart || layout.activity || rememberedLists.length > 0) && (
                <Grid columns="1/2" gap="md">
                  {layout.chart && chart && (
                    <Card title={label(chart.label)} headingLevel={2}>
                      <Chart
                        state="loading"
                        label={label(chart.label)}
                        kind="bar"
                        formatValue={chart.money ? moneyFormat(chart.money) : undefined}
                        categories={[]}
                        series={[{ id: chart.id, label: label(chart.label), values: [] }]}
                        loadingLabel={t("shell.dashboard.loadingChart")}
                      />
                    </Card>
                  )}
                  {layout.activity && activityShown && (
                    <Card title={t("shell.dashboard.activity")} headingLevel={2}>
                      <Feed
                        entries={[]}
                        now={appNow().toISOString()}
                        density="compact"
                        limit={6}
                        state="loading"
                        labels={{ loading: t("shell.activity.loading") }}
                      />
                    </Card>
                  )}
                  {listSkeletons}
                </Grid>
              )}
            </Stack>
          ) : (
            <Stack key="ready" gap="xl">
              {onboarding.data && !onboarding.data.dismissed && (
                <Checklist
                  items={onboarding.data.items}
                  onDismiss={() =>
                    void callPath(["shell", "onboarding", "dismiss"]).then(() =>
                      queryClient.invalidateQueries({
                        queryKey: familyKey(["shell", "onboarding"]),
                      }),
                    )
                  }
                />
              )}
              {stats.length > 0 && (
                <Grid columns={statColumns} gap="md">
                  {stats.map((w) => (
                    <StatCard
                      key={w.id}
                      label={label(w.label)}
                      trend={data.get(w.id) as Trend | undefined}
                      comparison={t(`shell.dashboard.vs.${w.period ?? "week"}` as MessageKey)}
                      format={statFormat(w)}
                      higherIsBetter={w.higherIsBetter ?? true}
                      href={hrefOf(w)}
                    />
                  ))}
                </Grid>
              )}
              {/* One grid, two columns from medium width: the chart beside the activity, then the recent lists in
                  pairs, so neither column runs on alone. */}
              {nothingYet ? (
                <EmptyState
                  headingLevel={2}
                  title={t("shell.dashboard.emptyTitle")}
                  illustration={emptyIllustration("first-run", "scene")}
                >
                  {t("shell.dashboard.emptyBody")}
                </EmptyState>
              ) : (
                <Grid columns="1/2" gap="md">
                  {chartShown && chartTrend && chart && (
                    <Card title={label(chart.label)} headingLevel={2}>
                      <Chart
                        label={label(chart.label)}
                        kind="bar"
                        formatValue={chart.money ? moneyFormat(chart.money) : undefined}
                        categories={chartTrend.series.map((p) =>
                          new Date(p.start).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          }),
                        )}
                        series={[
                          {
                            id: chart.id,
                            label: label(chart.label),
                            values: chartTrend.series.map((p) => p.value),
                          },
                        ]}
                      />
                    </Card>
                  )}
                  <ActivityFeed
                    entries={activity.data ?? []}
                    href={SHELL_FACETS.audit ? "/audit" : undefined}
                  />
                  {recent}
                </Grid>
              )}
              <CustomWidgets me={me} />
              <QuickActions
                title={t("shell.dashboard.quick")}
                actions={quickRow.map((id) => ({
                  id,
                  label: label(ACTIONS[id]!.label),
                  icon: ACTIONS[id]!.icon,
                  onPress: () => actions.run(id),
                }))}
              />
            </Stack>
          )}
        </Loading>
      </Stack>
    </Container>
  );
}

/** src/custom/ dashboard widgets, each in a card after the generated ones. */
function CustomWidgets({ me }: { me: Parameters<typeof can>[0] }) {
  const widgets = (extensions.dashboard ?? []).filter((w) => can(me, w.permission));
  if (!widgets.length) return null;
  return (
    <Grid columns="1/2" gap="md" align="start">
      {widgets.map(({ id, title, component: Body }) => (
        <Card key={id} title={title} headingLevel={2}>
          <Body />
        </Card>
      ))}
    </Grid>
  );
}
