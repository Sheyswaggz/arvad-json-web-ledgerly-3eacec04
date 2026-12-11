import { Button, Link, Stack, TableTemplate, Text } from "@app/ds";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { EstimateRow } from "../../../generated/schemas/invoices";
import {
  EmptyAction,
  listSort,
  tableSort,
  orpc,
  RelativeTime,
  t,
  useActions,
} from "../../../shell/api/client";
import { ESTIMATE_FILTERS, type EstimatesSearch } from "../shared/search";
import { ESTIMATE_TONES, label, money, useCustomers } from "./common";
import { Status } from "./Status";

const FIRST: string | undefined = undefined;
const SORTABLE = ["validUntil", "total"] as const;

/** Every estimate, newest first, searched and filtered on the server by the URL's status and text. */
export function EstimatesPage({ search }: { search: EstimatesSearch }) {
  const actions = useActions();
  const navigate = useNavigate();
  const customers = useCustomers();
  const estimates = useInfiniteQuery(
    orpc.invoices.estimates.list.infiniteOptions({
      input: (cursor: string | undefined) => ({
        ...(search.status === "all" ? {} : { filters: { status: search.status } }),
        ...(search.q ? { q: search.q } : {}),
        ...(search.sort ? { sort: { field: search.sort, dir: search.dir } } : {}),
        ...(cursor ? { cursor } : {}),
      }),
      initialPageParam: FIRST,
      getNextPageParam: (last) => last.next ?? undefined,
    }),
  );
  const rows = estimates.data?.pages.flatMap((p) => p.rows) ?? [];
  const go = (next: Partial<EstimatesSearch>) =>
    void navigate({ to: "/invoices/estimates", search: { ...search, ...next }, replace: true });
  return (
    <Stack gap="md">
      <TableTemplate<EstimateRow>
        title={t("invoices.estimates.title")}
        description={t("invoices.estimates.lead")}
        columns={[
          {
            id: "title",
            label: t("invoices.column.estimate"),
            isRowHeader: true,
            render: (row) => (
              <Stack gap="xs">
                <Link href={`/invoices/estimates/${row.id}`}>{row.title}</Link>
                <Text role="body.sm" tone="secondary">
                  {[
                    row.number ?? t("invoices.invoice.unnumbered"),
                    customers.byId.get(row.customer)?.name,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              </Stack>
            ),
          },
          {
            id: "status",
            label: t("invoices.column.status"),
            short: true,
            render: (row) => (
              <Status
                label={label(`invoices.estimate.status.${row.status}`)}
                tone={ESTIMATE_TONES[row.status]}
              />
            ),
          },
          {
            id: "validUntil",
            sortable: true,
            label: t("invoices.column.validUntil"),
            short: true,
            render: (row) =>
              row.validUntil ? (
                <RelativeTime iso={row.validUntil} />
              ) : (
                t("invoices.invoice.notIssued")
              ),
          },
          {
            id: "total",
            sortable: true,
            label: t("invoices.column.total"),
            numeric: true,
            short: true,
            render: (row) => money(row.total, row.currency),
          },
        ]}
        sort={tableSort(search.sort ? { field: search.sort, dir: search.dir } : undefined)}
        onSortChange={(next) => {
          const ls = listSort(next, SORTABLE);
          go({ sort: ls?.field ?? "", dir: ls?.dir ?? "asc" });
        }}
        rows={rows}
        searchLabel={t("invoices.estimates.search")}
        query={search.q}
        onQueryChange={(q) => go({ q })}
        filter={{
          label: t("invoices.list.filter"),
          options: ESTIMATE_FILTERS.map((f) => ({
            id: f,
            label: label(`invoices.estimateFilter.${f}`),
          })),
          value: search.status,
          onChange: (id) => go({ status: ESTIMATE_FILTERS.find((f) => f === id) ?? "all" }),
        }}
        primaryAction={
          actions.allowed("invoices.newEstimate")
            ? {
                label: t("invoices.newEstimate.label"),
                onPress: () => actions.run("invoices.newEstimate"),
              }
            : undefined
        }
        state={estimates.isPending ? "loading" : estimates.isError ? "error" : "ready"}
        onRetry={() => void estimates.refetch()}
        labels={{
          loading: t("invoices.estimates.loading"),
          emptyTitle: t("invoices.list.noMatchTitle"),
          emptyBody: t("invoices.list.noMatchBody"),
          noRowsTitle: t("invoices.estimates.emptyTitle"),
          noRowsBody: t("invoices.estimates.emptyBody"),
        }}
      />
      {estimates.hasNextPage && (
        <Stack direction="row" justify="center">
          <Button
            emphasis="outlined"
            onPress={() => void estimates.fetchNextPage()}
            isPending={estimates.isFetchingNextPage}
          >
            {t("invoices.list.more")}
          </Button>
        </Stack>
      )}
      {estimates.isSuccess && rows.length === 0 && search.status === "all" && !search.q && (
        <EmptyAction />
      )}
    </Stack>
  );
}
