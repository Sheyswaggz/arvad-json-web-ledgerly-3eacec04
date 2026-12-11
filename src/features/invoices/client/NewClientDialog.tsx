import { Button, Dialog, Form, showToast } from "@app/ds";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { orpc, t } from "../../../shell/api/client";
import { ClientForm, clientInput, clientValid, type ClientDraft } from "./ClientForm";
import { refused, useBillingDefaults } from "./common";

const FORM_ID = "invoices-new-client";

/** Adds a customer, in the workspace's default currency and terms unless chosen otherwise, and opens their page. */
export function NewClientDialog({ onClose }: { onClose(): void }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const defaults = useBillingDefaults();
  const [draft, setDraft] = useState<ClientDraft | null>(null);
  const shown: ClientDraft = draft ?? {
    name: "",
    email: "",
    contact: "",
    phone: "",
    address: "",
    taxNumber: "",
    currency: defaults.currency,
    terms: defaults.terms,
    taxRate: null,
    notes: "",
    archived: false,
  };
  const create = useMutation(
    orpc.accounting.customers.create.mutationOptions({
      onSuccess: async (row) => {
        await queryClient.invalidateQueries({ queryKey: orpc.accounting.key() });
        showToast({ title: t("invoices.newClient.created"), tone: "success" });
        onClose();
        void navigate({ to: "/invoices/clients/$clientId", params: { clientId: row.id } });
      },
      onError: refused,
    }),
  );
  return (
    <Dialog
      title={t("invoices.newClient.label")}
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
            isDisabled={!clientValid(shown)}
            isPending={create.isPending}
          >
            {t("invoices.newClient.submit")}
          </Button>
        </>
      )}
    >
      <Form
        id={FORM_ID}
        onSubmit={(e) => {
          e.preventDefault();
          if (clientValid(shown)) create.mutate(clientInput(shown));
        }}
      >
        <ClientForm draft={shown} onChange={setDraft} editing={false} />
      </Form>
    </Dialog>
  );
}
