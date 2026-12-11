import { FileCard, Stack } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "States",
    render: () => (
      <Stack gap="sm">
        <FileCard name="March receipt.pdf" type="application/pdf" size={248_000} href="#march-receipt" onRemove={() => {}} />
        <FileCard name="Site photo, north wall.jpg" type="image/jpeg" size={3_400_000} status="uploading" progress={62} onRemove={() => {}} />
        <FileCard name="Floor plan.png" type="image/png" size={1_200_000} status="uploading" />
        <FileCard name="Quote 2041.docx" size={88_400} status="failed" error="The file is larger than 10 MB." onRemove={() => {}} />
      </Stack>
    ),
  },
  {
    name: "Long name",
    render: () => (
      <FileCard
        name="Northfield-Repairs-annual-maintenance-agreement-signed-copy-final-version-2026.pdf"
        type="application/pdf"
        size={512}
        href="#agreement"
        onRemove={() => {}}
      />
    ),
  },
  {
    name: "Loading",
    render: () => (
      <Stack gap="sm">
        <FileCard name="" state="loading" />
        <FileCard name="Inspection report.pdf" state="loading" />
      </Stack>
    ),
  },
] satisfies Example[];
