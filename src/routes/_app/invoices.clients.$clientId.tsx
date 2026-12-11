import { ClientPage } from "../../features/invoices/client/ClientPage";
import { createFileRoute } from "@tanstack/react-router";
import { requirePermission } from "../../shell/client/guards";

export const Route = createFileRoute("/_app/invoices/clients/$clientId")({
  beforeLoad: ({ context }) => {
    requirePermission(context, "accounting.read");
  },
  component: RouteComponent,
});

function RouteComponent() {
  return <ClientPage params={Route.useParams()} />;
}
