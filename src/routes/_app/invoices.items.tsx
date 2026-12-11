import { ItemsPage } from "../../features/invoices/client/ItemsPage";
import { createFileRoute } from "@tanstack/react-router";
import { requirePermission } from "../../shell/client/guards";
import { textSearch } from "../../features/invoices/shared/search";

export const Route = createFileRoute("/_app/invoices/items")({
  validateSearch: (search: Record<string, unknown>) => textSearch.parse(search),
  beforeLoad: ({ context }) => {
    requirePermission(context, "accounting.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <ItemsPage search={Route.useSearch()} />;
}
