import { DetailTemplate, Link, showToast, Stack, Text } from "@app/ds";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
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
  ESTIMATE_TONES,
  label,
  money,
  refused,
  useItems,
  useTaxRates,
} from "./common";
import { DraftHeader, useDraftFacts } from "./DraftHeader";
import { LineEditor } from "./LineEditor";
import { Totals } from "./Totals";

const ACTIVITY_FIELDS: Record<string, ActivityField> = {
  status: { label: t("invoices.column.status"), kind: "enum" },
  title: { label: t("invoices.details.title") },
};

/** One estimate: its lines and figures, and the step it waits on: send, the customer's answer, then the invoice. */
export function EstimatePage({ params }: { params: { estimateId: string } }) {
  const id = params.estimateId;
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const estimate = useQuery(orpc.invoices.estimates.get.queryOptions({ input: { id } }));
  const lines = useQuery(
    orpc.invoices.lines.list.queryOptions({ input: { filters: { estimate: id } } }),
  );
  const customerId = estimate.data?.customer;
  const customer = useQuery({
    ...orpc.accounting.customers.get.queryOptions({ input: { id: customerId ?? "" } }),
    enabled: !!customerId,
  });
  const items = useItems();
  const taxRates = useTaxRates();
  const listed = cachedRow<{ id: string; title: string }>(
    queryClient,
    orpc.invoices.estimates.list.key(),
    id,
  );
  const refresh = () => queryClient.invalidateQueries({ queryKey: orpc.invoices.key() });
  const draftFacts = useDraftFacts("estimate", id, refresh);
  const canWrite = useApiAccess("invoices.estimates.send") === "ok";
  const toastThen =
    (
      key:
        | "invoices.estimate.sentToast"
        | "invoices.estimate.acceptedToast"
        | "invoices.estimate.declinedToast",
    ) =>
    async () => {
      await refresh();
      showToast({ title: t(key), tone: "success" });
    };
  const send = useMutation(
    orpc.invoices.estimates.send.mutationOptions({
      onSuccess: toastThen("invoices.estimate.sentToast"),
      onError: refused,
    }),
  );
  const accept = useMutation(
    orpc.invoices.estimates.accept.mutationOptions({
      onSuccess: toastThen("invoices.estimate.acceptedToast"),
      onError: refused,
    }),
  );
  const decline = useMutation(
    orpc.invoices.estimates.decline.mutationOptions({
      onSuccess: toastThen("invoices.estimate.declinedToast"),
      onError: refused,
    }),
  );
  const pdfFile = useMutation(
    orpc.invoices.estimates.pdf.mutationOptions({ onSuccess: downloadFile, onError: refused }),
  );
  const convert = useMutation(
    orpc.invoices.estimates.convert.mutationOptions({
      onSuccess: async (row) => {
        await refresh();
        if (row.invoice)
          void navigate({ to: "/invoices/$invoiceId", params: { invoiceId: row.invoice } });
      },
      onError: refused,
    }),
  );
  return (
    <RecordState
      query={
        estimate.data !== undefined && lines.isPending
          ? { ...estimate, data: undefined, isPending: true }
          : estimate
      }
      back={{ label: t("invoices.estimate.back"), href: "/invoices/estimates" }}
      loading={t("invoices.estimate.loading")}
      skeleton={{
        breadcrumbs: [{ label: t("invoices.estimates.title"), href: "/invoices/estimates" }],
        sections: [t("invoices.lines.title")],
        price: { note: true },
        action: t("invoices.estimate.send"),
        secondary: t("invoices.invoice.pdf"),
        facts: [
          t("invoices.column.client"),
          t("invoices.facts.issued"),
          t("invoices.column.validUntil"),
          t("invoices.facts.decided"),
        ],
        badge: true,
        title: estimate.data?.title ?? listed?.title,
      }}
    >
      {(row) => {
        const draft = row.status === "draft";
        const own = [...(lines.data?.rows ?? [])].sort((a, b) => a.position - b.position);
        const c = customer.data;
        const totals = [
          { label: t("invoices.totals.subtotal"), amount: row.subtotal },
          ...(row.discountTotal
            ? [{ label: t("invoices.totals.discount"), amount: -row.discountTotal }]
            : []),
          { label: taxWord(), amount: row.taxTotal },
          { label: t("invoices.totals.total"), amount: row.total, strong: true },
        ];
        const pdf = () => pdfFile.mutate({ id: row.id });
        const pdfAction = { label: t("invoices.invoice.pdf"), onPress: pdf };
        const steps = !canWrite
          ? { primary: pdfAction }
          : draft
            ? {
                primary: {
                  label: t("invoices.estimate.send"),
                  onPress: () => send.mutate({ id: row.id }),
                },
                secondary: pdfAction,
              }
            : row.status === "sent"
              ? {
                  primary: {
                    label: t("invoices.estimate.accept"),
                    onPress: () => accept.mutate({ id: row.id }),
                  },
                  secondary: {
                    label: t("invoices.estimate.decline"),
                    onPress: () => decline.mutate({ id: row.id }),
                  },
                }
              : row.status === "accepted"
                ? {
                    primary: {
                      label: t("invoices.estimate.convert"),
                      onPress: () => convert.mutate({ id: row.id }),
                    },
                    secondary: pdfAction,
                  }
                : row.status === "converted" && row.invoice
                  ? {
                      primary: {
                        label: t("invoices.estimate.openInvoice"),
                        onPress: () =>
                          row.invoice &&
                          void navigate({
                            to: "/invoices/$invoiceId",
                            params: { invoiceId: row.invoice },
                          }),
                      },
                      secondary: pdfAction,
                    }
                  : { primary: pdfAction };
        return (
          <DetailTemplate
            breadcrumbs={[
              { label: t("invoices.estimates.title"), href: "/invoices/estimates" },
              { label: row.number ?? row.title },
            ]}
            title={row.title}
            badges={[
              {
                label: label(`invoices.estimate.status.${row.status}`),
                tone: ESTIMATE_TONES[row.status],
              },
            ]}
            sections={[
              {
                id: "lines",
                title: t("invoices.lines.title"),
                content: (
                  <Stack gap="lg">
                    <LineEditor
                      kind="estimate"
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
                          kind="estimate"
                          record={row}
                          onSaved={refresh}
                          onDiscarded={() =>
                            void navigate({
                              to: "/invoices/estimates",
                              search: { status: "all", q: "", sort: "", dir: "asc" },
                            })
                          }
                        />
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
                entity: "invoices.estimate",
                record: row,
                fields: ACTIVITY_FIELDS,
              }),
            ]}
            panel={{
              price: money(row.total, row.currency),
              priceNote: t("invoices.estimate.totalNote"),
              ...steps,
              facts:
                draft && canWrite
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
                        label: t("invoices.column.validUntil"),
                        value: row.validUntil ? day(row.validUntil) : t("invoices.facts.onSend"),
                      },
                      ...(row.decidedAt
                        ? [{ label: t("invoices.facts.decided"), value: day(row.decidedAt) }]
                        : []),
                    ],
            }}
          />
        );
      }}
    </RecordState>
  );
}
