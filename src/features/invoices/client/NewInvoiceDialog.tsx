import { NewDocumentDialog } from "./NewDocumentDialog";

export function NewInvoiceDialog({ onClose, customer }: { onClose(): void; customer?: string }) {
  return <NewDocumentDialog kind="invoice" onClose={onClose} customer={customer} />;
}
