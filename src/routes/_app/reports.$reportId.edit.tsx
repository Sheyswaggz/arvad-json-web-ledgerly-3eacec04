import { BuilderPage } from "../../domains/reports/client/BuilderPage";
import { builderSearch } from "../../domains/reports/shared/search";
import { createFileRoute } from "@tanstack/react-router";
import { requirePermission } from "../../shell/client/guards";

export const Route = createFileRoute("/_app/reports/$reportId/edit")({
  validateSearch: (search: Record<string, unknown>) => builderSearch.parse(search),
  beforeLoad: ({ context }) => {
    requirePermission(context, "reports.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <BuilderPage params={Route.useParams()} search={Route.useSearch()} />;
}
