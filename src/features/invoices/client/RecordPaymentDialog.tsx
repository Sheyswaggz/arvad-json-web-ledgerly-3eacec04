import {
  Button,
  DatePicker,
  Dialog,
  Form,
  Grid,
  NumberField,
  Select,
  SelectItem,
  showToast,
  Stack,
  TextField,
} from "@app/ds";
import type { CalendarDate } from "@internationalized/date";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { exponentOf } from "../../../domains/accounting/shared/money";
import type { InvoiceRow } from "../../../generated/schemas/invoices";
import { appNow, appToday, orpc, t } from "../../../shell/api/client";
import { label, money, refused, useCustomers, useOpenInvoices } from "./common";

const FORM_ID = "invoices-record-payment";
const METHODS = ["bankTransfer", "card", "cash", "check", "other"] as const;
type Method = (typeof METHODS)[number];
const NO_INVOICE = "none";

/**
 * Records money a customer paid and, when an invoice is named, applies it there at once; without one the money
 * waits on the customer's account until it is applied. Opened from an invoice it starts at the balance due.
 */
export function RecordPaymentDialog({
  onClose,
  invoice,
  customer: client,
}: {
  onClose(): void;
  invoice?: InvoiceRow;
  customer?: string;
}) {
  const queryClient = useQueryClient();
  const customers = useCustomers();
  const [customer, setCustomer] = useState(invoice?.customer ?? client ?? "");
  const open = useOpenInvoices(customer || undefined);
  const [target, setTarget] = useState(invoice?.id ?? NO_INVOICE);
  const chosen = open.rows.find((r) => r.id === target) ?? invoice;
  const currency = chosen?.currency ?? customers.byId.get(customer)?.currency ?? "USD";
  const scale = 10 ** exponentOf(currency);
  const [amount, setAmount] = useState(invoice ? invoice.balance / scale : 0);
  const [method, setMethod] = useState<Method>("bankTransfer");
  const [received, setReceived] = useState<CalendarDate>(appToday());
  const [reference, setReference] = useState("");
  const done = async () => {
    await queryClient.invalidateQueries({ queryKey: orpc.invoices.key() });
    await queryClient.invalidateQueries({ queryKey: orpc.accounting.key() });
    showToast({ title: t("invoices.recordPayment.done"), tone: "success" });
    onClose();
  };
  const apply = useMutation(
    orpc.invoices.invoices.applyPayments.mutationOptions({
      onSuccess: done,
      onError: refused,
    }),
  );
  const create = useMutation(
    orpc.accounting.payments.create.mutationOptions({
      onSuccess: () => (target !== NO_INVOICE ? apply.mutate({ id: target }) : done()),
      onError: refused,
    }),
  );
  const minor = Math.round(amount * scale);
  const valid = !!customer && minor > 0;
  const time = appNow().toISOString().slice(10);
  return (
    <Dialog
      title={t("invoices.recordPayment.label")}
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
            isPending={create.isPending || apply.isPending}
          >
            {t("invoices.recordPayment.submit")}
          </Button>
        </>
      )}
    >
      <Form
        id={FORM_ID}
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          create.mutate({
            customer,
            amount: minor,
            currency,
            method,
            receivedAt: `${received.toString()}${time}`,
            reference: reference.trim() || null,
          });
        }}
      >
        <Stack gap="md">
          {!invoice && (
            <Select
              label={t("invoices.recordPayment.client")}
              selectedKey={customer || null}
              onSelectionChange={(k) => {
                setCustomer(String(k));
                setTarget(NO_INVOICE);
              }}
              isRequired
            >
              {customers.rows
                .filter((c) => !c.archived)
                .map((c) => (
                  <SelectItem key={c.id} id={c.id} detail={c.currency}>
                    {c.name}
                  </SelectItem>
                ))}
            </Select>
          )}
          {!invoice && customer && (
            <Select
              label={t("invoices.recordPayment.invoice")}
              description={t("invoices.recordPayment.invoiceHelp")}
              selectedKey={target}
              onSelectionChange={(k) => {
                const id = String(k);
                setTarget(id);
                const inv = open.rows.find((r) => r.id === id);
                if (inv) setAmount(inv.balance / 10 ** exponentOf(inv.currency));
              }}
            >
              <SelectItem id={NO_INVOICE}>{t("invoices.recordPayment.onAccount")}</SelectItem>
              {open.rows.map((r) => (
                <SelectItem key={r.id} id={r.id} detail={money(r.balance, r.currency)}>
                  {r.number ?? r.title}
                </SelectItem>
              ))}
            </Select>
          )}
          <Grid columns="1/2" gap="md">
            <NumberField
              label={t("invoices.recordPayment.amount")}
              value={amount}
              onChange={setAmount}
              minValue={0}
              formatOptions={{ style: "currency", currency }}
              isRequired
              autoFocus={!!invoice}
            />
            <DatePicker
              label={t("invoices.recordPayment.received")}
              value={received}
              onChange={(d) => d && setReceived(d)}
              isRequired
            />
            <Select
              label={t("invoices.recordPayment.method")}
              selectedKey={method}
              onSelectionChange={(k) => setMethod(METHODS.find((m) => m === k) ?? "other")}
            >
              {METHODS.map((m) => (
                <SelectItem key={m} id={m}>
                  {label(`accounting.payment.method.${m}`)}
                </SelectItem>
              ))}
            </Select>
            <TextField
              label={t("invoices.recordPayment.reference")}
              value={reference}
              onChange={setReference}
              maxLength={80}
            />
          </Grid>
        </Stack>
      </Form>
    </Dialog>
  );
}
