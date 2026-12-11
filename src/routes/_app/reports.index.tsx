import { ReportsPage } from "../../domains/reports/client/ReportsPage";
import { createFileRoute } from "@tanstack/react-router";
import { reportsSearch } from "../../domains/reports/shared/search";
import { requirePermission } from "../../shell/client/guards";

export const Route = createFileRoute("/_app/reports/")({
  validateSearch: (search: Record<string, unknown>) => reportsSearch.parse(search),
  beforeLoad: ({ context }) => {
    requirePermission(context, "reports.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <ReportsPage search={Route.useSearch()} />;
}
