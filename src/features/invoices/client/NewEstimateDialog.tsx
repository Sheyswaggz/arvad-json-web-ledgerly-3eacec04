import { NewDocumentDialog } from "./NewDocumentDialog";

export function NewEstimateDialog({ onClose, customer }: { onClose(): void; customer?: string }) {
  return <NewDocumentDialog kind="estimate" onClose={onClose} customer={customer} />;
}
