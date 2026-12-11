import { Button, Heading, Link, Stack, Text } from "@app/ds";
import type { ReactNode } from "react";

export interface PageAction {
  label: string;
  onPress(): void;
}

/**
 * Every page's header (research/ui-quality.md §4): an optional way back, the one title, an optional
 * badge and description, one primary action and at most one secondary, and optional tabs below.
 */
export function PageHeader({
  title,
  description,
  badge,
  back,
  primary,
  secondary,
  tabs,
}: {
  title: string;
  description?: ReactNode;
  badge?: ReactNode;
  back?: { label: string; href: string };
  primary?: PageAction;
  secondary?: PageAction;
  tabs?: ReactNode;
}) {
  return (
    <Stack gap="sm">
      {back && <Link href={back.href}>{back.label}</Link>}
      <Stack direction="row" justify="between" align="center" wrap="wrap" gap="md">
        <Stack direction="row" align="center" gap="sm">
          <Heading level={1} role="headline.lg">
            {title}
          </Heading>
          {badge}
        </Stack>
        {(primary || secondary) && (
          <Stack direction="row" gap="sm" align="center">
            {secondary && (
              <Button emphasis="outlined" onPress={secondary.onPress}>
                {secondary.label}
              </Button>
            )}
            {primary && <Button onPress={primary.onPress}>{primary.label}</Button>}
          </Stack>
        )}
      </Stack>
      {description && (
        <Text role="body.md" tone="secondary">
          {description}
        </Text>
      )}
      {tabs}
    </Stack>
  );
}
