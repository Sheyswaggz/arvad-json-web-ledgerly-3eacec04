import { TaxRatesPage } from "../../features/invoices/client/TaxRatesPage";
import { createFileRoute } from "@tanstack/react-router";
import { requirePermission } from "../../shell/client/guards";

export const Route = createFileRoute("/_app/invoices/taxes")({
  beforeLoad: ({ context }) => {
    requirePermission(context, "accounting.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <TaxRatesPage />;
}
