import { showToast, Stack, TableTemplate, Text } from "@app/ds";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { ItemRow } from "../../../generated/schemas/invoices";
import { orpc, t, useActions, useApiAccess } from "../../../shell/api/client";
import type { TextSearch } from "../shared/search";
import { label, money, rate, refused, useBillingDefaults, useTaxRates } from "./common";
import { ItemDialog } from "./ItemDialog";
import { RowMenu } from "./RowMenu";

/** The catalogue of products and services lines are priced from; archived items stay on past lines. */
export function ItemsPage({ search }: { search: TextSearch }) {
  const actions = useActions();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currency } = useBillingDefaults();
  const taxRates = useTaxRates();
  const items = useQuery(
    orpc.invoices.items.list.queryOptions({ input: search.q ? { q: search.q } : {} }),
  );
  const [editing, setEditing] = useState<ItemRow | null>(null);
  const canEdit = useApiAccess("invoices.items.update") === "ok";
  const refresh = () => queryClient.invalidateQueries({ queryKey: orpc.invoices.items.key() });
  const update = useMutation(
    orpc.invoices.items.update.mutationOptions({ onSuccess: refresh, onError: refused }),
  );
  const archive = (row: ItemRow, archived: boolean) =>
    update.mutate(
      { id: row.id, archived },
      {
        onSuccess: () =>
          archived &&
          showToast({
            title: t("invoices.items.archivedToast", { name: row.name }),
            action: {
              label: t("invoices.undo"),
              onAction: () => update.mutate({ id: row.id, archived: false }),
            },
          }),
      },
    );
  return (
    <Stack gap="md">
      <TableTemplate<ItemRow>
        title={t("invoices.items.title")}
        description={t("invoices.items.lead")}
        columns={[
          {
            id: "name",
            label: t("invoices.items.name"),
            isRowHeader: true,
            render: (row) => (
              <Stack gap="none">
                <Text>{row.name}</Text>
                {row.archived && (
                  <Text role="body.sm" tone="secondary">
                    {t("invoices.items.archived")}
                  </Text>
                )}
              </Stack>
            ),
          },
          {
            id: "unit",
            label: t("invoices.items.unit"),
            short: true,
            render: (row) => label(`invoices.item.unit.${row.unit}`),
          },
          {
            id: "taxRate",
            label: t("invoices.lines.tax"),
            short: true,
            render: (row) =>
              row.taxRate
                ? rate(taxRates.byId.get(row.taxRate)?.rate ?? 0)
                : t("invoices.lines.noTax"),
          },
          {
            id: "unitPrice",
            label: t("invoices.items.price"),
            numeric: true,
            short: true,
            render: (row) => money(row.unitPrice, currency),
          },
          ...(canEdit
            ? [
                {
                  id: "actions",
                  label: t("invoices.column.actions"),
                  short: true,
                  render: (row: ItemRow) => (
                    <RowMenu
                      label={t("invoices.rowMenu", { name: row.name })}
                      items={[
                        {
                          id: "edit",
                          label: t("invoices.items.edit"),
                          onAction: () => setEditing(row),
                        },
                        {
                          id: "archive",
                          label: row.archived
                            ? t("invoices.items.restore")
                            : t("invoices.items.archive"),
                          onAction: () => archive(row, !row.archived),
                        },
                      ]}
                    />
                  ),
                },
              ]
            : []),
        ]}
        rows={items.data?.rows ?? []}
        searchLabel={t("invoices.items.search")}
        query={search.q}
        onQueryChange={(q) =>
          void navigate({ to: "/invoices/items", search: { q }, replace: true })
        }
        primaryAction={
          actions.allowed("invoices.newItem")
            ? { label: t("invoices.newItem.label"), onPress: () => actions.run("invoices.newItem") }
            : undefined
        }
        state={items.isPending ? "loading" : items.isError ? "error" : "ready"}
        onRetry={() => void items.refetch()}
        labels={{
          loading: t("invoices.items.loading"),
          emptyTitle: t("invoices.list.noMatchTitle"),
          emptyBody: t("invoices.list.noMatchBody"),
          noRowsTitle: t("invoices.items.emptyTitle"),
          noRowsBody: t("invoices.items.emptyBody"),
        }}
      />
      {editing && <ItemDialog item={editing} onClose={() => setEditing(null)} />}
    </Stack>
  );
}
