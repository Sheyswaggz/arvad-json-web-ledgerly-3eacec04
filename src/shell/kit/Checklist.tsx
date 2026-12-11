import { Button, Card, Link, ProgressBar, Skeleton, Stack, Text } from "@app/ds";
import { t } from "../client/i18n";
import { SkeletonLine } from "./Loading";

export interface ChecklistItem {
  id: string;
  label: string;
  href: string;
  done: boolean;
}

/** The getting-started checklist (ui-quality.md §5): progress, each step a link, dismissible; gone when complete. */
export function Checklist({
  items,
  onDismiss,
}: {
  items: readonly ChecklistItem[];
  onDismiss(): void;
}) {
  const done = items.filter((i) => i.done).length;
  if (!items.length || done === items.length) return null;
  const progress = t("shell.onboarding.progress", {
    done: String(done),
    total: String(items.length),
  });
  return (
    <Card
      title={t("shell.onboarding.title")}
      headingLevel={2}
      footer={
        <Button emphasis="text" onPress={onDismiss}>
          {t("shell.onboarding.dismiss")}
        </Button>
      }
    >
      <Stack gap="md">
        <ProgressBar label={progress} value={(done / items.length) * 100} />
        <Stack gap="sm">
          {items.map((i) => (
            <Stack key={i.id} direction="row" gap="sm" align="center">
              <Text role="label.md" tone={i.done ? "success" : "secondary"} aria-hidden="true">
                {i.done ? "✓" : "○"}
              </Text>
              {i.done ? (
                <Text tone="secondary">{i.label}</Text>
              ) : (
                <Link href={i.href}>{i.label}</Link>
              )}
            </Stack>
          ))}
        </Stack>
      </Stack>
    </Card>
  );
}

/** The checklist while its items load: the real title, the progress bar's line and one line per step. */
export function ChecklistSkeleton({ steps }: { steps: number }) {
  return (
    <Card title={t("shell.onboarding.title")} headingLevel={2} footer={<Skeleton shape="button" />}>
      <Stack gap="md">
        <SkeletonLine role="label.md" width="sm" />
        <Skeleton shape="text" lines={1} />
        <Stack gap="sm">
          {Array.from({ length: steps }, (_, i) => (
            <SkeletonLine key={i} role="body.md" width={i % 2 ? "md" : "lg"} />
          ))}
        </Stack>
      </Stack>
    </Card>
  );
}
