import {
  Button,
  Dialog,
  Form,
  NumberField,
  showToast,
  Stack,
  TableTemplate,
  Text,
  TextField,
} from "@app/ds";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { TaxRateRow } from "../../../generated/schemas/accounting";
import { orpc, t, useActions, useApiAccess } from "../../../shell/api/client";
import { rate, refused } from "./common";
import { RowMenu } from "./RowMenu";

const FORM_ID = "invoices-tax-rate";

/** Adds a tax rate, or renames one; a rate's figure is fixed once added, so sent documents keep what they charged. */
function TaxRateDialog({ onClose, taxRate }: { onClose(): void; taxRate?: TaxRateRow }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(taxRate?.name ?? "");
  const [percent, setPercent] = useState((taxRate?.rate ?? 0) / 100);
  const [region, setRegion] = useState(taxRate?.region ?? "");
  const done = async () => {
    await queryClient.invalidateQueries({ queryKey: orpc.accounting.taxRates.key() });
    showToast({
      title: taxRate ? t("invoices.details.saved") : t("invoices.newTaxRate.created"),
      tone: "success",
    });
    onClose();
  };
  const create = useMutation(
    orpc.accounting.taxRates.create.mutationOptions({ onSuccess: done, onError: refused }),
  );
  const update = useMutation(
    orpc.accounting.taxRates.update.mutationOptions({ onSuccess: done, onError: refused }),
  );
  const valid = name.trim().length > 0 && percent >= 0 && percent <= 100;
  return (
    <Dialog
      title={taxRate ? t("invoices.taxes.edit") : t("invoices.newTaxRate.label")}
      isOpen
      onOpenChange={(o) => !o && onClose()}
      actions={(close) => (
        <>
          <Button emphasis="text" onPress={close}>
            {t("invoices.dialog.cancel")}
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            isDisabled={!valid}
            isPending={create.isPending || update.isPending}
          >
            {taxRate ? t("invoices.details.save") : t("invoices.newTaxRate.submit")}
          </Button>
        </>
      )}
    >
      <Form
        id={FORM_ID}
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          const fields = { name: name.trim(), region: region.trim() || null };
          if (taxRate) update.mutate({ id: taxRate.id, ...fields });
          else create.mutate({ ...fields, rate: Math.round(percent * 100) });
        }}
      >
        <Stack gap="md">
          <TextField
            label={t("invoices.taxes.name")}
            value={name}
            onChange={setName}
            maxLength={60}
            isRequired
            autoFocus
          />
          <NumberField
            label={t("invoices.taxes.rate")}
            description={taxRate ? t("invoices.taxes.rateFixed") : undefined}
            value={percent}
            onChange={setPercent}
            minValue={0}
            maxValue={100}
            formatOptions={{ maximumFractionDigits: 2 }}
            isDisabled={!!taxRate}
            isRequired
          />
          <TextField
            label={t("invoices.taxes.region")}
            value={region}
            onChange={setRegion}
            maxLength={60}
          />
        </Stack>
      </Form>
    </Dialog>
  );
}

export function NewTaxRateDialog({ onClose }: { onClose(): void }) {
  return <TaxRateDialog onClose={onClose} />;
}

/** The tax rates lines are charged at, with where each applies; archived rates stay on past lines. */
export function TaxRatesPage() {
  const actions = useActions();
  const queryClient = useQueryClient();
  const taxRates = useQuery(orpc.accounting.taxRates.list.queryOptions({ input: {} }));
  const [editing, setEditing] = useState<TaxRateRow | null>(null);
  const canEdit = useApiAccess("accounting.taxRates.update") === "ok";
  const update = useMutation(
    orpc.accounting.taxRates.update.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.accounting.taxRates.key() }),
      onError: refused,
    }),
  );
  const archive = (row: TaxRateRow, archived: boolean) =>
    update.mutate(
      { id: row.id, archived },
      {
        onSuccess: () =>
          archived &&
          showToast({
            title: t("invoices.taxes.archivedToast", { name: row.name }),
            action: {
              label: t("invoices.undo"),
              onAction: () => update.mutate({ id: row.id, archived: false }),
            },
          }),
      },
    );
  return (
    <Stack gap="md">
      <TableTemplate<TaxRateRow>
        title={t("invoices.taxes.title")}
        description={t("invoices.taxes.lead")}
        columns={[
          {
            id: "name",
            label: t("invoices.taxes.name"),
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
            id: "region",
            label: t("invoices.taxes.region"),
            short: true,
            render: (row) => row.region ?? t("invoices.taxes.anywhere"),
          },
          {
            id: "rate",
            label: t("invoices.taxes.rate"),
            numeric: true,
            short: true,
            render: (row) => rate(row.rate),
          },
          ...(canEdit
            ? [
                {
                  id: "actions",
                  label: t("invoices.column.actions"),
                  short: true,
                  render: (row: TaxRateRow) => (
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
        rows={taxRates.data?.rows ?? []}
        searchLabel={t("invoices.taxes.search")}
        primaryAction={
          actions.allowed("invoices.newTaxRate")
            ? {
                label: t("invoices.newTaxRate.label"),
                onPress: () => actions.run("invoices.newTaxRate"),
              }
            : undefined
        }
        state={taxRates.isPending ? "loading" : taxRates.isError ? "error" : "ready"}
        onRetry={() => void taxRates.refetch()}
        labels={{
          loading: t("invoices.taxes.loading"),
          emptyTitle: t("invoices.list.noMatchTitle"),
          emptyBody: t("invoices.list.noMatchBody"),
          noRowsTitle: t("invoices.taxes.emptyTitle"),
          noRowsBody: t("invoices.taxes.emptyBody"),
        }}
      />
      {editing && <TaxRateDialog taxRate={editing} onClose={() => setEditing(null)} />}
    </Stack>
  );
}
