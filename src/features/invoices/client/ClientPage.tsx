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
import { useState } from "react";
import type { CustomerRow } from "../../../generated/schemas/accounting";
import {
  cachedRow,
  orpc,
  recordActivity,
  RecordState,
  StatusPill,
  t,
  useApiAccess,
  type ActivityField,
} from "../../../shell/api/client";
import { ClientForm, clientInput, clientValid, type ClientDraft } from "./ClientForm";
import { day, INVOICE_TONES, label, money, refused } from "./common";
import { NewInvoiceDialog } from "./NewInvoiceDialog";
import { RecordPaymentDialog } from "./RecordPaymentDialog";

const ACTIVITY_FIELDS: Record<string, ActivityField> = {
  name: { label: t("invoices.client.name") },
  email: { label: t("invoices.client.email") },
  terms: { label: t("invoices.client.terms") },
};

const draftOf = (c: CustomerRow): ClientDraft => ({
  name: c.name,
  email: c.email,
  contact: c.contact ?? "",
  phone: c.phone ?? "",
  address: c.address ?? "",
  taxNumber: c.taxNumber ?? "",
  currency: c.currency,
  terms: c.terms,
  taxRate: c.taxRate,
  notes: c.notes ?? "",
  archived: c.archived,
});

/** One client: what they owe, their invoices and payments, and their billing details. */
export function ClientPage({ params }: { params: { clientId: string } }) {
  const id = params.clientId;
  const queryClient = useQueryClient();
  const customer = useQuery(orpc.accounting.customers.get.queryOptions({ input: { id } }));
  const invoices = useQuery(
    orpc.invoices.invoices.list.queryOptions({ input: { filters: { customer: id } } }),
  );
  const payments = useQuery(
    orpc.accounting.payments.list.queryOptions({ input: { filters: { customer: id } } }),
  );
  const listed = cachedRow<{ id: string; name: string }>(
    queryClient,
    orpc.accounting.customers.list.key(),
    id,
  );
  const [draft, setDraft] = useState<ClientDraft | null>(null);
  const [dialog, setDialog] = useState<"invoice" | "payment" | null>(null);
  const canInvoice = useApiAccess("invoices.invoices.create") === "ok";
  const canManage = useApiAccess("accounting.customers.update") === "ok";
  const update = useMutation(
    orpc.accounting.customers.update.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.accounting.key() });
        setDraft(null);
        showToast({ title: t("invoices.details.saved"), tone: "success" });
      },
      onError: refused,
    }),
  );
  return (
    <RecordState
      query={customer}
      back={{ label: t("invoices.client.back"), href: "/invoices/clients" }}
      loading={t("invoices.client.loading")}
      skeleton={{
        breadcrumbs: [{ label: t("invoices.clients.title"), href: "/invoices/clients" }],
        sections: [t("invoices.client.invoices"), t("invoices.client.payments")],
        action: t("invoices.new.label"),
        facts: [
          t("invoices.column.owed"),
          t("invoices.column.overdue"),
          t("invoices.column.terms"),
        ],
        title: listed?.name,
      }}
    >
      {(c) => {
        const own = invoices.data?.rows ?? [];
        const owed = own.reduce((s, i) => s + i.balance, 0);
        const overdue = own
          .filter((i) => i.status === "overdue")
          .reduce((s, i) => s + i.balance, 0);
        const paid = (payments.data?.rows ?? []).reduce(
          (s, p) => s + (p.currency === c.currency ? p.amount : 0),
          0,
        );
        const shown = draft ?? draftOf(c);
        return (
          <>
            <DetailTemplate
              breadcrumbs={[
                { label: t("invoices.clients.title"), href: "/invoices/clients" },
                { label: c.name },
              ]}
              title={c.name}
              badges={
                c.archived ? [{ label: t("invoices.client.archivedBadge"), tone: "neutral" }] : []
              }
              sections={[
                {
                  id: "invoices",
                  title: t("invoices.client.invoices"),
                  content: own.length ? (
                    <Table aria-label={t("invoices.client.invoices")} overflow="scroll">
                      <TableHeader>
                        <Column isRowHeader>{t("invoices.column.invoice")}</Column>
                        <Column>{t("invoices.column.status")}</Column>
                        <Column>{t("invoices.column.due")}</Column>
                        <Column numeric>{t("invoices.column.balance")}</Column>
                      </TableHeader>
                      <TableBody>
                        {own.map((i) => (
                          <Row key={i.id} id={i.id}>
                            <Cell>
                              <Link href={`/invoices/${i.id}`}>{i.number ?? i.title}</Link>
                            </Cell>
                            <Cell label={t("invoices.column.status")} short>
                              <StatusPill
                                label={label(`invoices.invoice.status.${i.status}`)}
                                tone={INVOICE_TONES[i.status] ?? "neutral"}
                              />
                            </Cell>
                            <Cell label={t("invoices.column.due")} short>
                              {i.dueAt ? day(i.dueAt) : t("invoices.invoice.notIssued")}
                            </Cell>
                            <Cell numeric label={t("invoices.column.balance")} short>
                              {money(i.balance, i.currency)}
                            </Cell>
                          </Row>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <Text tone="secondary">{t("invoices.client.noInvoices")}</Text>
                  ),
                },
                {
                  id: "payments",
                  title: t("invoices.client.payments"),
                  content: payments.data?.rows.length ? (
                    <Table aria-label={t("invoices.client.payments")} overflow="scroll">
                      <TableHeader>
                        <Column isRowHeader>{t("invoices.payments.received")}</Column>
                        <Column>{t("invoices.payments.method")}</Column>
                        <Column>{t("invoices.payments.reference")}</Column>
                        <Column numeric>{t("invoices.payments.amount")}</Column>
                      </TableHeader>
                      <TableBody>
                        {payments.data.rows.map((p) => (
                          <Row key={p.id} id={p.id}>
                            <Cell short>{day(p.receivedAt)}</Cell>
                            <Cell label={t("invoices.payments.method")} short>
                              {label(`accounting.payment.method.${p.method}`)}
                            </Cell>
                            <Cell label={t("invoices.payments.reference")}>
                              {p.reference ?? ""}
                            </Cell>
                            <Cell numeric label={t("invoices.payments.amount")} short>
                              {money(p.amount, p.currency)}
                            </Cell>
                          </Row>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <Text tone="secondary">{t("invoices.client.noPayments")}</Text>
                  ),
                },
                {
                  id: "details",
                  title: t("invoices.client.details"),
                  content: canManage ? (
                    <Stack gap="md">
                      <ClientForm draft={shown} onChange={setDraft} editing />
                      {draft && (
                        <Stack direction="row">
                          <Button
                            emphasis="outlined"
                            isDisabled={!clientValid(shown)}
                            isPending={update.isPending}
                            onPress={() => update.mutate({ id: c.id, ...clientInput(shown) })}
                          >
                            {t("invoices.details.save")}
                          </Button>
                        </Stack>
                      )}
                    </Stack>
                  ) : (
                    <Stack gap="xs">
                      {[c.email, c.phone, c.address, c.taxNumber].filter(Boolean).map((v) => (
                        <Text key={v}>{v}</Text>
                      ))}
                    </Stack>
                  ),
                },
                ...recordActivity({
                  entity: "accounting.customer",
                  record: c,
                  fields: ACTIVITY_FIELDS,
                }),
              ]}
              panel={{
                price: money(owed, c.currency),
                priceNote: t("invoices.client.owedNote"),
                primary: canInvoice
                  ? { label: t("invoices.new.label"), onPress: () => setDialog("invoice") }
                  : {
                      label: t("invoices.client.emailClient"),
                      onPress: () => window.open(`mailto:${c.email}`),
                    },
                ...(canManage
                  ? {
                      secondary: {
                        label: t("invoices.recordPayment.label"),
                        onPress: () => setDialog("payment"),
                      },
                    }
                  : {}),
                facts: [
                  { label: t("invoices.column.overdue"), value: money(overdue, c.currency) },
                  { label: t("invoices.client.paidToDate"), value: money(paid, c.currency) },
                  // The billing form below shows the rest to a reader who may edit it.
                  ...(canManage
                    ? []
                    : [
                        {
                          label: t("invoices.column.terms"),
                          value: t("invoices.clients.termsDays", { days: String(c.terms) }),
                        },
                        { label: t("invoices.column.currency"), value: c.currency },
                        { label: t("invoices.client.email"), value: c.email },
                      ]),
                ],
              }}
            />
            {dialog === "invoice" && (
              <NewInvoiceDialog onClose={() => setDialog(null)} customer={c.id} />
            )}
            {dialog === "payment" && (
              <RecordPaymentDialog onClose={() => setDialog(null)} customer={c.id} />
            )}
          </>
        );
      }}
    </RecordState>
  );
}
