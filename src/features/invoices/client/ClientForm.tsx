import { Grid, NumberField, Select, SelectItem, Stack, Switch, TextArea, TextField } from "@app/ds";
import { CURRENCY_CODES } from "../../../domains/accounting/shared/money";
import { t } from "../../../shell/api/client";
import { useTaxRates } from "./common";

/** A customer's fields as a form edits them; empty optional text means none. */
export interface ClientDraft {
  name: string;
  email: string;
  contact: string;
  phone: string;
  address: string;
  taxNumber: string;
  currency: string;
  terms: number;
  taxRate: string | null;
  notes: string;
  archived: boolean;
}

const NO_TAX = "none";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const clientValid = (d: ClientDraft) =>
  d.name.trim().length > 0 && EMAIL.test(d.email.trim());

/** The draft as the customers API takes it. */
export const clientInput = (d: ClientDraft) => ({
  name: d.name.trim(),
  email: d.email.trim(),
  contact: d.contact.trim() || null,
  phone: d.phone.trim() || null,
  address: d.address.trim() || null,
  taxNumber: d.taxNumber.trim() || null,
  currency: d.currency,
  terms: d.terms,
  taxRate: d.taxRate,
  notes: d.notes.trim() || null,
  archived: d.archived,
});

export function ClientForm({
  draft,
  onChange,
  editing,
}: {
  draft: ClientDraft;
  onChange(next: ClientDraft): void;
  editing: boolean;
}) {
  const taxRates = useTaxRates();
  const set =
    <K extends keyof ClientDraft>(key: K) =>
    (value: ClientDraft[K]) =>
      onChange({ ...draft, [key]: value });
  return (
    <Stack gap="md">
      <Grid columns="1/2" gap="md">
        <TextField
          label={t("invoices.client.name")}
          value={draft.name}
          onChange={set("name")}
          maxLength={120}
          isRequired
          autoFocus={!editing}
        />
        <TextField
          label={t("invoices.client.email")}
          type="email"
          value={draft.email}
          onChange={set("email")}
          maxLength={254}
          isRequired
          isInvalid={draft.email.length > 0 && !EMAIL.test(draft.email.trim())}
          errorMessage={t("invoices.client.emailInvalid")}
        />
        <TextField
          label={t("invoices.client.contact")}
          value={draft.contact}
          onChange={set("contact")}
          maxLength={80}
        />
        <TextField
          label={t("invoices.client.phone")}
          type="tel"
          value={draft.phone}
          onChange={set("phone")}
          maxLength={40}
        />
        <Select
          label={t("invoices.client.currency")}
          selectedKey={draft.currency}
          onSelectionChange={(k) => set("currency")(String(k))}
          isDisabled={editing}
        >
          {CURRENCY_CODES.map((c) => (
            <SelectItem key={c} id={c}>
              {c}
            </SelectItem>
          ))}
        </Select>
        <NumberField
          label={t("invoices.client.terms")}
          description={t("invoices.client.termsHelp")}
          value={draft.terms}
          onChange={set("terms")}
          minValue={0}
          maxValue={120}
        />
        <Select
          label={t("invoices.client.taxRate")}
          selectedKey={draft.taxRate ?? NO_TAX}
          onSelectionChange={(k) => set("taxRate")(k === NO_TAX ? null : String(k))}
        >
          <SelectItem id={NO_TAX}>{t("invoices.lines.noTax")}</SelectItem>
          {taxRates.rows.map((r) => (
            <SelectItem key={r.id} id={r.id}>
              {r.name}
            </SelectItem>
          ))}
        </Select>
        <TextField
          label={t("invoices.client.taxNumber")}
          value={draft.taxNumber}
          onChange={set("taxNumber")}
          maxLength={40}
        />
      </Grid>
      <TextArea
        label={t("invoices.client.address")}
        value={draft.address}
        onChange={set("address")}
        maxLength={300}
        rows={2}
      />
      <TextArea
        label={t("invoices.client.notes")}
        value={draft.notes}
        onChange={set("notes")}
        maxLength={1000}
        rows={2}
      />
      {editing && (
        <Switch isSelected={draft.archived} onChange={set("archived")}>
          {t("invoices.client.archived")}
        </Switch>
      )}
    </Stack>
  );
}
