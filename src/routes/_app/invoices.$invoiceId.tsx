import { InvoicePage } from "../../features/invoices/client/InvoicePage";
import { createFileRoute } from "@tanstack/react-router";
import { requirePermission } from "../../shell/client/guards";

export const Route = createFileRoute("/_app/invoices/$invoiceId")({
  beforeLoad: ({ context }) => {
    requirePermission(context, "accounting.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <InvoicePage params={Route.useParams()} />;
}
