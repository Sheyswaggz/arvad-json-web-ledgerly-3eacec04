import type { ReactNode } from "react";
import { config } from "../../../src/compositions/config.js";
import { AppShell } from "../../../src/compositions/app-shell/AppShell.js";
import { SettingsTemplate, type SettingsTemplateSection } from "../../../src/index.js";
import type { Example } from "../../types.js";

const shellPath = (() => {
  const d = (config.navigation.destinations as readonly { id: string; template: string }[]).find((x) => x.template === "settings");
  return `/${(d ?? config.navigation.destinations[0]).id}`;
})();
const page = (body: ReactNode, actionBar?: ReactNode) => (
  <AppShell template="settings" currentPath={shellPath} user={{ name: "Amara Okafor" }} counts={{ notifications: 3, cart: 1 }} actionBar={actionBar}>
    {body}
  </AppShell>
);

const SECTIONS: SettingsTemplateSection[] = [
          {
            id: "profile",
            title: "Profile",
            rows: [
              {
                kind: "text",
                id: "name",
                label: "Name",
                value: "Amara Okafor",
                actionLabel: "Edit name",
              },
              {
                kind: "text",
                id: "email",
                label: "Email",
                value: "amara.okafor@example.com",
                actionLabel: "Change email",
              },
            ],
          },
          {
            id: "notifications",
            title: "Notifications",
            description: "Choose what we email you about.",
            rows: [
              {
                kind: "switch",
                id: "reminders",
                label: "Learning reminders",
                description: "A nudge on the days you planned to learn",
                defaultSelected: true,
              },
              {
                kind: "switch",
                id: "deadlines",
                label: "Assignment deadlines",
                description: "48 hours before a graded item is due",
                defaultSelected: true,
              },
              {
                kind: "switch",
                id: "offers",
                label: "Offers and recommendations",
                defaultSelected: false,
              },
              {
                kind: "select",
                id: "digest",
                label: "Weekly summary",
                defaultValue: "monday",
                options: [
                  { value: "monday", label: "Every Monday" },
                  { value: "friday", label: "Every Friday" },
                  { value: "never", label: "Never" },
                ],
              },
            ],
          },
          {
            id: "privacy",
            title: "Privacy",
            rows: [
              {
                kind: "radio",
                id: "profile-visibility",
                label: "Who can see your profile",
                defaultValue: "learners",
                options: [
                  {
                    value: "public",
                    label: "Everyone",
                    detail: "Your profile appears in search engines",
                  },
                  { value: "learners", label: "Learners in your courses" },
                  { value: "private", label: "Only you" },
                ],
              },
            ],
          },
        ];

export default [
  {
    name: "Account settings",
    pageLevel: true,
    render: () => page(
      <SettingsTemplate
        title="Settings"
        description="Changes save as soon as you make them."
        locales={[
          { code: "en", label: "English" },
          { code: "es", label: "Español" },
          { code: "fr", label: "Français" },
          { code: "pt-BR", label: "Português (Brasil)" },
        ]}
        locale="en"
        onDeleteAccount={() => {}}
        sections={SECTIONS}
      />
    ),
  },
  {
    name: "Loading",
    pageLevel: true,
    render: () => page(
      <SettingsTemplate
        title="Settings"
        description="Changes save as soon as you make them."
        onDeleteAccount={() => {}}
        sections={SECTIONS}
        state="loading"
      />
    ),
  },
  {
    // The profile comes with the session, so it shows while the saved notification choices load.
    name: "Loading the saved sections only",
    pageLevel: true,
    render: () => page(
      <SettingsTemplate
        title="Settings"
        description="Changes save as soon as you make them."
        sections={SECTIONS.map((s) => (s.id === "profile" ? { ...s, state: "ready" as const } : s))}
        state="loading"
      />
    ),
  },
] satisfies Example[];
