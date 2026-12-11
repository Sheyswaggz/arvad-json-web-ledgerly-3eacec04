// The shell's API for module, domain, integration and src/custom/ client code: the only shell path they import.
export { t, type MessageKey } from "../client/i18n";
export { orpc } from "../client/rpc";
export { MODULE_CONFIG, type ModuleConfig } from "../../generated/module-config";
export { EXTENSIONS, type ExtensionRegistry } from "../../generated/extensions";
export { appNow, appToday } from "../client/clock";
export { useActions } from "../client/actions";
export { useApiAccess, useApisAllowed, type Access } from "../client/access";
export { shownForRead, useSectionsShown, type SectionRead } from "../client/extension-sections";
export { usePeople } from "../client/people";
export { EmptyAction } from "../client/EmptyAction";
export {
  RecordActivity,
  recordActivity,
  type ActivityField,
  type ActivityFieldKind,
  type RecordActivityProps,
} from "../facets/audit/client/RecordActivity";
export * from "../kit";
export * from "../client/screens";
export {
  defineExtensions,
  type AppPath,
  type PagePath,
  type CustomCopy,
  type CustomCopyEntry,
  type CustomCopyKey,
  type ShellExtensions,
  type NotificationKindExtension,
  type TargetPath,
  type DashboardExtension,
  type Extensions,
  type PaletteExtension,
  type SettingsExtension,
  type SidebarExtension,
} from "./extensions";
export {
  downloadFile,
  fileHref,
  uploadFile,
  UploadRefused,
  type ServerFile,
  type StoredFile,
} from "../client/files";
