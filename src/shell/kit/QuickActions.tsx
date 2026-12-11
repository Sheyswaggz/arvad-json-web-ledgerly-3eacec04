import { Button, Heading, Skeleton, Stack } from "@app/ds";
import { AppIcon } from "./icon";

export { quickActionIds, splitQuickActions, QUICK_ACTIONS_MAX } from "./quick-actions";

/** One quick action: its label from the copy catalogue, its icon, and what pressing it does. */
export interface QuickAction {
  /** The action's id. */
  id: string;
  /** Its label. */
  label: string;
  /** A semantic icon id. */
  icon?: string;
  /** Runs the action. */
  onPress(): void;
}

/**
 * A short row of the actions a person may run, under its heading (none when the section around it draws one);
 * nothing with fewer than two.
 */
export function QuickActions({
  title,
  actions,
}: {
  title?: string;
  actions: readonly QuickAction[];
}) {
  if (actions.length < 2) return null;
  const row = (
    <Stack direction="row" gap="sm" wrap="wrap">
      {actions.map((a) => (
        <Button
          key={a.id}
          emphasis="outlined"
          leadingIcon={a.icon ? <AppIcon id={a.icon} size="sm" /> : undefined}
          onPress={a.onPress}
        >
          {a.label}
        </Button>
      ))}
    </Stack>
  );
  if (title === undefined) return row;
  return (
    <Stack gap="sm">
      <Heading level={2} role="title.md">
        {title}
      </Heading>
      {row}
    </Stack>
  );
}

/** The quick-actions row while the actions are worked out: the real heading and one button's place per action. */
export function QuickActionsSkeleton({ title, count }: { title: string; count: number }) {
  if (count < 2) return null;
  return (
    <Stack gap="sm">
      <Heading level={2} role="title.md">
        {title}
      </Heading>
      <Stack direction="row" gap="sm" wrap="wrap">
        {Array.from({ length: count }, (_, i) => (
          <Skeleton key={i} shape="button" />
        ))}
      </Stack>
    </Stack>
  );
}
