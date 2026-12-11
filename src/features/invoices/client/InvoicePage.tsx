import {
  Button,
  Cell,
  Column,
  DetailTemplate,
  Link,
  Row,
  showToast,
  Stack,
  Table,
  TableBody,
  TableHeader,
  Text,
} from "@app/ds";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  cachedRow,
  downloadFile,
  orpc,
  recordActivity,
  RecordState,
  t,
  useApiAccess,
  type ActivityField,
} from "../../../shell/api/client";
import {
  day,
  taxWord,
  INVOICE_TONES,
  label,
  money,
  refused,
  useItems,
  useTaxRates,
} from "./common";
import { DraftHeader, useDraftFacts } from "./DraftHeader";
import { LineEditor } from "./LineEditor";
import { RecordPaymentDialog } from "./RecordPaymentDialog";
import { Totals } from "./Totals";

const ACTIVITY_FIELDS: Record<string, ActivityField> = {
  status: { label: t("invoices.column.status"), kind: "enum" },
  title: { label: t("invoices.details.title") },
  balance: { label: t("invoices.column.balance") },
};

/** One invoice: its lines, figures, payments and activity, with the one next step in the side panel. */
export function InvoicePage({ params }: { params: { invoiceId: string } }) {
  const id = params.invoiceId;
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [paying, setPaying] = useState(false);
  const invoice = useQuery(orpc.invoices.invoices.get.queryOptions({ input: { id } }));
  const lines = useQuery(
    orpc.invoices.lines.list.queryOptions({
      input: { filters: { invoice: id } },
    }),
  );
  const allocations = useQuery(
    orpc.invoices.allocations.list.queryOptions({
      input: { filters: { invoice: id } },
    }),
  );
  const customerId = invoice.data?.customer;
  const customer = useQuery({
    ...orpc.accounting.customers.get.queryOptions({
      input: { id: customerId ?? "" },
    }),
    enabled: !!customerId,
  });
  const payments = useQuery({
    ...orpc.accounting.payments.list.queryOptions({
      input: { filters: { customer: customerId ?? "" } },
    }),
    enabled: !!customerId,
  });
  const items = useItems();
  const taxRates = useTaxRates();
  const listed = cachedRow<{ id: string; title: string }>(
    queryClient,
    orpc.invoices.invoices.list.key(),
    id,
  );
  const refresh = () => queryClient.invalidateQueries({ queryKey: orpc.invoices.key() });
  const canWrite = useApiAccess("invoices.invoices.send") === "ok";
  const canCollect = useApiAccess("invoices.invoices.applyPayments") === "ok";
  const canRecord = useApiAccess("accounting.payments.create") === "ok";
  const send = useMutation(
    orpc.invoices.invoices.send.mutationOptions({
      onSuccess: async () => {
        await refresh();
        showToast({ title: t("invoices.invoice.sentToast"), tone: "success" });
      },
      onError: refused,
    }),
  );
  const apply = useMutation(
    orpc.invoices.invoices.applyPayments.mutationOptions({
      onSuccess: refresh,
      onError: refused,
    }),
  );
  const request = useMutation(
    orpc.invoices.invoices.requestPayment.mutationOptions({
      onSuccess: () =>
        showToast({
          title: t("invoices.invoice.requestedToast"),
          tone: "success",
        }),
      onError: refused,
    }),
  );
  const pdfFile = useMutation(
    orpc.invoices.invoices.pdf.mutationOptions({
      onSuccess: downloadFile,
      onError: refused,
    }),
  );
  const duplicate = useMutation(
    orpc.invoices.invoices.duplicate.mutationOptions({
      onSuccess: async (copy) => {
        await refresh();
        void navigate({
          to: "/invoices/$invoiceId",
          params: { invoiceId: copy.id },
        });
      },
      onError: refused,
    }),
  );
  // The page draws once its lines and payments have landed too, so the sections never grow under the reader.
  const sectionsPending =
    lines.isPending || allocations.isPending || (!!customerId && payments.isPending);
  const back = { label: t("invoices.invoice.back"), href: "/invoices" };
  const draftFacts = useDraftFacts("invoice", id, refresh);

  return (
    <RecordState
      query={
        invoice.data !== undefined && sectionsPending
          ? { ...invoice, data: undefined, isPending: true }
          : invoice
      }
      back={back}
      loading={t("invoices.invoice.loading")}
      skeleton={{
        breadcrumbs: [{ label: t("invoices.list.title"), href: "/invoices" }],
        sections: [t("invoices.lines.title"), t("invoices.payments.section")],
        price: { note: true },
        action: t("invoices.invoice.send"),
        secondary: t("invoices.invoice.pdf"),
        facts: [t("invoices.column.client"), t("invoices.facts.issued"), t("invoices.column.due")],
        badge: true,
        title: invoice.data?.title ?? listed?.title,
      }}
    >
      {(row) => {
        const draft = row.status === "draft";
        const own = [...(lines.data?.rows ?? [])].sort((a, b) => a.position - b.position);
        const received = payments.data?.rows ?? [];
        const applied = allocations.data?.rows ?? [];
        const hasPayments = received.some((p) => p.currency === row.currency);
        const c = customer.data;
        const totals = [
          { label: t("invoices.totals.subtotal"), amount: row.subtotal },
          ...(row.discountTotal
            ? [
                {
                  label: t("invoices.totals.discount"),
                  amount: -row.discountTotal,
                },
              ]
            : []),
          { label: taxWord(), amount: row.taxTotal },
          {
            label: t("invoices.totals.total"),
            amount: row.total,
            strong: true,
          },
          ...(row.paid ? [{ label: t("invoices.totals.paid"), amount: -row.paid }] : []),
          ...(row.credited
            ? [{ label: t("invoices.totals.credited"), amount: -row.credited }]
            : []),
          ...(!draft
            ? [
                {
                  label: t("invoices.totals.balance"),
                  amount: row.balance,
                  strong: true,
                },
              ]
            : []),
        ];
        const pdf = () => pdfFile.mutate({ id: row.id });
        const primary = draft
          ? canWrite
            ? {
                label: t("invoices.invoice.send"),
                onPress: () => send.mutate({ id: row.id }),
              }
            : { label: t("invoices.invoice.pdf"), onPress: pdf }
          : row.balance > 0 && canRecord && canCollect
            ? {
                label: t("invoices.invoice.recordPayment"),
                onPress: () => setPaying(true),
              }
            : canWrite
              ? {
                  label: t("invoices.invoice.duplicate"),
                  onPress: () => duplicate.mutate({ id: row.id }),
                }
              : { label: t("invoices.invoice.pdf"), onPress: pdf };
        return (
          <>
            <DetailTemplate
              breadcrumbs={[
                { label: t("invoices.list.title"), href: "/invoices" },
                { label: row.number ?? row.title },
              ]}
              title={row.title}
              badges={[
                {
                  label: label(`invoices.invoice.status.${row.status}`),
                  tone: INVOICE_TONES[row.status],
                },
                ...(row.status === "overdue"
                  ? [
                      {
                        label: label(`invoices.invoice.aging.${row.aging}`),
                        tone: "danger" as const,
                      },
                    ]
                  : []),
              ]}
              sections={[
                {
                  id: "lines",
                  title: t("invoices.lines.title"),
                  content: (
                    <Stack gap="lg">
                      <LineEditor
                        kind="invoice"
                        docId={row.id}
                        currency={row.currency}
                        editable={draft && canWrite}
                        lines={own}
                        items={items.rows}
                        taxRates={taxRates.rows}
                        onSaved={refresh}
                      />
                      <Totals rows={totals} currency={row.currency} />
                    </Stack>
                  ),
                },
                ...(draft && canWrite
                  ? [
                      {
                        id: "details",
                        title: t("invoices.details.section"),
                        content: (
                          <DraftHeader
                            kind="invoice"
                            record={row}
                            onSaved={refresh}
                            onDiscarded={() =>
                              void navigate({
                                to: "/invoices",
                                search: { status: "all", q: "", sort: "", dir: "asc" },
                              })
                            }
                          />
                        ),
                      },
                    ]
                  : []),
                ...(!draft
                  ? [
                      {
                        id: "payments",
                        title: t("invoices.payments.section"),
                        content: (
                          <Stack gap="md">
                            {applied.length ? (
                              <Table aria-label={t("invoices.payments.section")} overflow="scroll">
                                <TableHeader>
                                  <Column isRowHeader>{t("invoices.payments.received")}</Column>
                                  <Column>{t("invoices.payments.method")}</Column>
                                  <Column numeric>{t("invoices.payments.applied")}</Column>
                                </TableHeader>
                                <TableBody>
                                  {applied.map((a) => {
                                    const p = received.find((x) => x.id === a.payment);
                                    return (
                                      <Row key={a.id} id={a.id}>
                                        <Cell>{day(p?.receivedAt ?? a.appliedAt)}</Cell>
                                        <Cell label={t("invoices.payments.method")} short>
                                          {p ? label(`accounting.payment.method.${p.method}`) : ""}
                                        </Cell>
                                        <Cell numeric label={t("invoices.payments.applied")} short>
                                          {money(a.amount, row.currency)}
                                        </Cell>
                                      </Row>
                                    );
                                  })}
                                </TableBody>
                              </Table>
                            ) : (
                              <Text tone="secondary">{t("invoices.payments.none")}</Text>
                            )}
                            {row.balance > 0 && canCollect && (
                              <Stack direction="row" gap="sm" wrap="wrap">
                                {hasPayments && (
                                  <Button
                                    emphasis="outlined"
                                    onPress={() => apply.mutate({ id: row.id })}
                                    isPending={apply.isPending}
                                  >
                                    {t("invoices.payments.applyCredit")}
                                  </Button>
                                )}
                                <Button
                                  emphasis="outlined"
                                  onPress={() => request.mutate({ id: row.id })}
                                  isPending={request.isPending}
                                >
                                  {t("invoices.payments.request")}
                                </Button>
                              </Stack>
                            )}
                          </Stack>
                        ),
                      },
                    ]
                  : []),
                ...(row.notes && !(draft && canWrite)
                  ? [
                      {
                        id: "notes",
                        title: t("invoices.details.notes"),
                        content: <Text>{row.notes}</Text>,
                      },
                    ]
                  : []),
                ...recordActivity({
                  entity: "invoices.invoice",
                  record: row,
                  fields: ACTIVITY_FIELDS,
                }),
              ]}
              panel={{
                price: money(draft ? row.total : row.balance, row.currency),
                priceNote: draft
                  ? t("invoices.invoice.draftTotal")
                  : t("invoices.invoice.balanceDue"),
                primary,
                secondary:
                  primary.label === t("invoices.invoice.pdf")
                    ? undefined
                    : { label: t("invoices.invoice.pdf"), onPress: pdf },
                facts: [
                  ...(draft && canWrite
                    ? draftFacts(row)
                    : [
                        {
                          label: t("invoices.column.client"),
                          value: c ? <Link href={`/invoices/clients/${c.id}`}>{c.name}</Link> : "",
                        },
                        {
                          label: t("invoices.facts.issued"),
                          value: row.issuedAt ? day(row.issuedAt) : t("invoices.invoice.notIssued"),
                        },
                        {
                          label: t("invoices.column.due"),
                          value: row.dueAt ? day(row.dueAt) : t("invoices.facts.onSend"),
                        },
                      ]),
                  ...(row.reminders
                    ? [
                        {
                          label: t("invoices.facts.reminders"),
                          value: String(row.reminders),
                        },
                      ]
                    : []),
                ],
              }}
            />
            {paying && c && <RecordPaymentDialog onClose={() => setPaying(false)} invoice={row} />}
          </>
        );
      }}
    </RecordState>
  );
}
