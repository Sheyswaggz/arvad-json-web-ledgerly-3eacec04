import {
  Button,
  Cell,
  Column,
  Dialog,
  Form,
  Grid,
  Menu,
  MenuItem,
  MenuTrigger,
  NumberField,
  Row,
  Select,
  SelectItem,
  Stack,
  Table,
  TableBody,
  TableHeader,
  Text,
  TextField,
} from "@app/ds";
import { ChevronDownIcon, PlusIcon, TrashIcon } from "@app/ds/icons";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { exponentOf } from "../../../domains/accounting/shared/money";
import type { ItemRow, LineRow } from "../../../generated/schemas/invoices";
import type { TaxRateRow } from "../../../generated/schemas/accounting";
import { orpc, t } from "../../../shell/api/client";
import { label, money, rate, refused } from "./common";

// A document's lines as one table. On a draft a line opens its editor when clicked, a new line opens it at once,
// and a catalogue item adds its line priced; the server prices the document again after every save.

const NO_ITEM = "none";
const NO_TAX = "none";

interface LineEditorProps {
  kind: "invoice" | "estimate";
  docId: string;
  currency: string;
  editable: boolean;
  lines: readonly LineRow[];
  items: readonly ItemRow[];
  taxRates: readonly TaxRateRow[];
  /** Refetches the document and its lines after a write. */
  onSaved: () => Promise<unknown>;
}

const quantityText = (q: number) => q.toLocaleString("en-US", { maximumFractionDigits: 2 });

export function LineEditor({
  kind,
  docId,
  currency,
  editable,
  lines: unordered,
  items,
  taxRates,
  onSaved,
}: LineEditorProps) {
  const lines = [...unordered].sort((a, b) => a.position - b.position);
  const [editing, setEditing] = useState<LineRow | null>(null);
  const [adding, setAdding] = useState(false);
  const filter: Record<string, string> = { [kind]: docId };
  /** Adds a blank line and returns it, read back from the server, which numbers its position. */
  const addBlank = async () => {
    await (kind === "invoice"
      ? orpc.invoices.invoices.addLine.call({ id: docId })
      : orpc.invoices.estimates.addLine.call({ id: docId }));
    const fresh = await orpc.invoices.lines.list.call({ filters: filter });
    return fresh.rows.reduce<LineRow | null>(
      (last, l) => (!last || l.position > last.position ? l : last),
      null,
    );
  };
  const add = async (item: string | null) => {
    setAdding(true);
    try {
      const line = await addBlank();
      if (line && item) await orpc.invoices.lines.save.call({ id: line.id, item });
      await onSaved();
      if (line && !item) setEditing(line);
    } catch (error) {
      refused(error);
    } finally {
      setAdding(false);
    }
  };
  const scale = 10 ** exponentOf(currency);
  const taxed = lines.some((l) => l.taxBps > 0 || l.taxRate !== null);
  const discounted = lines.some((l) => l.discountBps > 0);
  const descriptionOf = (l: LineRow) =>
    l.kind === "lateFee" ? label("invoices.line.kind.lateFee") : (l.description ?? "");
  const rateOf = (l: LineRow) => (l.taxBps ? rate(l.taxBps) : t("invoices.lines.noTax"));
  const editableLine = (l: LineRow) => editable && l.kind === "item";

  const table = (
    <Table
      aria-label={t("invoices.lines.title")}
      overflow="scroll"
      onRowAction={(key) => {
        const l = lines.find((x) => x.id === key);
        if (l && editableLine(l)) setEditing(l);
      }}
    >
      <TableHeader>
        <Column isRowHeader>{t("invoices.lines.description")}</Column>
        <Column numeric>{t("invoices.lines.quantity")}</Column>
        <Column numeric>{t("invoices.lines.unitPrice")}</Column>
        {taxed ? <Column numeric>{t("invoices.lines.tax")}</Column> : null}
        {discounted ? <Column numeric>{t("invoices.lines.discountShort")}</Column> : null}
        <Column numeric>{t("invoices.lines.amount")}</Column>
      </TableHeader>
      <TableBody>
        {lines.map((l) => (
          <Row key={l.id} id={l.id}>
            <Cell>
              {descriptionOf(l) || <Text tone="secondary">{t("invoices.lines.untitled")}</Text>}
            </Cell>
            <Cell numeric label={t("invoices.lines.quantity")} short>
              {quantityText(l.quantity)}
            </Cell>
            <Cell numeric label={t("invoices.lines.unitPrice")} short>
              {money(l.unitPrice, currency)}
            </Cell>
            {taxed ? (
              <Cell numeric label={t("invoices.lines.tax")} short>
                {rateOf(l)}
              </Cell>
            ) : null}
            {discounted ? (
              <Cell numeric label={t("invoices.lines.discountShort")} short>
                {l.discountBps ? rate(l.discountBps) : ""}
              </Cell>
            ) : null}
            <Cell numeric label={t("invoices.lines.amount")} short>
              {money(l.amount, currency)}
            </Cell>
          </Row>
        ))}
      </TableBody>
    </Table>
  );

  if (!editable) return table;

  return (
    <Stack gap="md">
      {lines.length === 0 ? <Text tone="secondary">{t("invoices.lines.empty")}</Text> : table}
      <Stack direction="row" gap="sm" wrap="wrap">
        <Button
          emphasis="outlined"
          leadingIcon={<PlusIcon />}
          onPress={() => void add(null)}
          isPending={adding}
        >
          {t("invoices.lines.add")}
        </Button>
        {items.length > 0 && (
          <MenuTrigger>
            <Button emphasis="outlined" trailingIcon={<ChevronDownIcon />} isDisabled={adding}>
              {t("invoices.lines.addItem")}
            </Button>
            <Menu onAction={(key) => void add(String(key))}>
              {items.map((it) => (
                <MenuItem key={it.id} id={it.id} description={money(it.unitPrice, currency)}>
                  {it.name}
                </MenuItem>
              ))}
            </Menu>
          </MenuTrigger>
        )}
      </Stack>
      {editing && (
        <LineDialog
          // A fresh dialog per line, so its fields start from what was saved.
          key={`${editing.id}:${editing.updatedAt}`}
          line={editing}
          currency={currency}
          scale={scale}
          items={items}
          taxRates={taxRates}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
        />
      )}
    </Stack>
  );
}

/** One line's fields in a dialog, saved together. Picking a catalogue item fills its name, price and tax rate. */
function LineDialog({
  line,
  currency,
  scale,
  items,
  taxRates,
  onClose,
  onSaved,
}: {
  line: LineRow;
  currency: string;
  scale: number;
  items: readonly ItemRow[];
  taxRates: readonly TaxRateRow[];
  onClose: () => void;
  onSaved: () => Promise<unknown>;
}) {
  const [item, setItem] = useState(line.item ?? NO_ITEM);
  const [description, setDescription] = useState(line.description ?? "");
  const [quantity, setQuantity] = useState(line.quantity);
  const [price, setPrice] = useState(line.unitPrice / scale);
  const [taxRate, setTaxRate] = useState(line.taxRate ?? NO_TAX);
  const [discount, setDiscount] = useState(line.discountBps / 100);
  const [missing, setMissing] = useState(false);
  const done = {
    onSuccess: async () => {
      await onSaved();
      onClose();
    },
    onError: refused,
  };
  const save = useMutation(orpc.invoices.lines.save.mutationOptions(done));
  const drop = useMutation(orpc.invoices.lines.drop.mutationOptions(done));
  const pick = (key: string) => {
    setItem(key);
    const it = items.find((i) => i.id === key);
    if (!it) return;
    setDescription(it.name);
    setPrice(it.unitPrice / scale);
    if (it.taxRate) setTaxRate(it.taxRate);
  };
  const formId = `invoices-line-${line.id}`;
  const submit = () => {
    const text = description.trim();
    if (!text) {
      setMissing(true);
      return;
    }
    const chosen = item === NO_ITEM ? null : item;
    save.mutate({
      id: line.id,
      ...(chosen !== line.item ? { item: chosen } : {}),
      description: text,
      quantity: Number.isFinite(quantity) ? Math.round(quantity * 100) / 100 : line.quantity,
      unitPrice: Number.isFinite(price) ? Math.round(price * scale) : line.unitPrice,
      taxRate: taxRate === NO_TAX ? null : taxRate,
      discountBps: Number.isFinite(discount) ? Math.round(discount * 100) : line.discountBps,
    });
  };
  return (
    <Dialog
      title={t("invoices.lines.editTitle")}
      isOpen
      onOpenChange={(open) => !open && onClose()}
      actions={(close) => (
        <>
          <Button
            emphasis="text"
            leadingIcon={<TrashIcon />}
            onPress={() => drop.mutate({ id: line.id })}
            isPending={drop.isPending}
          >
            {t("invoices.lines.remove")}
          </Button>
          <Button emphasis="text" onPress={close}>
            {t("invoices.dialog.cancel")}
          </Button>
          <Button type="submit" form={formId} emphasis="filled" isPending={save.isPending}>
            {t("invoices.lines.save")}
          </Button>
        </>
      )}
    >
      <Form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Stack gap="md">
          {items.length > 0 && (
            <Select
              label={t("invoices.lines.item")}
              selectedKey={item}
              onSelectionChange={(key) => pick(String(key))}
            >
              <SelectItem id={NO_ITEM}>{t("invoices.lines.customItem")}</SelectItem>
              {items.map((it) => (
                <SelectItem key={it.id} id={it.id} detail={money(it.unitPrice, currency)}>
                  {it.name}
                </SelectItem>
              ))}
            </Select>
          )}
          <TextField
            label={t("invoices.lines.description")}
            value={description}
            onChange={(v) => {
              setDescription(v);
              setMissing(false);
            }}
            maxLength={200}
            isRequired
            isInvalid={missing}
            errorMessage={missing ? t("invoices.lines.needDescription") : undefined}
            autoFocus
          />
          <Grid columns="1/2" gap="md">
            <NumberField
              label={t("invoices.lines.quantity")}
              value={quantity}
              onChange={setQuantity}
              minValue={0.01}
              maxValue={100_000}
              formatOptions={{ maximumFractionDigits: 2 }}
            />
            <NumberField
              label={t("invoices.lines.unitPrice")}
              value={price}
              onChange={setPrice}
              minValue={0}
              formatOptions={{ style: "currency", currency }}
            />
            <Select
              label={t("invoices.lines.tax")}
              selectedKey={taxRate}
              onSelectionChange={(key) => setTaxRate(String(key))}
            >
              <SelectItem id={NO_TAX}>{t("invoices.lines.noTax")}</SelectItem>
              {taxRates.map((r) => (
                <SelectItem key={r.id} id={r.id} detail={rate(r.rate)}>
                  {r.name}
                </SelectItem>
              ))}
            </Select>
            <NumberField
              label={t("invoices.lines.discount")}
              value={discount}
              onChange={setDiscount}
              minValue={0}
              maxValue={100}
              formatOptions={{ maximumFractionDigits: 2 }}
            />
          </Grid>
        </Stack>
      </Form>
    </Dialog>
  );
}
