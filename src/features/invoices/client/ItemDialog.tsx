import {
  Button,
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
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { exponentOf } from "../../../domains/accounting/shared/money";
import type { ItemRow } from "../../../generated/schemas/invoices";
import { orpc, t } from "../../../shell/api/client";
import { label, refused, useBillingDefaults, useTaxRates } from "./common";

const UNITS = ["each", "hour", "day", "month", "project"] as const;
type Unit = (typeof UNITS)[number];
const NO_TAX = "none";
const FORM_ID = "invoices-item";

/**
 * Adds a catalogue item, or changes one: its name, price per unit and the tax rate its lines take. Prices are in
 * the workspace's default currency's minor units, as lines read them.
 */
export function ItemDialog({ onClose, item }: { onClose(): void; item?: ItemRow }) {
  const queryClient = useQueryClient();
  const { currency } = useBillingDefaults();
  const taxRates = useTaxRates();
  const scale = 10 ** exponentOf(currency);
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [price, setPrice] = useState((item?.unitPrice ?? 0) / scale);
  const [unit, setUnit] = useState<Unit>(UNITS.find((u) => u === item?.unit) ?? "each");
  const [taxRate, setTaxRate] = useState(item?.taxRate ?? NO_TAX);
  const done = async () => {
    await queryClient.invalidateQueries({ queryKey: orpc.invoices.items.key() });
    showToast({
      title: item ? t("invoices.details.saved") : t("invoices.newItem.created"),
      tone: "success",
    });
    onClose();
  };
  const create = useMutation(
    orpc.invoices.items.create.mutationOptions({ onSuccess: done, onError: refused }),
  );
  const update = useMutation(
    orpc.invoices.items.update.mutationOptions({ onSuccess: done, onError: refused }),
  );
  const valid = name.trim().length > 0 && price >= 0;
  const fields = {
    name: name.trim(),
    description: description.trim() || null,
    unitPrice: Math.round(price * scale),
    unit,
    taxRate: taxRate === NO_TAX ? null : taxRate,
  };
  return (
    <Dialog
      title={item ? t("invoices.items.edit") : t("invoices.newItem.label")}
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
            {item ? t("invoices.details.save") : t("invoices.newItem.submit")}
          </Button>
        </>
      )}
    >
      <Form
        id={FORM_ID}
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          if (item) update.mutate({ id: item.id, ...fields });
          else create.mutate(fields);
        }}
      >
        <Stack gap="md">
          <TextField
            label={t("invoices.items.name")}
            value={name}
            onChange={setName}
            maxLength={80}
            isRequired
            autoFocus
          />
          <TextField
            label={t("invoices.items.description")}
            value={description}
            onChange={setDescription}
            maxLength={200}
          />
          <Grid columns="1/2" gap="md">
            <NumberField
              label={t("invoices.items.price")}
              value={price}
              onChange={setPrice}
              minValue={0}
              formatOptions={{ style: "currency", currency }}
              isRequired
            />
            <Select
              label={t("invoices.items.unit")}
              selectedKey={unit}
              onSelectionChange={(k) => setUnit(UNITS.find((u) => u === k) ?? "each")}
            >
              {UNITS.map((u) => (
                <SelectItem key={u} id={u}>
                  {label(`invoices.item.unit.${u}`)}
                </SelectItem>
              ))}
            </Select>
            <Select
              label={t("invoices.lines.tax")}
              selectedKey={taxRate}
              onSelectionChange={(k) => setTaxRate(String(k))}
            >
              <SelectItem id={NO_TAX}>{t("invoices.lines.noTax")}</SelectItem>
              {taxRates.rows.map((r) => (
                <SelectItem key={r.id} id={r.id}>
                  {r.name}
                </SelectItem>
              ))}
            </Select>
          </Grid>
        </Stack>
      </Form>
    </Dialog>
  );
}

export function NewItemDialog({ onClose }: { onClose(): void }) {
  return <ItemDialog onClose={onClose} />;
}
