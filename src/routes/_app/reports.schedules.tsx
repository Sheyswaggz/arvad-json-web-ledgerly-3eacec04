import { SchedulesPage } from "../../domains/reports/client/SchedulesPage";
import { createFileRoute } from "@tanstack/react-router";
import { requirePermission } from "../../shell/client/guards";
import { schedulesSearch } from "../../domains/reports/shared/search";

export const Route = createFileRoute("/_app/reports/schedules")({
  validateSearch: (search: Record<string, unknown>) => schedulesSearch.parse(search),
  beforeLoad: ({ context }) => {
    requirePermission(context, "reports.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <SchedulesPage search={Route.useSearch()} />;
}
