import { ReportPage } from "../../domains/reports/client/ReportPage";
import { createFileRoute } from "@tanstack/react-router";
import { requirePermission } from "../../shell/client/guards";

export const Route = createFileRoute("/_app/reports/$reportId/")({
  beforeLoad: ({ context }) => {
    requirePermission(context, "reports.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <ReportPage params={Route.useParams()} />;
}
