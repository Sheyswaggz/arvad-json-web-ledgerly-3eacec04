import { Button, Dialog, Form, showToast, Stack, TextArea, TextField } from "@app/ds";
import { parseDate, type CalendarDate } from "@internationalized/date";
import { useMutation } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { exponentOf } from "../../../domains/accounting/shared/money";
import type { EstimateRow, InvoiceRow } from "../../../generated/schemas/invoices";
import { appNow, orpc, t } from "../../../shell/api/client";
import { day, label, money, refused, useCustomers } from "./common";
import { DateProperty, NumberProperty, PickProperty } from "./Properties";

const DISCOUNTS = ["none", "percent", "amount"] as const;
type Discount = (typeof DISCOUNTS)[number];

const dateOf = (iso: string | null) => (iso ? parseDate(iso.slice(0, 10)) : null);
/** A picked day as the instant the document's date means: the end of that day, UTC. */
const endOf = (d: CalendarDate | null) => (d ? `${d.toString()}T23:59:59.000Z` : null);

type Props =
  | {
      kind: "invoice";
      record: InvoiceRow;
      onSaved: () => Promise<unknown>;
      onDiscarded: () => void;
    }
  | {
      kind: "estimate";
      record: EstimateRow;
      onSaved: () => Promise<unknown>;
      onDiscarded: () => void;
    };

type Header = {
  customer?: string;
  discountKind?: Discount;
  discountValue?: number;
  date?: string | null;
  title?: string;
  notes?: string | null;
};

/** Saves part of a draft's header; the server keeps every field the call leaves out. */
function useSaveHeader(
  kind: "invoice" | "estimate",
  id: string,
  onSaved: () => Promise<unknown>,
  toast: boolean,
) {
  const saved = async () => {
    await onSaved();
    if (toast) showToast({ title: t("invoices.details.saved"), tone: "success" });
  };
  const saveInvoice = useMutation(
    orpc.invoices.invoices.save.mutationOptions({
      onSuccess: saved,
      onError: refused,
    }),
  );
  const saveEstimate = useMutation(
    orpc.invoices.estimates.save.mutationOptions({
      onSuccess: saved,
      onError: refused,
    }),
  );
  const save = ({ date, ...rest }: Header) =>
    kind === "invoice"
      ? saveInvoice.mutate({
          id,
          ...rest,
          ...(date !== undefined ? { dueAt: date } : {}),
        })
      : saveEstimate.mutate({
          id,
          ...rest,
          ...(date !== undefined ? { validUntil: date } : {}),
        });
  return { save, isPending: saveInvoice.isPending || saveEstimate.isPending };
}

/**
 * A draft's side-panel properties, each edited in place and saved on its own: who it bills, its due or valid-until
 * day and its discount. Returns the facts for the record as loaded.
 */
export function useDraftFacts(
  kind: "invoice" | "estimate",
  id: string,
  onSaved: () => Promise<unknown>,
): (record: InvoiceRow | EstimateRow) => {
  label: string;
  value: ReactNode;
}[] {
  const customers = useCustomers();
  const { save } = useSaveHeader(kind, id, onSaved, false);
  return (record) => {
    const scale = 10 ** exponentOf(record.currency);
    const discount = DISCOUNTS.find((d) => d === record.discountKind) ?? "none";
    const dateIso = "dueAt" in record ? record.dueAt : record.validUntil;
    const dateName =
      kind === "invoice" ? t("invoices.details.due") : t("invoices.details.validUntil");
    const clients = customers.rows
      .filter((c) => c.currency === record.currency && (!c.archived || c.id === record.customer))
      .map((c) => ({ id: c.id, label: c.name }));
    const clientName = customers.byId.get(record.customer)?.name ?? t("invoices.facts.loading");
    return [
      {
        label: t("invoices.column.client"),
        value: (
          <PickProperty
            name={t("invoices.details.client")}
            value={clientName}
            options={clients}
            selected={record.customer}
            isDisabled={clients.length === 0}
            onPick={(customer) => save({ customer })}
          />
        ),
      },
      {
        label: kind === "invoice" ? t("invoices.column.due") : t("invoices.column.validUntil"),
        value: (
          <DateProperty
            name={dateName}
            value={dateIso ? day(dateIso) : t("invoices.facts.onSend")}
            date={dateOf(dateIso)}
            today={parseDate(appNow().toISOString().slice(0, 10))}
            clearLabel={t("invoices.facts.clearDate")}
            onPick={(d) => save({ date: endOf(d) })}
          />
        ),
      },
      {
        label: t("invoices.details.discount"),
        value: (
          <PickProperty
            name={t("invoices.details.discount")}
            value={label(`invoices.invoice.discountKind.${discount}`)}
            options={DISCOUNTS.map((d) => ({
              id: d,
              label: label(`invoices.invoice.discountKind.${d}`),
            }))}
            selected={discount}
            onPick={(id) =>
              save({
                discountKind: DISCOUNTS.find((d) => d === id) ?? "none",
                discountValue: 0,
              })
            }
          />
        ),
      },
      ...(discount === "none"
        ? []
        : [
            {
              label:
                discount === "percent"
                  ? t("invoices.details.discountPercent")
                  : t("invoices.details.discountAmount"),
              value: (
                <NumberProperty
                  name={
                    discount === "percent"
                      ? t("invoices.details.discountPercent")
                      : t("invoices.details.discountAmount")
                  }
                  value={
                    discount === "percent"
                      ? `${(record.discountValue / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}%`
                      : money(record.discountValue, record.currency)
                  }
                  number={
                    discount === "percent"
                      ? record.discountValue / 100
                      : record.discountValue / scale
                  }
                  saveLabel={t("invoices.facts.save")}
                  minValue={0}
                  maxValue={discount === "percent" ? 100 : undefined}
                  formatOptions={
                    discount === "amount"
                      ? { style: "currency", currency: record.currency }
                      : { maximumFractionDigits: 2 }
                  }
                  onSave={(n) =>
                    save({
                      discountValue: Math.round(n * (discount === "percent" ? 100 : scale)),
                    })
                  }
                />
              ),
            },
          ]),
    ];
  };
}

/** A draft's printed words: what it is for and the notes under its totals, saved together; and Discard draft. */
export function DraftHeader(props: Props) {
  const { kind, record, onSaved, onDiscarded } = props;
  const [title, setTitle] = useState(record.title);
  const [notes, setNotes] = useState(record.notes ?? "");
  const [confirming, setConfirming] = useState(false);
  const { save, isPending } = useSaveHeader(kind, record.id, onSaved, true);
  const discardInvoice = useMutation(
    orpc.invoices.invoices.discard.mutationOptions({
      onSuccess: onDiscarded,
      onError: refused,
    }),
  );
  const discardEstimate = useMutation(
    orpc.invoices.estimates.discard.mutationOptions({
      onSuccess: onDiscarded,
      onError: refused,
    }),
  );
  const formId = `invoices-draft-${record.id}`;
  return (
    <Form
      id={formId}
      onSubmit={(e) => {
        e.preventDefault();
        save({
          title: title.trim() || record.title,
          notes: notes.trim() || null,
        });
      }}
    >
      <Stack gap="md">
        <TextField
          label={t("invoices.details.title")}
          value={title}
          onChange={setTitle}
          maxLength={120}
          isRequired
        />
        <TextArea
          label={t("invoices.details.notes")}
          description={t("invoices.details.notesHelp")}
          value={notes}
          onChange={setNotes}
          maxLength={2000}
          rows={3}
        />
        <Stack direction="row" gap="sm" justify="between" wrap="wrap">
          <Button type="submit" form={formId} emphasis="outlined" isPending={isPending}>
            {t("invoices.details.save")}
          </Button>
          <Button emphasis="text" onPress={() => setConfirming(true)}>
            {t("invoices.details.discard")}
          </Button>
        </Stack>
      </Stack>
      {confirming && (
        <Dialog
          title={t("invoices.details.discardTitle")}
          isOpen
          onOpenChange={(open) => !open && setConfirming(false)}
          actions={(close) => (
            <>
              <Button emphasis="text" onPress={close}>
                {t("invoices.dialog.cancel")}
              </Button>
              <Button
                emphasis="danger"
                isPending={discardInvoice.isPending || discardEstimate.isPending}
                onPress={() =>
                  kind === "invoice"
                    ? discardInvoice.mutate({ id: record.id })
                    : discardEstimate.mutate({ id: record.id })
                }
              >
                {t("invoices.details.discardConfirm")}
              </Button>
            </>
          )}
        >
          {t("invoices.details.discardBody")}
        </Dialog>
      )}
    </Form>
  );
}
