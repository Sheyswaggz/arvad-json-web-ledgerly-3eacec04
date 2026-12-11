import { AgingPage } from "../../features/invoices/client/AgingPage";
import { createFileRoute } from "@tanstack/react-router";
import { requirePermission } from "../../shell/client/guards";

export const Route = createFileRoute("/_app/invoices/aging")({
  beforeLoad: ({ context }) => {
    requirePermission(context, "accounting.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <AgingPage />;
}
