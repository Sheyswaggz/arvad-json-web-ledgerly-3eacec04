import { Badge } from "@app/ds";

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

/** An enum value as a toned pill with its label from copy; never the raw value (enum-label-missing). */
export function StatusPill({ label, tone = "neutral" }: { label: string; tone?: Tone }) {
  return (
    <Badge kind="label" tone={tone === "neutral" ? "neutral" : tone} emphasis="tonal">
      {label}
    </Badge>
  );
}
