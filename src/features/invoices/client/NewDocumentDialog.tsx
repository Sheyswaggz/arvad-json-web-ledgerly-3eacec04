import { Button, Dialog, Form, Select, SelectItem, showToast, Stack, TextField } from "@app/ds";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { orpc, t } from "../../../shell/api/client";
import { refused, useCustomers } from "./common";

/**
 * Starts a draft invoice or estimate for a client: what it is for and who it bills. The draft opens at once, and
 * the server gives it its number and prices it as lines are added.
 */
export function NewDocumentDialog({
  kind,
  onClose,
  customer: fixed,
}: {
  kind: "invoice" | "estimate";
  onClose(): void;
  customer?: string;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const customers = useCustomers();
  const [customer, setCustomer] = useState(fixed ?? "");
  const [title, setTitle] = useState("");
  const formId = `invoices-new-${kind}`;
  const opened = async (id: string) => {
    await queryClient.invalidateQueries({ queryKey: orpc.invoices.key() });
    showToast({
      title: kind === "invoice" ? t("invoices.new.created") : t("invoices.newEstimate.created"),
      tone: "success",
    });
    onClose();
    if (kind === "invoice")
      void navigate({ to: "/invoices/$invoiceId", params: { invoiceId: id } });
    else void navigate({ to: "/invoices/estimates/$estimateId", params: { estimateId: id } });
  };
  const createInvoice = useMutation(
    orpc.invoices.invoices.create.mutationOptions({
      onSuccess: (r) => opened(r.id),
      onError: refused,
    }),
  );
  const createEstimate = useMutation(
    orpc.invoices.estimates.create.mutationOptions({
      onSuccess: (r) => opened(r.id),
      onError: refused,
    }),
  );
  const chosen = customers.byId.get(customer);
  const valid = !!chosen && title.trim().length > 0;
  return (
    <Dialog
      title={kind === "invoice" ? t("invoices.new.label") : t("invoices.newEstimate.label")}
      isOpen
      onOpenChange={(o) => !o && onClose()}
      actions={(close) => (
        <>
          <Button emphasis="text" onPress={close}>
            {t("invoices.dialog.cancel")}
          </Button>
          <Button
            type="submit"
            form={formId}
            isDisabled={!valid}
            isPending={createInvoice.isPending || createEstimate.isPending}
          >
            {t("invoices.new.submit")}
          </Button>
        </>
      )}
    >
      <Form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          if (!chosen || !valid) return;
          const draft = { title: title.trim(), customer: chosen.id, currency: chosen.currency };
          if (kind === "invoice") createInvoice.mutate(draft);
          else createEstimate.mutate(draft);
        }}
      >
        <Stack gap="md">
          <Select
            label={t("invoices.details.client")}
            selectedKey={customer || null}
            onSelectionChange={(k) => setCustomer(String(k))}
            isRequired
            isDisabled={!!fixed}
            state={customers.query.isPending ? "loading" : "ready"}
          >
            {customers.rows
              .filter((c) => !c.archived || c.id === fixed)
              .map((c) => (
                <SelectItem key={c.id} id={c.id} detail={c.currency}>
                  {c.name}
                </SelectItem>
              ))}
          </Select>
          <TextField
            label={t("invoices.details.title")}
            description={t("invoices.new.titleHelp")}
            value={title}
            onChange={setTitle}
            maxLength={120}
            isRequired
            autoFocus={!!fixed}
          />
        </Stack>
      </Form>
    </Dialog>
  );
}
