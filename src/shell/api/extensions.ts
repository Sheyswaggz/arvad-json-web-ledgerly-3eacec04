// The contract src/custom/ code implements: what operator code adds to the shell, typed from the generated
// registries, so a regeneration that removes a permission, a sidebar section, a route or the inbox an extension
// names fails the app's tsc instead of failing at run time.
import type { SettingsTemplateSection } from "@app/ds";
import type { IconId } from "@app/ds/icons";
import type { ComponentType } from "react";
import type { copy } from "../../custom/copy";
import type { notificationKinds } from "../../custom/notifications";
import type { NavSectionId, NotificationChannel, PermissionId } from "../../generated/registry";
import type { FileRouteTypes } from "../../routeTree.gen";
import { t, type MessageKey } from "../client/i18n";

/** A path the router knows, in route syntax (`/probe/$itemId`). */
export type AppPath = FileRouteTypes["to"];
/** A page with no params: what a sidebar item or a palette action can open directly. */
export type PagePath = Exclude<AppPath, `${string}$${string}`>;
/** A page with at most one param, which a notification fills with its target's id. */
export type TargetPath = Exclude<AppPath, `${string}$${string}$${string}`>;

/** One entry of src/custom/copy.ts: the same fields and checks as a module's copy. */
export interface CustomCopyEntry {
  /** The English text, with `{{param}}` placeholders. */
  text: string;
  /** Where the text shows, for the writer. */
  context: string;
  /** The longest the text may be where it shows. */
  maxLen: number;
  /** Exactly the params the text uses. */
  params: readonly string[];
}

/** src/custom/copy.ts: operator copy keys, each under `custom.` so none can meet a shell or module key. */
export type CustomCopy = Readonly<Record<`custom.${string}`, CustomCopyEntry>>;
/** A key src/custom/copy.ts declares. */
export type CustomCopyKey = keyof typeof copy;

type Meets<T extends U, U> = T;
/** src/custom/copy.ts against its contract, wherever the file declares its own type. */
export type CheckedCopy = Meets<typeof copy, CustomCopy>;

/** One notification kind src/custom/notifications.ts declares; it joins the module kinds in every place they show. */
export interface NotificationKindExtension {
  /** Stored with each notification and in the settings keys (`notify.<id>.<channel>`). */
  id: `custom.${string}`;
  /** What the settings switch says. */
  label: CustomCopyKey;
  /** What the inbox, the email and the digest say; `notify` fills its params. */
  message: CustomCopyKey;
  /** At least one; without the inbox the app has no channel, so no kind can be declared. */
  channels: readonly [NotificationChannel, ...NotificationChannel[]];
  /** Whether a person who has not chosen receives it. */
  defaultOn: boolean;
  /** The page a notification opens; its one param, if any, takes the notification's target. */
  detail?: TargetPath;
}

/** src/custom/notifications.ts against its contract, wherever the file declares its own type. */
export type CheckedKinds = Meets<typeof notificationKinds, readonly NotificationKindExtension[]>;

export interface SidebarExtension {
  id: string;
  /** The sidebar section the item joins, after the section's own items. */
  section: NavSectionId;
  label: MessageKey;
  icon: IconId;
  to: PagePath;
  permission?: PermissionId;
}

export interface PaletteExtension {
  id: string;
  label: MessageKey;
  permission?: PermissionId;
  /** Runs when chosen; `navigate` opens a page of the app. */
  run: (tools: { navigate: (to: PagePath) => void }) => void;
}

export interface DashboardExtension {
  id: string;
  /** The card's heading. */
  title: MessageKey;
  permission?: PermissionId;
  /** The card's body; it fetches its own data through the shell's API. */
  component: ComponentType;
}

export interface SettingsExtension {
  id: string;
  /** Personal settings sit with the preferences; workspace settings with the workspace's. */
  scope: "user" | "workspace";
  permission?: PermissionId;
  /** Called while the settings page renders, so it may use hooks; the same hooks on every render. */
  useSection: () => Omit<SettingsTemplateSection, "id">;
}

/** Everything src/custom/index.ts may add; each list is optional and keeps its order. */
export interface Extensions {
  sidebar?: readonly SidebarExtension[];
  palette?: readonly PaletteExtension[];
  dashboard?: readonly DashboardExtension[];
  settings?: readonly SettingsExtension[];
}

type Worded<T, K extends keyof T> = Omit<T, K> & Record<K, string>;

/** What the shell reads: the extensions with their copy keys turned into text. */
export interface ShellExtensions {
  sidebar?: readonly Worded<SidebarExtension, "label">[];
  palette?: readonly Worded<PaletteExtension, "label">[];
  dashboard?: readonly Worded<DashboardExtension, "title">[];
  settings?: readonly SettingsExtension[];
}

/** Checks an extensions object against the contract where it is written, and words its copy keys for the shell. */
export const defineExtensions = (extensions: Extensions): ShellExtensions => ({
  ...(extensions.sidebar
    ? { sidebar: extensions.sidebar.map((e) => ({ ...e, label: t(e.label) })) }
    : {}),
  ...(extensions.palette
    ? { palette: extensions.palette.map((e) => ({ ...e, label: t(e.label) })) }
    : {}),
  ...(extensions.dashboard
    ? {
        dashboard: extensions.dashboard.map((e) => ({
          ...e,
          title: t(e.title),
        })),
      }
    : {}),
  ...(extensions.settings ? { settings: extensions.settings } : {}),
});
