import {
  Button,
  DetailTemplate,
  Dialog,
  Menu,
  MenuItem,
  MenuTrigger,
  Stack,
  showToast,
  Text,
} from "@app/ds";
import { ChevronDownIcon } from "@app/ds/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  appNow,
  cachedRow,
  orpc,
  PersonCell,
  recordActivity,
  RecordState,
  RelativeTime,
  t,
  useApiAccess,
  usePeople,
  type ActivityField,
} from "../../../shell/api/client";
import { csvFileName, toCsv } from "../shared/csv";
import { builderSearch, reportsSearch, schedulesSearch } from "../shared/search";
import { draftOf } from "../shared/definition";
import { keyLabel, resultTable } from "../shared/labels";
import { readOutcome } from "../shared/outcome";
import { nextSlot } from "../shared/schedule";
import { download } from "./download";
import { ReportFigures, translate } from "./figures";
import { resolved, useRun } from "./run";
import { ScheduleDialog } from "./ScheduleDialog";

const ACTIVITY_FIELDS: Record<string, ActivityField> = {
  name: { label: t("reports.column.name") },
  description: { label: t("reports.field.description") },
  measure: { label: t("reports.builder.measure") },
  groupBy: { label: t("reports.builder.groupBy") },
  chart: { label: t("reports.column.chart"), kind: "enum" },
  range: { label: t("reports.builder.range"), kind: "enum" },
  pinned: { label: t("reports.field.pinned") },
};

/** One saved report: its figures, how it is built, its schedules and history; edit, export, schedule, copy, delete. */
export function ReportPage({ params }: { params: { reportId: string } }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const people = usePeople();
  const report = useQuery(
    orpc.reports.reports.get.queryOptions({ input: { id: params.reportId } }),
  );
  const schedules = useQuery(orpc.reports.schedules.list.queryOptions({ input: {} }));
  const listed = cachedRow<{ id: string; name: string }>(
    queryClient,
    orpc.reports.reports.list.key(),
    params.reportId,
  );
  const canWrite = useApiAccess("reports.reports.update") === "ok";
  const canExport = useApiAccess("reports.reports.export") === "ok";
  const canSchedule = useApiAccess("reports.schedules.create") === "ok";
  const canDelete = useApiAccess("reports.reports.discard") === "ok";
  const run = useRun(params.reportId, null);
  const [scheduling, setScheduling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const refresh = () => queryClient.invalidateQueries({ queryKey: orpc.reports.key() });
  const exportCsv = useMutation(
    orpc.reports.reports.export.mutationOptions({
      onSuccess: (row) => {
        const outcome = readOutcome(row.result);
        const r = resolved(draftOf(row));
        if (outcome.status !== "ok" || !r)
          return showToast({
            tone: "danger",
            title: t("reports.export.failed"),
          });
        download(
          csvFileName(row.name),
          toCsv(resultTable(r, outcome.result, { t: translate, people })),
        );
        showToast({
          tone: "success",
          title: t("reports.export.done", { name: row.name }),
        });
      },
      onError: () => showToast({ tone: "danger", title: t("reports.export.failed") }),
    }),
  );
  const duplicate = useMutation(
    orpc.reports.reports.duplicate.mutationOptions({
      onSuccess: async (copy) => {
        await refresh();
        showToast({
          tone: "success",
          title: t("reports.duplicate.done", { name: copy.name }),
        });
        await navigate({
          to: "/reports/$reportId",
          params: { reportId: copy.id },
        });
      },
      onError: () => showToast({ tone: "danger", title: t("reports.duplicate.failed") }),
    }),
  );
  const pin = useMutation(
    orpc.reports.reports.update.mutationOptions({
      onSuccess: async (row) => {
        await refresh();
        showToast({
          tone: "success",
          title: t(row.pinned ? "reports.pin.pinned" : "reports.pin.unpinned", {
            name: row.name,
          }),
          action: {
            label: t("reports.pin.undo"),
            onAction: () => pin.mutate({ id: row.id, pinned: !row.pinned }),
          },
        });
      },
    }),
  );
  const discard = useMutation(
    orpc.reports.reports.discard.mutationOptions({
      onSuccess: async () => {
        await refresh();
        showToast({
          tone: "success",
          title: t("reports.list.deleted", { count: "1" }),
        });
        await navigate({ to: "/reports", search: reportsSearch.parse({}) });
      },
      onError: () => showToast({ tone: "danger", title: t("reports.list.deleteFailed") }),
    }),
  );
  return (
    <RecordState
      query={report}
      back={{ label: t("reports.back.list"), href: "/reports" }}
      loading={t("reports.report.loading")}
      skeleton={{
        breadcrumbs: [{ label: t("reports.list.title"), href: "/reports" }],
        sections: [
          t("reports.section.figures"),
          t("reports.section.built"),
          t("reports.section.schedules"),
        ],
        action: t("reports.report.edit"),
        facts: [
          t("reports.column.source"),
          t("reports.column.author"),
          t("reports.column.updated"),
        ],
        badge: true,
        title: listed?.name,
      }}
    >
      {(row) => {
        const draft = draftOf(row);
        const r = resolved(draft);
        const mine = (schedules.data?.rows ?? []).filter((s) => s.report === row.id);
        const ctx = { t: translate, people };
        const filters = r?.filters.map((f) =>
          t("reports.built.filter", {
            dimension: t(f.dimension.label),
            values: f.values
              .map((v) => keyLabel(f.dimension, v, { ...ctx, bucket: r.draft.bucket }))
              .join(t("reports.built.or")),
          }),
        );
        return (
          <>
            <DetailTemplate
              breadcrumbs={[
                { label: t("reports.list.title"), href: "/reports" },
                { label: row.name },
              ]}
              title={row.name}
              summary={row.description ?? undefined}
              sections={[
                {
                  id: "figures",
                  title: t("reports.section.figures"),
                  content: (
                    <ReportFigures
                      report={r}
                      outcome={run.outcome}
                      state={run.state}
                      name={row.name}
                      onRetry={run.retry}
                      onEdit={
                        canWrite
                          ? () =>
                              void navigate({
                                to: "/reports/$reportId/edit",
                                params: { reportId: row.id },
                                search: builderSearch.parse({}),
                              })
                          : undefined
                      }
                    />
                  ),
                },
                {
                  id: "built",
                  title: t("reports.section.built"),
                  content: r ? (
                    <Stack gap="xs">
                      <Text>
                        {t("reports.built.line", {
                          measure: t(r.measure.label),
                          group: t(r.groupBy.label),
                        })}
                      </Text>
                      {r.splitBy && (
                        <Text tone="secondary">
                          {t("reports.built.split", {
                            split: t(r.splitBy.label),
                          })}
                        </Text>
                      )}
                      <Text tone="secondary">{t(`reports.report.range.${r.draft.range}`)}</Text>
                      <Text tone="secondary">
                        {filters?.length
                          ? t("reports.built.filters", {
                              filters: filters.join("; "),
                            })
                          : t("reports.built.noFilters")}
                      </Text>
                    </Stack>
                  ) : (
                    <Text tone="secondary">{t("reports.source.unavailable")}</Text>
                  ),
                },
                {
                  id: "schedules",
                  title: t("reports.section.schedules"),
                  content: (
                    <Stack gap="sm">
                      {mine.length ? (
                        mine.map((s) => (
                          <Stack key={s.id} direction="row" gap="sm" align="center" wrap="wrap">
                            {s.status !== "active" && (
                              <Text role="body.sm" tone="secondary">
                                {t(`reports.schedule.status.${s.status}`)}
                              </Text>
                            )}
                            <Text>
                              {t("reports.schedule.summary", {
                                frequency: t(`reports.schedule.frequency.${s.frequency}`),
                                names: s.recipients
                                  .map((id) => people.get(id) ?? t("reports.value.formerMember"))
                                  .join(", "),
                              })}
                            </Text>
                            {s.status === "active" && (
                              <Text role="caption" tone="secondary">
                                {t("reports.schedule.nextShort", {
                                  when: nextSlot(s, appNow()).toLocaleString("en-GB", {
                                    dateStyle: "medium",
                                    timeStyle: "short",
                                    timeZone: "UTC",
                                  }),
                                })}
                              </Text>
                            )}
                          </Stack>
                        ))
                      ) : (
                        <Text tone="secondary">{t("reports.schedule.none")}</Text>
                      )}
                      <Stack direction="row" gap="sm" wrap="wrap">
                        {canSchedule && r && (
                          <Button emphasis="outlined" onPress={() => setScheduling(true)}>
                            {t("reports.schedule.open")}
                          </Button>
                        )}
                        {mine.length > 0 && (
                          <Button
                            emphasis="text"
                            onPress={() =>
                              void navigate({
                                to: "/reports/schedules",
                                search: schedulesSearch.parse({}),
                              })
                            }
                          >
                            {t("reports.schedule.manage")}
                          </Button>
                        )}
                      </Stack>
                    </Stack>
                  ),
                },
                ...(canWrite || canDelete
                  ? [
                      {
                        id: "manage",
                        title: t("reports.section.manage"),
                        content: (
                          <Stack direction="row">
                            <MenuTrigger>
                              <Button emphasis="outlined" trailingIcon={<ChevronDownIcon />}>
                                {t("reports.manage.label")}
                              </Button>
                              <Menu
                                onAction={(key) => {
                                  if (key === "duplicate") duplicate.mutate({ id: row.id });
                                  if (key === "pin")
                                    pin.mutate({ id: row.id, pinned: !row.pinned });
                                  if (key === "delete") setDeleting(true);
                                }}
                              >
                                {canWrite && (
                                  <MenuItem id="duplicate">{t("reports.duplicate.label")}</MenuItem>
                                )}
                                {canWrite && (
                                  <MenuItem id="pin">
                                    {t(row.pinned ? "reports.pin.unpin" : "reports.pin.pin")}
                                  </MenuItem>
                                )}
                                {canDelete && (
                                  <MenuItem id="delete" tone="danger">
                                    {t("reports.delete.label")}
                                  </MenuItem>
                                )}
                              </Menu>
                            </MenuTrigger>
                          </Stack>
                        ),
                      },
                    ]
                  : []),
                ...recordActivity({
                  entity: "reports.report",
                  record: row,
                  fields: ACTIVITY_FIELDS,
                }),
              ]}
              panel={{
                primary: canWrite
                  ? {
                      label: t("reports.report.edit"),
                      onPress: () =>
                        void navigate({
                          to: "/reports/$reportId/edit",
                          params: { reportId: row.id },
                          search: builderSearch.parse({}),
                        }),
                    }
                  : canExport
                    ? {
                        label: t("reports.export.label"),
                        onPress: () => exportCsv.mutate({ id: row.id }),
                      }
                    : {
                        label: t("reports.report.refresh"),
                        onPress: run.retry,
                      },
                ...(canWrite && canExport
                  ? {
                      secondary: {
                        label: t("reports.export.label"),
                        onPress: () => exportCsv.mutate({ id: row.id }),
                      },
                    }
                  : {}),
                facts: [
                  {
                    label: t("reports.column.source"),
                    value: r ? t(r.source.label) : t("reports.source.unavailable"),
                  },
                  {
                    label: t("reports.column.author"),
                    value: row.author ? (
                      <PersonCell
                        name={people.get(row.author) ?? t("reports.value.formerMember")}
                      />
                    ) : (
                      t("reports.value.nobody")
                    ),
                  },
                  {
                    label: t("reports.column.updated"),
                    value: <RelativeTime iso={row.updatedAt} />,
                  },
                  {
                    label: t("reports.column.created"),
                    value: <RelativeTime iso={row.createdAt} />,
                  },
                ],
              }}
            />
            {scheduling && (
              <ScheduleDialog
                reportId={row.id}
                reportName={row.name}
                onClose={() => setScheduling(false)}
              />
            )}
            {deleting && (
              <Dialog
                title={t("reports.delete.title", { count: "1" })}
                kind="alert"
                isOpen
                onOpenChange={(open) => !open && setDeleting(false)}
                actions={(close) => (
                  <>
                    <Button emphasis="text" onPress={close}>
                      {t("reports.delete.cancel")}
                    </Button>
                    <Button
                      emphasis="danger"
                      isPending={discard.isPending}
                      onPress={() => discard.mutate({ id: row.id })}
                    >
                      {t("reports.delete.confirm")}
                    </Button>
                  </>
                )}
              >
                <Text>
                  {t(mine.length ? "reports.delete.bodyScheduled" : "reports.delete.body")}
                </Text>
              </Dialog>
            )}
          </>
        );
      }}
    </RecordState>
  );
}
