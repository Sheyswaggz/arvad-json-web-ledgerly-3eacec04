import { useState } from "react";
import { DropZone, Stack, Text } from "../../../src/index.js";
import type { Example } from "../../types.js";

function Receipts() {
  const [names, setNames] = useState<string[]>([]);
  return (
    <Stack gap="sm">
      <DropZone
        acceptedFileTypes={["application/pdf", "image/png", "image/jpeg"]}
        allowsMultiple
        hint="PDF, PNG or JPEG, up to 10 MB each"
        onFiles={(files) => setNames(files.map((f) => f.name))}
      />
      <Text as="p" tone="secondary" aria-live="polite">
        {names.length ? `Added: ${names.join(", ")}` : "No receipts added yet"}
      </Text>
    </Stack>
  );
}

export default [
  { name: "Drop or browse", render: () => <Receipts /> },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        <DropZone data-ds-state="dropTarget" label="Drop the contract here" hint="One PDF" onFiles={() => {}} />
        <DropZone isDisabled label="Uploads are paused" hint="Try again after the backup finishes" onFiles={() => {}} />
      </div>
    ),
  },
] satisfies Example[];
