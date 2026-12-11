import { createFileRoute } from "@tanstack/react-router";
import { InboxPage } from "../../shell/facets/inbox/client/InboxPage";

export const Route = createFileRoute("/_app/inbox")({ component: InboxPage });
