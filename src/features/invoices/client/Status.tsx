import { Text } from "@app/ds";
import { StatusPill, type Tone } from "../../../shell/api/client";

/** A status in a list: a toned pill when it needs attention (warning, danger), plain text when it is the usual. */
export function Status({ label, tone }: { label: string; tone: Tone | undefined }) {
  return tone === "danger" || tone === "warning" ? (
    <StatusPill label={label} tone={tone} />
  ) : (
    <Text role="body.md" tone="secondary">
      {label}
    </Text>
  );
}
