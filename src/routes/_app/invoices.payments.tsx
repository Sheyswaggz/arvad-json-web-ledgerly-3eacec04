import { PaymentsPage } from "../../features/invoices/client/PaymentsPage";
import { createFileRoute } from "@tanstack/react-router";
import { requirePermission } from "../../shell/client/guards";
import { textSearch } from "../../features/invoices/shared/search";

export const Route = createFileRoute("/_app/invoices/payments")({
  validateSearch: (search: Record<string, unknown>) => textSearch.parse(search),
  beforeLoad: ({ context }) => {
    requirePermission(context, "accounting.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <PaymentsPage search={Route.useSearch()} />;
}
