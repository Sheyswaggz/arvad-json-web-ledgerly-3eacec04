import { createFileRoute } from "@tanstack/react-router";
import { DemoMailPage } from "../../shell/client/DemoMail";
import { requireDemo } from "../../shell/client/guards";

/** The demo mail: what the visitor's demo session would have sent. In production the page does not exist. */
export const Route = createFileRoute("/_app/demo-mail")({
  validateSearch: (search: Record<string, unknown>): { message?: string } =>
    typeof search.message === "string" && search.message.length <= 64
      ? { message: search.message }
      : {},
  beforeLoad: ({ context }) => {
    requireDemo(context);
  },
  component: DemoMailRoute,
});

function DemoMailRoute() {
  const { message } = Route.useSearch();
  return <DemoMailPage messageId={message ?? null} />;
}
