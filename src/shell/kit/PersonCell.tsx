import { Avatar, Stack, Text } from "@app/ds";

/** A person as an initials avatar on a tint from their name, with the name beside it. */
export function PersonCell({ name, detail }: { name: string; detail?: string }) {
  return (
    <Stack direction="row" gap="sm" align="center">
      <Avatar name={name} size="sm" decorative />
      <Stack gap="none">
        <Text role="body.md">{name}</Text>
        {detail && (
          <Text role="caption" tone="secondary">
            {detail}
          </Text>
        )}
      </Stack>
    </Stack>
  );
}
