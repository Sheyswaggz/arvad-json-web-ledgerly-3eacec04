import { useState } from "react";
import { DownloadIcon, EditIcon, TrashIcon } from "../../../src/icons/index.js";
import { ContextMenu, FileCard, Stack, Text } from "../../../src/index.js";
import type { Example } from "../../types.js";

function File() {
  const [last, setLast] = useState("Right-click the file, or focus it and press Shift+F10");
  return (
    <Stack gap="sm">
      <ContextMenu
        label="Actions for March receipt.pdf"
        onAction={(id) => setLast(`Chose ${id}`)}
        actions={[
          { id: "download", label: "Download", icon: <DownloadIcon /> },
          { id: "rename", label: "Rename", icon: <EditIcon /> },
          { id: "delete", label: "Delete", icon: <TrashIcon />, tone: "danger" },
        ]}
      >
        <FileCard name="March receipt.pdf" type="application/pdf" size={248_000} href="#march-receipt" />
      </ContextMenu>
      <Text as="p" tone="secondary" aria-live="polite">
        {last}
      </Text>
    </Stack>
  );
}

export default [{ name: "On a file", render: () => <File /> }] satisfies Example[];
