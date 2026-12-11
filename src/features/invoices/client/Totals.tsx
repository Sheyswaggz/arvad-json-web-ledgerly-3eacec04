import { Stack, Text } from "@app/ds";
import { money } from "./common";

/** A document's figures as a right-aligned summary: label, amount, the last strong rows bold. */
export function Totals({
  rows,
  currency,
}: {
  rows: { label: string; amount: number; strong?: boolean }[];
  currency: string;
}) {
  return (
    <Stack gap="xs">
      {rows.map((r) => (
        <Stack key={r.label} direction="row" justify="between" gap="md">
          <Text role={r.strong ? "title.sm" : "body.md"} tone={r.strong ? "primary" : "secondary"}>
            {r.label}
          </Text>
          <Text role={r.strong ? "title.sm" : "body.md"}>{money(r.amount, currency)}</Text>
        </Stack>
      ))}
    </Stack>
  );
}
