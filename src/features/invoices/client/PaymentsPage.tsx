import { Button, Link, Stack, TableTemplate, Text } from "@app/ds";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { PaymentRow } from "../../../generated/schemas/accounting";
import { orpc, t, useActions } from "../../../shell/api/client";
import type { TextSearch } from "../shared/search";
import { day, label, money, useCustomers } from "./common";

const FIRST: string | undefined = undefined;

/** Every payment received, newest first, searched by its reference on the server. */
export function PaymentsPage({ search }: { search: TextSearch }) {
  const actions = useActions();
  const navigate = useNavigate();
  const customers = useCustomers();
  const payments = useInfiniteQuery(
    orpc.accounting.payments.list.infiniteOptions({
      input: (cursor: string | undefined) => ({
        ...(search.q ? { q: search.q } : {}),
        ...(cursor ? { cursor } : {}),
      }),
      initialPageParam: FIRST,
      getNextPageParam: (last) => last.next ?? undefined,
    }),
  );
  const rows = payments.data?.pages.flatMap((p) => p.rows) ?? [];
  return (
    <Stack gap="md">
      <TableTemplate<PaymentRow>
        title={t("invoices.payments.title")}
        description={t("invoices.payments.lead")}
        columns={[
          {
            id: "customer",
            label: t("invoices.column.client"),
            isRowHeader: true,
            short: true,
            render: (row) => (
              <Stack gap="xs">
                <Link href={`/invoices/clients/${row.customer}`}>
                  {customers.byId.get(row.customer)?.name ?? ""}
                </Link>
                <Text role="body.sm" tone="secondary">
                  {[label(`accounting.payment.method.${row.method}`), row.reference]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              </Stack>
            ),
          },
          {
            id: "receivedAt",
            label: t("invoices.payments.received"),
            short: true,
            render: (row) => day(row.receivedAt),
          },
          {
            id: "amount",
            label: t("invoices.payments.amount"),
            numeric: true,
            short: true,
            render: (row) => money(row.amount, row.currency),
          },
        ]}
        rows={rows}
        searchLabel={t("invoices.payments.search")}
        query={search.q}
        onQueryChange={(q) =>
          void navigate({ to: "/invoices/payments", search: { q }, replace: true })
        }
        primaryAction={
          actions.allowed("invoices.recordPayment")
            ? {
                label: t("invoices.recordPayment.label"),
                onPress: () => actions.run("invoices.recordPayment"),
              }
            : undefined
        }
        state={payments.isPending ? "loading" : payments.isError ? "error" : "ready"}
        onRetry={() => void payments.refetch()}
        labels={{
          loading: t("invoices.payments.loading"),
          emptyTitle: t("invoices.list.noMatchTitle"),
          emptyBody: t("invoices.list.noMatchBody"),
          noRowsTitle: t("invoices.payments.emptyTitle"),
          noRowsBody: t("invoices.payments.emptyBody"),
        }}
      />
      {payments.hasNextPage && (
        <Stack direction="row" justify="center">
          <Button
            emphasis="outlined"
            onPress={() => void payments.fetchNextPage()}
            isPending={payments.isFetchingNextPage}
          >
            {t("invoices.list.more")}
          </Button>
        </Stack>
      )}
    </Stack>
  );
}
