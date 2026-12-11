import { Button, Link, Stack, TableTemplate, Text } from "@app/ds";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { InvoiceRow } from "../../../generated/schemas/invoices";
import {
  EmptyAction,
  listSort,
  tableSort,
  orpc,
  RelativeTime,
  t,
  useActions,
} from "../../../shell/api/client";
import { INVOICE_FILTERS, type InvoicesSearch } from "../shared/search";
import { INVOICE_TONES, label, money, useCustomers } from "./common";
import { Status } from "./Status";

const FIRST: string | undefined = undefined;
const SORTABLE = ["dueAt", "total", "balance"] as const;

/** Every invoice, newest first: searched and filtered on the server by the URL's status and text. */
export function InvoicesPage({ search }: { search: InvoicesSearch }) {
  const actions = useActions();
  const navigate = useNavigate();
  const customers = useCustomers();
  const filters = search.status === "all" ? {} : { filters: { status: search.status } };
  const invoices = useInfiniteQuery(
    orpc.invoices.invoices.list.infiniteOptions({
      input: (cursor: string | undefined) => ({
        ...filters,
        ...(search.q ? { q: search.q } : {}),
        ...(search.sort ? { sort: { field: search.sort, dir: search.dir } } : {}),
        ...(cursor ? { cursor } : {}),
      }),
      initialPageParam: FIRST,
      getNextPageParam: (last) => last.next ?? undefined,
    }),
  );
  const rows = invoices.data?.pages.flatMap((p) => p.rows) ?? [];
  const go = (next: Partial<InvoicesSearch>) =>
    void navigate({
      to: "/invoices",
      search: { ...search, ...next },
      replace: true,
    });
  return (
    <Stack gap="md">
      <TableTemplate<InvoiceRow>
        title={t("invoices.list.title")}
        description={t("invoices.list.lead")}
        columns={[
          {
            id: "title",
            label: t("invoices.column.invoice"),
            isRowHeader: true,
            render: (row) => (
              <Stack gap="xs">
                <Link href={`/invoices/${row.id}`}>{row.title}</Link>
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
                label={label(`invoices.invoice.status.${row.status}`)}
                tone={INVOICE_TONES[row.status]}
              />
            ),
          },
          {
            id: "dueAt",
            sortable: true,
            label: t("invoices.column.due"),
            short: true,
            render: (row) =>
              row.dueAt ? <RelativeTime iso={row.dueAt} /> : t("invoices.invoice.notIssued"),
          },
          {
            id: "total",
            sortable: true,
            label: t("invoices.column.total"),
            numeric: true,
            short: true,
            render: (row) => money(row.total, row.currency),
          },
          {
            id: "balance",
            sortable: true,
            label: t("invoices.column.balance"),
            numeric: true,
            short: true,
            render: (row) => (row.balance ? money(row.balance, row.currency) : "–"),
          },
        ]}
        sort={tableSort(search.sort ? { field: search.sort, dir: search.dir } : undefined)}
        onSortChange={(next) => {
          const ls = listSort(next, SORTABLE);
          go({ sort: ls?.field ?? "", dir: ls?.dir ?? "asc" });
        }}
        rows={rows}
        searchLabel={t("invoices.list.search")}
        query={search.q}
        onQueryChange={(q) => go({ q })}
        filter={{
          label: t("invoices.list.filter"),
          options: INVOICE_FILTERS.map((f) => ({
            id: f,
            label: label(`invoices.filter.${f}`),
          })),
          value: search.status,
          onChange: (id) => go({ status: INVOICE_FILTERS.find((f) => f === id) ?? "all" }),
        }}
        primaryAction={
          actions.allowed("invoices.new")
            ? {
                label: t("invoices.new.label"),
                onPress: () => actions.run("invoices.new"),
              }
            : undefined
        }
        state={invoices.isPending ? "loading" : invoices.isError ? "error" : "ready"}
        onRetry={() => void invoices.refetch()}
        labels={{
          loading: t("invoices.list.loading"),
          emptyTitle: t("invoices.list.noMatchTitle"),
          emptyBody: t("invoices.list.noMatchBody"),
          noRowsTitle: t("invoices.list.emptyTitle"),
          noRowsBody: t("invoices.list.emptyBody"),
        }}
      />
      {invoices.hasNextPage && (
        <Stack direction="row" justify="center">
          <Button
            emphasis="outlined"
            onPress={() => void invoices.fetchNextPage()}
            isPending={invoices.isFetchingNextPage}
          >
            {t("invoices.list.more")}
          </Button>
        </Stack>
      )}
      {invoices.isSuccess && rows.length === 0 && search.status === "all" && !search.q && (
        <EmptyAction />
      )}
    </Stack>
  );
}
