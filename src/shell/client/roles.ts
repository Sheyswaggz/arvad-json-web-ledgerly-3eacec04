import { ROLE_LABELS } from "../../generated/config";
import { has, t, type MessageKey } from "./i18n";

/** The current workspace's own roles by id, set when the signed-in person loads. */
const custom = new Map<string, string>();
export function setCustomRoles(roles: readonly { id: string; name: string }[]) {
  custom.clear();
  for (const r of roles) custom.set(r.id, r.name);
}
/** The workspace's own role ids, for the places that offer a role to choose. */
export const customRoleIds = () => [...custom.keys()];

/** A role's name in this app: the definition's label for a fixed role, the workspace's for its own, else the shell's. */
export const roleLabel = (role: string) =>
  ROLE_LABELS[role] ??
  custom.get(role) ??
  (has(`shell.role.${role}`) ? t(`shell.role.${role}` as MessageKey) : role);
