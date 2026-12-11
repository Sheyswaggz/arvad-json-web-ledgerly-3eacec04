import { useState } from "react";
import { GridList, GridListItem, Heading, SplitView, Stack, Text } from "../../../src/index.js";
import type { Example } from "../../types.js";

const MESSAGES = [
  { id: "m1", from: "Linden Bakery", subject: "Leak under the prep sink", body: "Water is pooling under the prep sink again. It started after the weekend clean." },
  { id: "m2", from: "Harbour Street Studio", subject: "Rewire quote", body: "Could the quote include the back office lighting as well?" },
  { id: "m3", from: "Elm Row Dental", subject: "Annual inspection", body: "Thursday morning suits us; the side entrance will be open from eight." },
];

function Inbox({ initial }: { initial?: string }) {
  const [open, setOpen] = useState<string | undefined>(initial);
  const message = MESSAGES.find((m) => m.id === open);
  return (
    <SplitView
      listLabel="Inbox"
      detailLabel={message?.subject}
      onBack={() => setOpen(undefined)}
      list={
        <GridList
          aria-label="Messages"
          items={MESSAGES}
          selectionMode="single"
          selectedKeys={open ? [open] : []}
          onSelectionChange={(keys) => keys !== "all" && setOpen(keys.values().next().value as string | undefined)}
        >
          {(m) => (
            <GridListItem id={m.id} textValue={m.subject} description={m.from}>
              {m.subject}
            </GridListItem>
          )}
        </GridList>
      }
      detail={
        message && (
          <Stack gap="sm">
            <Heading level={2} role="title.lg">
              {message.subject}
            </Heading>
            <Text as="p" tone="secondary">
              {message.from}
            </Text>
            <Text as="p">{message.body}</Text>
          </Stack>
        )
      }
    />
  );
}

export default [
  { name: "Message open", render: () => <Inbox initial="m1" /> },
  { name: "Nothing open", render: () => <Inbox /> },
] satisfies Example[];
