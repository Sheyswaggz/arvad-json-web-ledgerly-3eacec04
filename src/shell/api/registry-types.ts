// The shapes of the registries the compiler writes into src/generated/, so shell code reads them
// through these types rather than through each app's literal values.
import type { ComponentType } from "react";

export type Path = readonly string[];

export interface NavItemDef {
  id: string;
  label: string;
  icon: string;
  to: string;
  count?: Path;
  permission?: string;
  /** Shown only to a person holding at least one of these (a custom screen over sources of several owners). */
  anyOf?: readonly string[];
  /** In an app of several owners: drawn only on its own page, else behind its section's More entry. */
  secondary?: true;
}
export interface NavSectionDef {
  id: string;
  label?: string;
  items: readonly NavItemDef[];
  /** In an app of several owners: the one entry drawn while none of the owner's pages (`paths`) is in view. */
  entry?: { label: string; icon: string; to: string; paths: readonly string[] };
}
export type ActionEntry = {
  id: string;
  label: string;
  icon: string;
  permission?: string;
} & (
  { kind: "navigate"; to: string } | { kind: "api"; api: Path } | { kind: "dialog"; dialog: string }
);

export interface PaletteSectionDef {
  section: string;
  actions: readonly { id: string; shortcut?: string }[];
}
export interface SearchProviderDef {
  id: string;
  /** The copy key of the heading its records are listed under. */
  label: string;
  list: Path;
  title: string;
  subtitle?: string;
  /** The subtitle field's enum label keys, `<prefix>.<value>`, when that field is an enum. */
  subtitleLabels?: string;
  to: string;
}
export interface WidgetDef {
  id: string;
  kind: "stat" | "list" | "chart";
  label: string;
  size: "S" | "M" | "L";
  source: Path;
  period?: "day" | "week" | "month";
  /** A stat or chart over a sum of money: its currency, and the decimal places the summed field keeps below a whole unit. */
  money?: MoneyFormat;
  /** A stat that is no money and no plain number: a length of time (in `unit`) or a percentage. */
  show?: "duration" | "percent";
  /** A duration stat's stored unit. */
  unit?: DurationUnit;
  /** A stat whose rise is bad news (an overdue count): its change draws a rise as negative. */
  higherIsBetter?: false;
  action: string;
  permission?: string;
}
/** The unit a duration field stores. */
export type DurationUnit = "seconds" | "minutes" | "hours" | "days";
export interface MoneyFormat {
  /** ISO 4217 code. */
  currency: string;
  /** 2 for an amount kept in cents, 0 for whole units. */
  minorDigits: number;
}
export interface SettingDef {
  id: string;
  scope: "user" | "workspace" | "admin";
  kind: "toggle" | "select" | "link" | "component";
  label: string;
  preference?: {
    key: string;
    options?: readonly string[];
    default: string | boolean;
  };
  route?: string;
  permission?: string;
  priority: number;
}
export interface ShortcutEntry {
  id: string;
  keys: string;
  action: string;
  scope: string;
}
export interface OnboardingDef {
  id: string;
  label: string;
  to: string;
  done: { source: Path } | { action: string };
}
export interface PreferenceDef {
  key: string;
  scope: "user" | "workspace" | "admin";
  default: string | boolean;
  options?: readonly string[];
  permission?: string;
}
export interface DialogDef {
  title: string;
  component: ComponentType<{ onClose(): void }>;
}
/** A bar the frame draws under every signed-in page (manifest `contributes.frameBars`). */
export interface FrameBarDef {
  id: string;
  component: ComponentType;
  permission?: string;
}
export interface PlanDef {
  id: string;
  name: string;
  price: number;
  interval: "month" | "year";
  featured: boolean;
  limits: readonly { meter: string; max: number }[];
  entitlements: readonly string[];
}
