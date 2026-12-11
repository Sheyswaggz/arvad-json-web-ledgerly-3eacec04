// The shell's API for module, domain, integration and src/custom/ server code: the only shell path they import.
export type { RuntimeContext, SignedInUser, Tx } from "../server/runtime";
export * as tables from "../../server/db/schema";
export { ORPCError } from "@orpc/server";
export { authed } from "../server/orpc";
export { MODULE_CONFIG, type ModuleConfig } from "../../generated/module-config";
export type { PermissionId } from "../../generated/registry";
export { requirePermission } from "../server/permissions";
export { resolveAccess } from "../server/access";
export { notify, type CustomKindId, type NotifyOptions } from "../server/custom-notify";
export { raise, type RaisedKindId, type RaiseOptions } from "../server/raise-notify";
export {
  defineWebhook,
  HOOK_MAX_BYTES,
  type Webhook,
  type WebhookDefinition,
  type WebhookSignature,
} from "../server/hooks";
export { t, CopyMissing, type CopyKey, type CopyParams } from "../server/copy";
export {
  storeFile,
  SERVER_FILE_MAX_BYTES,
  type ServerFile,
  type ServerFileInput,
} from "../server/files";
export { sanitizeStoredRichText } from "../../generated/rich-text";
