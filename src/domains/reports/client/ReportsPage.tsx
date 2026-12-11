import { Button, Dialog, Link, showToast, Stack, TableTemplate, Text } from "@app/ds";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  EmptyAction,
  orpc,
  PersonCell,
  RelativeTime,
  t,
  useApiAccess,
  usePeople,
} from "../../../shell/api/client";
import { librarySearch, type ReportsSearch } from "../shared/search";
import { useReadableSources } from "./figures";

type Row = {
  id: string;
  name: string;
  description: string | null;
  source: string;
  chart: string;
  pinned: boolean;
  author: string | null;
  updatedAt: string;
  [field: string]: unknown;
};

/** Saved reports: search, a source filter and an order in the URL, pinned reports first, bulk delete. */
export function ReportsPage({ search }: { search: ReportsSearch }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const people = usePeople();
  const sources = useReadableSources();
  const canWrite = useApiAccess("reports.reports.create") === "ok";
  const canDelete = useApiAccess("reports.reports.discard") === "ok";
  const reports = useQuery(
    orpc.reports.reports.list.queryOptions({
      input: {
        ...(search.q ? { q: search.q } : {}),
        ...(search.source !== "all" ? { filters: { source: search.source } } : {}),
      },
    }),
  );
  const schedules = useQuery(orpc.reports.schedules.list.queryOptions({ input: {} }));
  const scheduled = new Set(
    (schedules.data?.rows ?? []).filter((s) => s.status === "active").map((s) => s.report),
  );
  const sourceLabel = (id: string) => {
    const s = sources.find((x) => x.id === id);
    return s ? t(s.label) : t("reports.source.unavailable");
  };
  const rows = useMemo(() => {
    const list = [...((reports.data?.rows ?? []) as Row[])];
    list.sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        (search.sort === "name"
          ? a.name.localeCompare(b.name)
          : b.updatedAt.localeCompare(a.updatedAt)),
    );
    return list;
  }, [reports.data, search.sort]);
  const [deleting, setDeleting] = useState<string[] | null>(null);
  const discard = useMutation({
    mutationFn: async (ids: string[]) => {
      for (const id of ids) await orpc.reports.reports.discard.call({ id });
      return ids.length;
    },
    onSuccess: async (count) => {
      await queryClient.invalidateQueries({ queryKey: orpc.reports.key() });
      showToast({
        tone: "success",
        title: t("reports.list.deleted", { count: String(count) }),
      });
      setDeleting(null);
    },
    onError: () => showToast({ tone: "danger", title: t("reports.list.deleteFailed") }),
  });
  const setSearch = (next: Partial<ReportsSearch>) =>
    void navigate({
      to: "/reports",
      search: { ...search, ...next },
      replace: true,
    });
  return (
    <Stack gap="md">
      <TableTemplate<Row>
        title={t("reports.list.title")}
        description={t("reports.list.lead")}
        columns={[
          {
            id: "name",
            label: t("reports.column.name"),
            isRowHeader: true,
            sortable: true,
            render: (row) => (
              <Stack gap="none">
                <Link href={`/reports/${row.id}`}>{row.name}</Link>
                <Text role="body.sm" tone="secondary">
                  {[
                    sourceLabel(row.source),
                    t(
                      `reports.report.chart.${row.chart === "line" ? "line" : row.chart === "table" ? "table" : "bar"}`,
                    ),
                    row.pinned ? t("reports.list.pinned") : "",
                    scheduled.has(row.id) ? t("reports.list.scheduled") : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              </Stack>
            ),
          },
          {
            id: "author",
            label: t("reports.column.author"),
            short: true,
            render: (row) =>
              row.author ? (
                <PersonCell name={people.get(row.author) ?? t("reports.value.formerMember")} />
              ) : (
                <Text tone="secondary">{t("reports.value.nobody")}</Text>
              ),
          },
          {
            id: "updatedAt",
            label: t("reports.column.updated"),
            short: true,
            sortable: true,
            render: (row) => <RelativeTime iso={row.updatedAt} />,
          },
        ]}
        rows={rows}
        searchLabel={t("reports.list.search")}
        query={search.q}
        onQueryChange={(q) => setSearch({ q })}
        filter={{
          label: t("reports.list.sourceFilter"),
          options: [
            { id: "all", label: t("reports.list.allSources") },
            ...sources.map((s) => ({ id: s.id, label: t(s.label) })),
          ],
          value: search.source,
          onChange: (source) => setSearch({ source }),
        }}
        sort={{
          column: search.sort === "name" ? "name" : "updatedAt",
          direction: search.sort === "name" ? "ascending" : "descending",
        }}
        onSortChange={(s) => setSearch({ sort: s.column === "name" ? "name" : "updated" })}
        primaryAction={
          canWrite
            ? {
                label: t("reports.new.label"),
                onPress: () =>
                  void navigate({ to: "/reports/new", search: librarySearch.parse({}) }),
              }
            : undefined
        }
        bulkActions={
          canDelete
            ? [
                {
                  id: "delete",
                  label: t("reports.list.delete"),
                  onAction: (ids) => setDeleting(ids),
                },
              ]
            : undefined
        }
        state={reports.isPending ? "loading" : reports.isError ? "error" : "ready"}
        onRetry={() => void reports.refetch()}
        labels={{
          loading: t("reports.list.loading"),
          emptyTitle: t("reports.list.emptyTitle"),
          emptyBody: t("reports.list.emptyBody"),
        }}
      />
      {reports.data?.rows.length === 0 && !search.q && search.source === "all" && <EmptyAction />}
      {deleting && (
        <Dialog
          title={t("reports.delete.title", { count: String(deleting.length) })}
          isOpen
          kind="alert"
          onOpenChange={(open) => !open && setDeleting(null)}
          actions={(close) => (
            <>
              <Button emphasis="text" onPress={close}>
                {t("reports.delete.cancel")}
              </Button>
              <Button
                emphasis="danger"
                isPending={discard.isPending}
                onPress={() => discard.mutate(deleting)}
              >
                {t("reports.delete.confirm")}
              </Button>
            </>
          )}
        >
          <Text>{t("reports.delete.body")}</Text>
        </Dialog>
      )}
    </Stack>
  );
}
