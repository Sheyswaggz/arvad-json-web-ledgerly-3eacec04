import { EstimatePage } from "../../features/invoices/client/EstimatePage";
import { createFileRoute } from "@tanstack/react-router";
import { requirePermission } from "../../shell/client/guards";

export const Route = createFileRoute("/_app/invoices/estimates/$estimateId")({
  beforeLoad: ({ context }) => {
    requirePermission(context, "accounting.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <EstimatePage params={Route.useParams()} />;
}
