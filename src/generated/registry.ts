// Generated from the app definition; regenerate instead of editing.
import { lazy } from "react";
import type { NotificationKindExtension } from "../shell/api/extensions";
import { notificationKinds } from "../custom/notifications";
import type { IconId } from "@app/ds/icons";
import type {
  ActionEntry,
  DialogDef,
  FrameBarDef,
  NavSectionDef,
  OnboardingDef,
  PaletteSectionDef,
  SearchProviderDef,
  SettingDef,
  ShortcutEntry,
  WidgetDef,
} from "../shell/api/registry-types";

export const NAV: readonly NavSectionDef[] = [
  {
    id: "shell.home",
    items: [
      { id: "shell.dashboard", label: "shell.nav.dashboard", icon: "dashboard", to: "/dashboard" },
    ],
  },
  {
    id: "invoices.billing",
    label: "invoices.group.billing",
    entry: {
      label: "invoices.group.billing",
      icon: "file-text",
      to: "/invoices",
      paths: [
        "/invoices",
        "/invoices/$invoiceId",
        "/invoices/estimates",
        "/invoices/estimates/$estimateId",
        "/invoices/clients",
        "/invoices/clients/$clientId",
        "/invoices/payments",
        "/invoices/aging",
        "/invoices/journal",
        "/invoices/items",
        "/invoices/taxes",
      ],
    },
    items: [
      {
        id: "invoices.list",
        label: "invoices.nav.invoices",
        icon: "file-text",
        to: "/invoices",
        count: ["invoices", "sources", "invoices", "overdue"],
      },
      {
        id: "invoices.estimates",
        label: "invoices.nav.estimates",
        icon: "file",
        to: "/invoices/estimates",
        count: ["invoices", "sources", "estimates", "awaiting"],
      },
      {
        id: "invoices.clients",
        label: "invoices.nav.clients",
        icon: "users",
        to: "/invoices/clients",
      },
      {
        id: "invoices.payments",
        label: "invoices.nav.payments",
        icon: "wallet",
        to: "/invoices/payments",
      },
      {
        id: "invoices.aging",
        label: "invoices.nav.aging",
        icon: "chart-bar",
        to: "/invoices/aging",
        secondary: true,
      },
      {
        id: "invoices.journal",
        label: "invoices.nav.journal",
        icon: "book",
        to: "/invoices/journal",
        secondary: true,
      },
      {
        id: "invoices.items",
        label: "invoices.nav.items",
        icon: "tag",
        to: "/invoices/items",
        secondary: true,
      },
      {
        id: "invoices.taxes",
        label: "invoices.nav.taxes",
        icon: "percent",
        to: "/invoices/taxes",
        secondary: true,
      },
    ],
  },
  {
    id: "reports.insights",
    label: "reports.group",
    entry: {
      label: "reports.group",
      icon: "trending-up",
      to: "/reports",
      paths: [
        "/reports",
        "/reports/new",
        "/reports/$reportId",
        "/reports/$reportId/edit",
        "/reports/schedules",
      ],
    },
    items: [
      {
        id: "reports.reports",
        label: "reports.nav",
        icon: "trending-up",
        to: "/reports",
        permission: "reports.read",
      },
      {
        id: "reports.schedules",
        label: "reports.schedules.nav",
        icon: "calendar",
        to: "/reports/schedules",
        count: ["reports", "sources", "schedules", "active"],
        permission: "reports.read",
        secondary: true,
      },
    ],
  },
  {
    id: "shell.nav",
    items: [
      {
        id: "shell.inbox",
        label: "shell.nav.inbox",
        icon: "inbox",
        to: "/inbox",
        count: ["shell", "inbox", "unread"],
      },
      {
        id: "shell.settings",
        label: "shell.nav.settings",
        icon: "settings",
        to: "/settings",
        secondary: true,
      },
    ],
  },
];
/** The sidebar sections and the permissions of this app: the names src/custom/ code may use. */
export type NavSectionId = "shell.home" | "invoices.billing" | "reports.insights" | "shell.nav";
export type PermissionId =
  | "shell.settings.workspace"
  | "invoices.write"
  | "invoices.collect"
  | "invoices.manage"
  | "accounting.read"
  | "accounting.manage"
  | "reports.read"
  | "reports.write"
  | "reports.export"
  | "reports.schedule";
export type NotificationChannel = "inApp" | "email";
export const ACTIONS: Record<string, ActionEntry> = {
  "invoices.new": {
    id: "invoices.new",
    label: "invoices.new.label",
    icon: "plus",
    permission: "invoices.write",
    kind: "dialog",
    dialog: "invoices.newInvoice",
  },
  "invoices.newClient": {
    id: "invoices.newClient",
    label: "invoices.newClient.label",
    icon: "user-plus",
    permission: "accounting.manage",
    kind: "dialog",
    dialog: "invoices.newClientDialog",
  },
  "invoices.newEstimate": {
    id: "invoices.newEstimate",
    label: "invoices.newEstimate.label",
    icon: "file-text",
    permission: "invoices.write",
    kind: "dialog",
    dialog: "invoices.newEstimateDialog",
  },
  "invoices.newItem": {
    id: "invoices.newItem",
    label: "invoices.newItem.label",
    icon: "tag",
    permission: "invoices.write",
    kind: "dialog",
    dialog: "invoices.newItemDialog",
  },
  "invoices.newTaxRate": {
    id: "invoices.newTaxRate",
    label: "invoices.newTaxRate.label",
    icon: "percent",
    permission: "accounting.manage",
    kind: "dialog",
    dialog: "invoices.newTaxRateDialog",
  },
  "invoices.open": {
    id: "invoices.open",
    label: "invoices.open.label",
    icon: "file-text",
    kind: "navigate",
    to: "/invoices",
  },
  "invoices.openAging": {
    id: "invoices.openAging",
    label: "invoices.openAging.label",
    icon: "chart-bar",
    kind: "navigate",
    to: "/invoices/aging",
  },
  "invoices.openClients": {
    id: "invoices.openClients",
    label: "invoices.openClients.label",
    icon: "users",
    kind: "navigate",
    to: "/invoices/clients",
  },
  "invoices.openEstimates": {
    id: "invoices.openEstimates",
    label: "invoices.openEstimates.label",
    icon: "file",
    kind: "navigate",
    to: "/invoices/estimates",
  },
  "invoices.recordPayment": {
    id: "invoices.recordPayment",
    label: "invoices.recordPayment.label",
    icon: "wallet",
    permission: "accounting.manage",
    kind: "dialog",
    dialog: "invoices.recordPaymentDialog",
  },
  "reports.new": {
    id: "reports.new",
    label: "reports.new.label",
    icon: "plus",
    permission: "reports.write",
    kind: "navigate",
    to: "/reports/new",
  },
  "reports.open": {
    id: "reports.open",
    label: "reports.open.label",
    icon: "trending-up",
    permission: "reports.read",
    kind: "navigate",
    to: "/reports",
  },
  "reports.openSchedules": {
    id: "reports.openSchedules",
    label: "reports.openSchedules.label",
    icon: "calendar",
    permission: "reports.read",
    kind: "navigate",
    to: "/reports/schedules",
  },
};
/** The header's actions on each owner's page by its route path: the first the person may run is the primary, the next the one secondary. A page not listed offers none. */
export const HEADER_ACTIONS: Readonly<Record<string, readonly string[]>> = {
  "/invoices": [],
  "/invoices/$invoiceId": [],
  "/invoices/estimates": [],
  "/invoices/estimates/$estimateId": [],
  "/invoices/clients": [],
  "/invoices/clients/$clientId": [],
  "/invoices/payments": [],
  "/invoices/aging": [],
  "/invoices/journal": [],
  "/invoices/items": [],
  "/invoices/taxes": [],
  "/reports": [],
  "/reports/new": [],
  "/reports/$reportId": [],
  "/reports/$reportId/edit": [],
  "/reports/schedules": [],
};
/** Each owner's lead action: the dashboard's page header and quick actions draw them. */
export const TOP_BAR: readonly string[] = ["invoices.new"];
export const PALETTE: readonly PaletteSectionDef[] = [
  {
    section: "invoices.section",
    actions: [
      { id: "invoices.new", shortcut: "c" },
      { id: "invoices.newClient" },
      { id: "invoices.newEstimate" },
      { id: "invoices.open", shortcut: "g v" },
      { id: "invoices.openAging" },
      { id: "invoices.recordPayment" },
    ],
  },
  {
    section: "reports.section",
    actions: [{ id: "reports.new" }, { id: "reports.open" }, { id: "reports.openSchedules" }],
  },
];
export const SEARCH: readonly SearchProviderDef[] = [
  {
    id: "invoices.clients",
    label: "invoices.search.clients",
    list: ["accounting", "customers", "list"],
    title: "name",
    subtitle: "email",
    to: "/invoices/clients/$clientId",
  },
  {
    id: "invoices.estimates",
    label: "invoices.search.estimates",
    list: ["invoices", "estimates", "list"],
    title: "title",
    subtitle: "status",
    subtitleLabels: "invoices.estimate.status",
    to: "/invoices/estimates/$estimateId",
  },
  {
    id: "invoices.invoices",
    label: "invoices.search.invoices",
    list: ["invoices", "invoices", "list"],
    title: "title",
    subtitle: "status",
    subtitleLabels: "invoices.invoice.status",
    to: "/invoices/$invoiceId",
  },
  {
    id: "reports.reports",
    label: "reports.search.heading",
    list: ["reports", "reports", "list"],
    title: "name",
    subtitle: "chart",
    subtitleLabels: "reports.report.chart",
    to: "/reports/$reportId",
  },
];
export const DASHBOARD: readonly WidgetDef[] = [
  {
    id: "invoices.overdue",
    kind: "stat",
    label: "invoices.widget.overdue",
    size: "S",
    source: ["invoices", "sources", "invoices", "overdue"],
    period: "week",
    higherIsBetter: false,
    action: "invoices.open",
  },
  {
    id: "invoices.awaiting",
    kind: "stat",
    label: "invoices.widget.awaiting",
    size: "S",
    source: ["invoices", "sources", "invoices", "awaiting"],
    period: "week",
    action: "invoices.open",
  },
  {
    id: "invoices.issued",
    kind: "chart",
    label: "invoices.widget.issued",
    size: "L",
    source: ["invoices", "sources", "invoices", "count"],
    period: "week",
    action: "invoices.open",
  },
  {
    id: "invoices.recent",
    kind: "list",
    label: "invoices.widget.recent",
    size: "M",
    source: ["invoices", "invoices", "list"],
    action: "invoices.open",
  },
];
export const SETTINGS: Record<"user" | "workspace" | "admin", readonly SettingDef[]> = {
  user: [
    {
      id: "shell.inbox.digest",
      scope: "user",
      kind: "toggle",
      label: "shell.inbox.digest",
      preference: { key: "notify.digest.email", default: false },
      priority: 40,
    },
  ],
  workspace: [
    {
      id: "invoices.currencySetting",
      scope: "workspace",
      kind: "select",
      label: "invoices.settings.currency",
      preference: {
        key: "invoices.currency",
        options: [
          "USD",
          "EUR",
          "GBP",
          "CAD",
          "AUD",
          "NZD",
          "CHF",
          "SEK",
          "NOK",
          "DKK",
          "SGD",
          "INR",
          "ZAR",
          "BRL",
          "MXN",
          "JPY",
        ],
        default: "USD",
      },
      permission: "invoices.manage",
      priority: 10,
    },
    {
      id: "invoices.termsSetting",
      scope: "workspace",
      kind: "select",
      label: "invoices.settings.terms",
      preference: {
        key: "invoices.terms",
        options: ["0", "7", "14", "30", "45", "60"],
        default: "30",
      },
      permission: "invoices.manage",
      priority: 20,
    },
  ],
  admin: [],
};
export const SHORTCUTS: readonly ShortcutEntry[] = [
  { id: "invoices.new", keys: "c", action: "invoices.new", scope: "/invoices" },
  { id: "invoices.open", keys: "g v", action: "invoices.open", scope: "global" },
];
export const ONBOARDING: readonly OnboardingDef[] = [];
export const EMPTY_STATES: Record<string, { label: string; action: string }> = {
  "/invoices": { label: "invoices.empty.invoicesAction", action: "invoices.new" },
  "/invoices/estimates": {
    label: "invoices.empty.estimatesAction",
    action: "invoices.newEstimate",
  },
  "/invoices/clients": { label: "invoices.empty.clientsAction", action: "invoices.newClient" },
  "/reports": { label: "reports.new.label", action: "reports.new" },
  "/reports/schedules": { label: "reports.open.label", action: "reports.open" },
};
export const NOTIFICATION_KINDS: readonly {
  id: string;
  label: string;
  message: string;
  channels: readonly string[];
  detail?: string;
}[] = [
  ...[
    {
      id: "invoices.drafted",
      label: "invoices.notify.draftedSetting",
      message: "invoices.notify.drafted",
      channels: ["inApp", "email"],
      detail: "/invoices/$invoiceId",
    },
    {
      id: "invoices.estimateAccepted",
      label: "invoices.notify.acceptedSetting",
      message: "invoices.notify.accepted",
      channels: ["inApp"],
      detail: "/invoices/estimates/$estimateId",
    },
    {
      id: "invoices.paid",
      label: "invoices.notify.paidSetting",
      message: "invoices.notify.paid",
      channels: ["inApp", "email"],
      detail: "/invoices/$invoiceId",
    },
  ],
  ...(notificationKinds as readonly NotificationKindExtension[]).map((k) => ({
    id: k.id,
    label: k.label,
    message: k.message,
    channels: k.channels,
    ...(k.detail ? { detail: k.detail } : {}),
  })),
];
export const API_ACCESS: Record<
  string,
  { permission?: string; entitlement?: string; meter?: string }
> = {
  "invoices.invoices.list": { permission: "accounting.read" },
  "invoices.invoices.get": { permission: "accounting.read" },
  "invoices.invoices.create": { permission: "invoices.write" },
  "invoices.invoices.save": { permission: "invoices.write" },
  "invoices.invoices.addLine": { permission: "invoices.write" },
  "invoices.invoices.send": { permission: "invoices.write" },
  "invoices.invoices.applyPayments": { permission: "invoices.collect" },
  "invoices.invoices.requestPayment": { permission: "invoices.collect" },
  "invoices.invoices.duplicate": { permission: "invoices.write" },
  "invoices.invoices.discard": { permission: "invoices.manage" },
  "invoices.invoices.pdf": { permission: "accounting.read" },
  "invoices.lines.list": { permission: "accounting.read" },
  "invoices.lines.save": { permission: "invoices.write" },
  "invoices.lines.drop": { permission: "invoices.write" },
  "invoices.estimates.list": { permission: "accounting.read" },
  "invoices.estimates.get": { permission: "accounting.read" },
  "invoices.estimates.create": { permission: "invoices.write" },
  "invoices.estimates.save": { permission: "invoices.write" },
  "invoices.estimates.addLine": { permission: "invoices.write" },
  "invoices.estimates.send": { permission: "invoices.write" },
  "invoices.estimates.accept": { permission: "invoices.write" },
  "invoices.estimates.decline": { permission: "invoices.write" },
  "invoices.estimates.convert": { permission: "invoices.write" },
  "invoices.estimates.discard": { permission: "invoices.manage" },
  "invoices.estimates.pdf": { permission: "accounting.read" },
  "invoices.items.list": { permission: "accounting.read" },
  "invoices.items.get": { permission: "accounting.read" },
  "invoices.items.create": { permission: "invoices.write" },
  "invoices.items.update": { permission: "invoices.write" },
  "invoices.items.remove": { permission: "invoices.manage" },
  "invoices.allocations.list": { permission: "accounting.read" },
  "accounting.customers.list": { permission: "accounting.read" },
  "accounting.customers.get": { permission: "accounting.read" },
  "accounting.customers.create": { permission: "accounting.manage" },
  "accounting.customers.update": { permission: "accounting.manage" },
  "accounting.taxRates.list": { permission: "accounting.read" },
  "accounting.taxRates.get": { permission: "accounting.read" },
  "accounting.taxRates.create": { permission: "accounting.manage" },
  "accounting.taxRates.update": { permission: "accounting.manage" },
  "accounting.payments.list": { permission: "accounting.read" },
  "accounting.payments.get": { permission: "accounting.read" },
  "accounting.payments.create": { permission: "accounting.manage" },
  "accounting.postings.list": { permission: "accounting.read" },
  "reports.reports.list": { permission: "reports.read" },
  "reports.reports.get": { permission: "reports.read" },
  "reports.reports.create": { permission: "reports.write" },
  "reports.reports.update": { permission: "reports.write" },
  "reports.reports.run": { permission: "reports.read" },
  "reports.reports.export": { permission: "reports.export" },
  "reports.reports.duplicate": { permission: "reports.write" },
  "reports.reports.discard": { permission: "reports.write" },
  "reports.schedules.list": { permission: "reports.read" },
  "reports.schedules.create": { permission: "reports.schedule" },
  "reports.schedules.update": { permission: "reports.schedule" },
  "reports.schedules.remove": { permission: "reports.schedule" },
  "reports.schedules.pause": { permission: "reports.schedule" },
  "reports.schedules.resume": { permission: "reports.schedule" },
  "reports.schedules.send": { permission: "reports.schedule" },
};
export const DEMO_ONLY_PATHS: readonly string[] = [];
export const PERMISSION_LABELS: Record<string, string> = {
  "shell.settings.workspace": "shell.perm.settingsWorkspace",
  "invoices.write": "invoices.perm.write",
  "invoices.collect": "invoices.perm.collect",
  "invoices.manage": "invoices.perm.manage",
  "accounting.read": "accounting.perm.read",
  "accounting.manage": "accounting.perm.manage",
  "reports.read": "reports.perm.read",
  "reports.write": "reports.perm.write",
  "reports.export": "reports.perm.export",
  "reports.schedule": "reports.perm.schedule",
};
export const PERMISSION_GROUPS: Record<string, string> = {
  "shell.settings.workspace": "shell.roles.groupWorkspace",
  "invoices.write": "invoices.nav.invoices",
  "invoices.collect": "invoices.nav.invoices",
  "invoices.manage": "invoices.nav.invoices",
};
export const METERS: readonly {
  id: string;
  label: string;
  unit: string;
  source: readonly string[];
}[] = [];
export const ENTITLEMENT_LABELS: Record<string, string> = {};
export const AUDIT_KINDS: Record<string, string> = {};
export const AUDIT_ACTIVITY: Record<string, string> = {};
export const AUDIT_BADGES: Record<
  string,
  { icon: IconId; tone: "primary" | "neutral" | "danger" | "success" }
> = {};
export const PUSH_REFRESHES: Record<string, readonly string[]> = {
  "invoices.invoices": ["invoices"],
  "invoices.estimates": ["invoices"],
  "reports.schedules": ["reports"],
};

export const DIALOGS: Record<string, DialogDef> = {
  "invoices.newInvoice": {
    title: "invoices.new.label",
    component: lazy(() =>
      import("../features/invoices/client/NewInvoiceDialog").then((m) => ({
        default: m.NewInvoiceDialog,
      })),
    ),
  },
  "invoices.newEstimateDialog": {
    title: "invoices.newEstimate.label",
    component: lazy(() =>
      import("../features/invoices/client/NewEstimateDialog").then((m) => ({
        default: m.NewEstimateDialog,
      })),
    ),
  },
  "invoices.newClientDialog": {
    title: "invoices.newClient.label",
    component: lazy(() =>
      import("../features/invoices/client/NewClientDialog").then((m) => ({
        default: m.NewClientDialog,
      })),
    ),
  },
  "invoices.newItemDialog": {
    title: "invoices.newItem.label",
    component: lazy(() =>
      import("../features/invoices/client/ItemDialog").then((m) => ({ default: m.NewItemDialog })),
    ),
  },
  "invoices.newTaxRateDialog": {
    title: "invoices.newTaxRate.label",
    component: lazy(() =>
      import("../features/invoices/client/TaxRatesPage").then((m) => ({
        default: m.NewTaxRateDialog,
      })),
    ),
  },
  "invoices.recordPaymentDialog": {
    title: "invoices.recordPayment.label",
    component: lazy(() =>
      import("../features/invoices/client/RecordPaymentDialog").then((m) => ({
        default: m.RecordPaymentDialog,
      })),
    ),
  },
};

export const FRAME_BARS: readonly FrameBarDef[] = [];
