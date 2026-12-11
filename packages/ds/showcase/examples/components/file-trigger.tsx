import { useState } from "react";
import { UploadIcon, CameraIcon } from "../../../src/icons/index.js";
import { Button, FileTrigger, Stack, Text, buttonOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

// A secondary action in whichever emphasis the system offers.
const secondary = buttonOptions.emphasis.find((e) => e !== "filled" && e !== "danger") ?? buttonOptions.emphasis[0];

function Chosen({ multiple }: { multiple?: boolean }) {
  const [names, setNames] = useState<string[]>([]);
  return (
    <Stack gap="sm">
      <FileTrigger
        acceptedFileTypes={["application/pdf", "image/png", "image/jpeg"]}
        allowsMultiple={multiple}
        onSelect={(files) => setNames(files ? Array.from(files, (f) => f.name) : [])}
      >
        <Button emphasis={secondary} leadingIcon={<UploadIcon />}>
          {multiple ? "Attach files" : "Attach a file"}
        </Button>
      </FileTrigger>
      <Text as="p" tone="secondary" aria-live="polite">
        {names.length ? `Chosen: ${names.join(", ")}` : "PDF, PNG or JPEG"}
      </Text>
    </Stack>
  );
}

export default [
  {
    name: "Files",
    render: () => (
      <div className="showcase-row">
        <Chosen />
        <Chosen multiple />
      </div>
    ),
  },
  {
    name: "Camera",
    render: () => (
      <div className="showcase-row">
        <FileTrigger acceptedFileTypes={["image/*"]} defaultCamera="environment">
          <Button emphasis={secondary} leadingIcon={<CameraIcon />}>
            Photograph the receipt
          </Button>
        </FileTrigger>
      </div>
    ),
  },
] satisfies Example[];
