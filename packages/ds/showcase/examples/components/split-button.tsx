import { useState } from "react";
import { CalendarIcon, DownloadIcon } from "../../../src/icons/index.js";
import { SplitButton, Stack, Text } from "../../../src/index.js";
import type { Example } from "../../types.js";

function Send() {
  const [last, setLast] = useState("Nothing sent yet");
  return (
    <Stack gap="sm">
      <SplitButton
        onPress={() => setLast("Invoice sent")}
        onAction={(id) => setLast(id === "later" ? "Scheduled for tomorrow, 9:00" : "PDF downloaded")}
        actions={[
          { id: "later", label: "Send later", icon: <CalendarIcon /> },
          { id: "pdf", label: "Download PDF", icon: <DownloadIcon /> },
        ]}
      >
        Send invoice
      </SplitButton>
      <Text as="p" tone="secondary" aria-live="polite">
        {last}
      </Text>
    </Stack>
  );
}

export default [
  { name: "Send with options", render: () => <Send /> },
  {
    name: "Disabled",
    render: () => (
      <SplitButton isDisabled actions={[{ id: "later", label: "Send later" }]}>
        Send invoice
      </SplitButton>
    ),
  },
] satisfies Example[];
