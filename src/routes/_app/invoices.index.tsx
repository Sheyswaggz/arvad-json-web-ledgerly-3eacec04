import { InvoicesPage } from "../../features/invoices/client/InvoicesPage";
import { createFileRoute } from "@tanstack/react-router";
import { invoicesSearch } from "../../features/invoices/shared/search";
import { requirePermission } from "../../shell/client/guards";

export const Route = createFileRoute("/_app/invoices/")({
  validateSearch: (search: Record<string, unknown>) => invoicesSearch.parse(search),
  beforeLoad: ({ context }) => {
    requirePermission(context, "accounting.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <InvoicesPage search={Route.useSearch()} />;
}
