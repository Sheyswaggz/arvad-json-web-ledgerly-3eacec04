import { LibraryPage } from "../../domains/reports/client/LibraryPage";
import { createFileRoute } from "@tanstack/react-router";
import { librarySearch } from "../../domains/reports/shared/search";
import { requirePermission } from "../../shell/client/guards";

export const Route = createFileRoute("/_app/reports/new")({
  validateSearch: (search: Record<string, unknown>) => librarySearch.parse(search),
  beforeLoad: ({ context }) => {
    requirePermission(context, "reports.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <LibraryPage search={Route.useSearch()} />;
}
