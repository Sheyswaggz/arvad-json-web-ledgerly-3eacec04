// Generated from the app definition; regenerate instead of editing.
import type { PlanDef, PreferenceDef } from "../shell/api/registry-types";
import type { NotificationKindExtension } from "../shell/api/extensions";
import { notificationKinds } from "../custom/notifications";
export const APP = {
  name: "Ledgerly",
  slug: "ledgerly",
  audience: "business",
  tagline: null,
} as const;
export const SHELL_FACETS = {
  workspaces: false,
  customRoles: false,
  invites: false,
  billing: false,
  inbox: true,
  audit: false,
  onboarding: false,
  developer: false,
  admin: false,
  marketing: false,
} as const;
export const AUTH: {
  methods: readonly ("email-password" | "magic-link")[];
  oauth: readonly string[];
  signUp: "off" | "invite" | "public";
} = { methods: ["email-password"], oauth: [], signUp: "off" };
export const ROLES = ["owner"] as const;
export const ROLE_LABELS: Record<string, string> = {};
export const HOME = "/dashboard";
export const HOME_SEARCH = {} as const;
export const NAV_LAYOUT = { compact: "bottom-nav", medium: "drawer", expanded: "rail" } as const;
export const GUEST_HOME: { path: string; search: Record<string, unknown> } | null = null;
export const BILLING: { currency: string; defaultPlan: string | null; plans: readonly PlanDef[] } =
  { currency: "USD", defaultPlan: null, plans: [] };
export const PREFERENCES: { permissions: readonly string[]; settings: readonly PreferenceDef[] } = {
  permissions: [
    "shell.settings.workspace",
    "invoices.write",
    "invoices.collect",
    "invoices.manage",
    "accounting.read",
    "accounting.manage",
    "reports.read",
    "reports.write",
    "reports.export",
    "reports.schedule",
  ],
  settings: [
    ...([
      { key: "notify.digest.email", scope: "user", default: false },
      {
        key: "invoices.currency",
        scope: "workspace",
        default: "USD",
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
        permission: "invoices.manage",
      },
      {
        key: "invoices.terms",
        scope: "workspace",
        default: "30",
        options: ["0", "7", "14", "30", "45", "60"],
        permission: "invoices.manage",
      },
      { key: "notify.invoices.drafted.inApp", scope: "user", default: true },
      { key: "notify.invoices.drafted.email", scope: "user", default: true },
      { key: "notify.invoices.estimateAccepted.inApp", scope: "user", default: true },
      { key: "notify.invoices.paid.inApp", scope: "user", default: true },
      { key: "notify.invoices.paid.email", scope: "user", default: true },
    ] satisfies readonly PreferenceDef[]),
    ...(notificationKinds as readonly NotificationKindExtension[]).flatMap((k) =>
      k.channels.map((channel) => ({
        key: `notify.${k.id}.${channel}`,
        scope: "user" as const,
        default: k.defaultOn,
      })),
    ),
  ],
};
export const DEMO_NOW = "2026-10-15T09:00:00.000Z";
