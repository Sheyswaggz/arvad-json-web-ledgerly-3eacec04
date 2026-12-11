import { EstimatesPage } from "../../features/invoices/client/EstimatesPage";
import { createFileRoute } from "@tanstack/react-router";
import { estimatesSearch } from "../../features/invoices/shared/search";
import { requirePermission } from "../../shell/client/guards";

export const Route = createFileRoute("/_app/invoices/estimates/")({
  validateSearch: (search: Record<string, unknown>) => estimatesSearch.parse(search),
  beforeLoad: ({ context }) => {
    requirePermission(context, "accounting.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <EstimatesPage search={Route.useSearch()} />;
}
