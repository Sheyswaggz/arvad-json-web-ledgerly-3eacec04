import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "../../shell/client/SettingsPage";

export const Route = createFileRoute("/_app/settings")({ component: SettingsPage });
