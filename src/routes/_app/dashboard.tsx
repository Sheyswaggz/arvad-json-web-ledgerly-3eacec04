import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "../../shell/client/DashboardPage";

export const Route = createFileRoute("/_app/dashboard")({ component: DashboardPage });
