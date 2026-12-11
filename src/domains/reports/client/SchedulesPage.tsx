import { Link, showToast, Stack, TableTemplate, Text } from "@app/ds";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  appNow,
  EmptyAction,
  orpc,
  RelativeTime,
  StatusPill,
  t,
  useApiAccess,
  usePeople,
} from "../../../shell/api/client";
import { nextSlot } from "../shared/schedule";
import { reportsSearch, type SchedulesSearch } from "../shared/search";
import { weekdayLabel } from "./copy";
import { ScheduleDialog, type ScheduleValues } from "./ScheduleDialog";

type Row = {
  id: string;
  report: string;
  reportName: string;
  frequency: "daily" | "weekly" | "monthly";
  weekday: number;
  monthDay: number;
  hour: number;
  recipients: string[];
  status: "active" | "paused";
  lastSentAt: string | null;
  next: string | null;
  [field: string]: unknown;
};

const at = (d: Date) =>
  d.toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });

/** Every scheduled report email: when each goes and to whom; pause, resume, send now, change or delete in bulk. */
export function SchedulesPage({ search }: { search: SchedulesSearch }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const people = usePeople();
  const canManage = useApiAccess("reports.schedules.update") === "ok";
  const schedules = useQuery(
    orpc.reports.schedules.list.queryOptions({
      input: search.status === "all" ? {} : { filters: { status: search.status } },
    }),
  );
  const reports = useQuery(orpc.reports.reports.list.queryOptions({ input: {} }));
  const names = new Map((reports.data?.rows ?? []).map((r) => [r.id, r.name]));
  const [editing, setEditing] = useState<{
    reportId: string;
    reportName: string;
    values: ScheduleValues;
  } | null>(null);
  const now = appNow();
  const rows: Row[] = (schedules.data?.rows ?? [])
    .map((s) => ({
      ...s,
      reportName: names.get(s.report) ?? t("reports.schedule.reportMissing"),
      next: s.status === "active" ? nextSlot(s, now).toISOString() : null,
    }))
    .filter((s) => !search.q || s.reportName.toLowerCase().includes(search.q.toLowerCase()));
  const refresh = () => queryClient.invalidateQueries({ queryKey: orpc.reports.key() });
  const bulk = useMutation({
    mutationFn: async ({
      ids,
      op,
    }: {
      ids: string[];
      op: "pause" | "resume" | "send" | "remove";
    }) => {
      for (const id of ids) {
        if (op === "pause") await orpc.reports.schedules.pause.call({ id });
        else if (op === "resume") await orpc.reports.schedules.resume.call({ id });
        else if (op === "send") await orpc.reports.schedules.send.call({ id });
        else await orpc.reports.schedules.remove.call({ id });
      }
      return { ids, op };
    },
    onSuccess: async ({ ids, op }) => {
      await refresh();
      showToast({
        tone: "success",
        title: t(`reports.schedules.done.${op}`, { count: String(ids.length) }),
        ...(op === "pause" || op === "resume"
          ? {
              action: {
                label: t("reports.schedules.undo"),
                onAction: () => bulk.mutate({ ids, op: op === "pause" ? "resume" : "pause" }),
              },
            }
          : {}),
      });
    },
    onError: () => showToast({ tone: "danger", title: t("reports.schedules.failed") }),
  });
  const setSearch = (next: Partial<SchedulesSearch>) =>
    void navigate({
      to: "/reports/schedules",
      search: { ...search, ...next },
      replace: true,
    });
  return (
    <Stack gap="md">
      <TableTemplate<Row>
        title={t("reports.schedules.title")}
        description={t("reports.schedules.lead")}
        columns={[
          {
            id: "reportName",
            label: t("reports.column.report"),
            isRowHeader: true,
            render: (row) => (
              <Stack gap="none">
                <Link href={`/reports/${row.report}`}>{row.reportName}</Link>
                <Text role="body.sm" tone="secondary">
                  {t(`reports.schedule.timing.${row.frequency}`, {
                    weekday: weekdayLabel(row.weekday),
                    day: String(row.monthDay),
                    hour: `${String(row.hour).padStart(2, "0")}:00`,
                  })}
                </Text>
              </Stack>
            ),
          },
          {
            id: "recipients",
            label: t("reports.column.recipients"),
            render: (row) => (
              <Text>
                {row.recipients
                  .map((id) => people.get(id) ?? t("reports.value.formerMember"))
                  .join(", ")}
              </Text>
            ),
          },
          {
            id: "next",
            label: t("reports.column.next"),
            short: true,
            render: (row) =>
              row.status === "active" && row.next ? (
                <Text>{at(new Date(row.next))}</Text>
              ) : (
                <StatusPill label={t("reports.schedule.paused")} tone="warning" />
              ),
          },
          {
            id: "lastSentAt",
            label: t("reports.column.lastSent"),
            short: true,
            render: (row) =>
              row.lastSentAt ? (
                <RelativeTime iso={row.lastSentAt} />
              ) : (
                <Text tone="secondary">{t("reports.schedule.never")}</Text>
              ),
          },
        ]}
        rows={rows}
        searchLabel={t("reports.schedules.search")}
        query={search.q}
        onQueryChange={(q) => setSearch({ q })}
        filter={{
          label: t("reports.schedules.statusFilter"),
          options: [
            { id: "all", label: t("reports.schedules.all") },
            { id: "active", label: t("reports.schedule.status.active") },
            { id: "paused", label: t("reports.schedule.status.paused") },
          ],
          value: search.status,
          onChange: (status) => {
            const next = (["all", "active", "paused"] as const).find((s) => s === status);
            if (next) setSearch({ status: next });
          },
        }}
        primaryAction={{
          label: t("reports.schedules.toReports"),
          onPress: () => void navigate({ to: "/reports", search: reportsSearch.parse({}) }),
        }}
        bulkActions={
          canManage
            ? [
                {
                  id: "send",
                  label: t("reports.schedules.send"),
                  onAction: (ids) => bulk.mutate({ ids, op: "send" }),
                },
                {
                  id: "pause",
                  label: t("reports.schedules.pause"),
                  onAction: (ids) => bulk.mutate({ ids, op: "pause" }),
                },
                {
                  id: "resume",
                  label: t("reports.schedules.resume"),
                  onAction: (ids) => bulk.mutate({ ids, op: "resume" }),
                },
                {
                  id: "edit",
                  label: t("reports.schedules.edit"),
                  onAction: (ids) => {
                    const s = rows.find((x) => x.id === ids[0]);
                    if (s)
                      setEditing({
                        reportId: s.report,
                        reportName: s.reportName,
                        values: {
                          id: s.id,
                          frequency: s.frequency,
                          weekday: s.weekday,
                          monthDay: s.monthDay,
                          hour: s.hour,
                          recipients: s.recipients,
                        },
                      });
                  },
                },
                {
                  id: "remove",
                  label: t("reports.schedules.remove"),
                  onAction: (ids) => bulk.mutate({ ids, op: "remove" }),
                },
              ]
            : undefined
        }
        state={schedules.isPending ? "loading" : schedules.isError ? "error" : "ready"}
        onRetry={() => void schedules.refetch()}
        labels={{
          loading: t("reports.schedules.loading"),
          emptyTitle: t("reports.schedules.emptyTitle"),
          emptyBody: t("reports.schedules.emptyBody"),
        }}
      />
      {schedules.data?.rows.length === 0 && search.status === "all" && !search.q && <EmptyAction />}
      {editing && (
        <ScheduleDialog
          reportId={editing.reportId}
          reportName={editing.reportName}
          initial={editing.values}
          onClose={() => setEditing(null)}
        />
      )}
    </Stack>
  );
}
