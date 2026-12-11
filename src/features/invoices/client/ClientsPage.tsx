import { Link, Stack, TableTemplate, Text } from "@app/ds";
import { useNavigate } from "@tanstack/react-router";
import type { CustomerRow } from "../../../generated/schemas/accounting";
import { EmptyAction, t, useActions } from "../../../shell/api/client";
import type { TextSearch } from "../shared/search";
import { money, useCustomers, useOpenInvoices } from "./common";

/** The client book: every customer with what they owe and how much of it is late, the largest balance first. */
export function ClientsPage({ search }: { search: TextSearch }) {
  const actions = useActions();
  const navigate = useNavigate();
  const customers = useCustomers();
  const open = useOpenInvoices();
  const owed = new Map<string, { balance: number; overdue: number }>();
  for (const inv of open.rows) {
    const o = owed.get(inv.customer) ?? { balance: 0, overdue: 0 };
    o.balance += inv.balance;
    if (inv.status === "overdue") o.overdue += inv.balance;
    owed.set(inv.customer, o);
  }
  const q = search.q.trim().toLowerCase();
  const rows = customers.rows
    .filter(
      (c) => !q || [c.name, c.email, c.contact ?? ""].some((v) => v.toLowerCase().includes(q)),
    )
    .sort(
      (a, b) =>
        (owed.get(b.id)?.balance ?? 0) - (owed.get(a.id)?.balance ?? 0) ||
        a.name.localeCompare(b.name),
    );
  return (
    <Stack gap="md">
      <TableTemplate<CustomerRow>
        title={t("invoices.clients.title")}
        description={t("invoices.clients.lead")}
        columns={[
          {
            id: "name",
            label: t("invoices.column.client"),
            isRowHeader: true,
            render: (row) => (
              <Stack gap="xs">
                <Link href={`/invoices/clients/${row.id}`}>{row.name}</Link>
                <Text role="body.sm" tone="secondary">
                  {row.contact ?? row.email}
                </Text>
              </Stack>
            ),
          },
          {
            id: "currency",
            label: t("invoices.column.currency"),
            short: true,
            render: (row) => row.currency,
          },
          {
            id: "terms",
            label: t("invoices.column.terms"),
            short: true,
            render: (row) => t("invoices.clients.termsDays", { days: String(row.terms) }),
          },
          {
            id: "balance",
            label: t("invoices.column.owed"),
            numeric: true,
            short: true,
            render: (row) =>
              owed.get(row.id)?.balance ? money(owed.get(row.id)?.balance ?? 0, row.currency) : "–",
          },
          {
            id: "overdue",
            label: t("invoices.column.overdue"),
            numeric: true,
            short: true,
            render: (row) => {
              const late = owed.get(row.id)?.overdue ?? 0;
              return late ? (
                <Text role="body.md" tone="danger">
                  {money(late, row.currency)}
                </Text>
              ) : (
                "–"
              );
            },
          },
        ]}
        rows={rows}
        searchLabel={t("invoices.clients.search")}
        query={search.q}
        onQueryChange={(next) =>
          void navigate({ to: "/invoices/clients", search: { q: next }, replace: true })
        }
        primaryAction={
          actions.allowed("invoices.newClient")
            ? {
                label: t("invoices.newClient.label"),
                onPress: () => actions.run("invoices.newClient"),
              }
            : undefined
        }
        state={
          customers.query.isPending || open.isPending
            ? "loading"
            : customers.query.isError || open.isError
              ? "error"
              : "ready"
        }
        onRetry={() => {
          void customers.query.refetch();
          open.refetch();
        }}
        labels={{
          loading: t("invoices.clients.loading"),
          emptyTitle: t("invoices.list.noMatchTitle"),
          emptyBody: t("invoices.list.noMatchBody"),
          noRowsTitle: t("invoices.clients.emptyTitle"),
          noRowsBody: t("invoices.clients.emptyBody"),
        }}
      />
      {customers.query.isSuccess && customers.rows.length === 0 && <EmptyAction />}
    </Stack>
  );
}
