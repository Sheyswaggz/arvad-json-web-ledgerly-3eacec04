import type { ReactNode } from "react";
import { config } from "../../../src/compositions/config.js";
import { AppShell } from "../../../src/compositions/app-shell/AppShell.js";
import { FormActionBar, FormTemplate, type FormTemplateGroup } from "../../../src/index.js";
import type { Example } from "../../types.js";

const GROUPS: FormTemplateGroup[] = [
  {
    id: "about",
    title: "About you",
    description: "We use this on your certificate.",
    fields: [
      {
        name: "name",
        label: "Full name",
        kind: "text",
        autoComplete: "name",
        required: true,
      },
      {
        name: "email",
        label: "Email",
        kind: "email",
        autoComplete: "email",
        required: true,
        description: "We'll send the decision here",
      },
      {
        name: "country",
        label: "Country",
        kind: "select",
        required: true,
        options: [
          { value: "br", label: "Brazil" },
          { value: "in", label: "India" },
          { value: "ng", label: "Nigeria" },
          { value: "us", label: "United States" },
        ],
      },
    ],
  },
  {
    id: "need",
    title: "Your application",
    fields: [
      {
        name: "income",
        label: "Annual household income",
        kind: "radio",
        required: true,
        options: [
          { value: "low", label: "Under $20,000" },
          { value: "mid", label: "$20,000 to $50,000" },
          { value: "high", label: "Over $50,000" },
        ],
      },
      {
        name: "reason",
        label: "Why are you applying?",
        kind: "textarea",
        required: true,
        minLength: 50,
        maxLength: 500,
        description:
          "Tell us how this course helps your goals. At least 50 characters.",
      },
      {
        name: "updates",
        label: "Email me about new scholarships",
        kind: "switch",
      },
      {
        name: "honest",
        label: "The information I've given is accurate",
        kind: "checkbox",
        required: true,
      },
    ],
  },
];

const shellPath = (() => {
  const d = (config.navigation.destinations as readonly { id: string; template: string }[]).find((x) => x.template === "form");
  return `/${(d ?? config.navigation.destinations[0]).id}`;
})();
const page = (body: ReactNode, actionBar?: ReactNode) => (
  <AppShell template="form" currentPath={shellPath} user={{ name: "Amara Okafor" }} counts={{ notifications: 3, cart: 1 }} actionBar={actionBar}>
    {body}
  </AppShell>
);

export default [
  {
    name: "Grouped fields",
    pageLevel: true,
    render: () => page(
      <FormTemplate
        title="Apply for financial aid"
        description="Applications take about 15 minutes. We reply within 15 days."
        groups={GROUPS}
        submitLabel="Submit application"
        onCancel={() => {}}
        formId="financial-aid"
        actionBar="external"
      />,
      <FormActionBar formId="financial-aid" submitLabel="Submit application" onCancel={() => {}} />,
    ),
  },
  {
    name: "Server errors in the summary",
    pageLevel: true,
    render: () => page(
      <FormTemplate
        title="Update your details"
        groups={[GROUPS[0]]}
        submitLabel="Save"
        serverErrors={{
          email:
            "That email is already used by another account. Sign in or use a different email.",
        }}
      />
    ),
  },
  {
    name: "Loading",
    pageLevel: true,
    render: () => page(
      <FormTemplate
        title="Update your details"
        groups={GROUPS}
        submitLabel="Save"
        onCancel={() => {}}
        state="loading"
      />
    ),
  },
] satisfies Example[];
