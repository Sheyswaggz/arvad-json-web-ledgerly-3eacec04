import { showToast } from "@app/ds";
import { ENTITLEMENT_LABELS } from "../../generated/registry";
import { upgradeNeedOf, type UpgradeNeed } from "../kit/upgrade";
import { t, type MessageKey } from "./i18n";

/** A failed call's message for people: the server's typed reason, else a generic retry line. */
export function errorMessage(error: unknown): string {
  const e = error as { code?: string; message?: string; status?: number };
  if (e.message === "limit") return t("shell.error.limit");
  if (e.message === "demo-row-cap") return t("shell.demo.rowCap");
  if (e.message === "store-full") return t("shell.demo.uploadCap");
  if (e.message === "upgrade" || e.status === 402) return t("shell.error.upgrade");
  if (e.message === "no-access" || e.status === 403) return t("shell.error.noAccess");
  if (e.status === 429) return t("shell.error.rateLimited");
  if (e.message === "payments-unavailable") return t("shell.billing.paymentsUnavailable");
  if (e.message === "foreign-key" || e.message === "duplicate") return t("shell.error.conflict");
  if (e.status === 404) return t("shell.error.gone");
  return t("shell.error.retry");
}

/** An oRPC mutation's API path from its mutation key (`[["probe", "items", "complete"], { type }]`). */
function apiOfKey(key: readonly unknown[] | undefined): string | undefined {
  const path = key?.[0];
  return Array.isArray(path) && path.every((p) => typeof p === "string")
    ? path.join(".")
    : undefined;
}

/** Where a refusal for want of a plan leads; set by the frame for people who may change the plan. */
let upgrade: (() => void) | null = null;
export function setUpgradeAction(action: (() => void) | null) {
  upgrade = action;
}

/** The upgrade prompt's opener; set while the frame shows the prompt. */
let prompt: ((need: UpgradeNeed) => void) | null = null;
export function setUpgradePrompt(open: ((need: UpgradeNeed) => void) | null) {
  prompt = open;
}

const featureOf = (id: string) => t((ENTITLEMENT_LABELS[id] ?? id) as MessageKey);

/**
 * Offers a plan that has what is missing: the upgrade prompt for people who may change the plan, else a toast
 * that names what the plan lacks (and, for people who may, the way to the plans).
 */
export function requestUpgrade(need: UpgradeNeed, error?: unknown) {
  if (upgrade && prompt) return prompt(need);
  const feature = need.kind === "entitlement" ? featureOf(need.id) : null;
  showToast({
    tone: "danger",
    title: feature
      ? t(upgrade ? "shell.upgrade.lacks" : "shell.upgrade.askManager", {
          feature,
        })
      : errorMessage(error ?? { message: "limit" }),
    ...(upgrade ? { action: { label: t("shell.billing.seePlans"), onAction: upgrade } } : {}),
  });
}

/**
 * A failed action's toast, or the upgrade prompt for a refusal for want of a plan. As the query client's mutation
 * `onError` it also receives the mutation's context, whose key names the refused API.
 */
export function toastError(
  error: unknown,
  _variables?: unknown,
  _result?: unknown,
  context?: { mutationKey?: readonly unknown[] },
) {
  const e = error as { status?: number; message?: string };
  if (e.status === 402 || e.message === "upgrade" || e.message === "limit") {
    const need = upgradeNeedOf(error, apiOfKey(context?.mutationKey));
    if (need) return requestUpgrade(need, error);
  }
  showToast({
    tone: "danger",
    title: errorMessage(error),
    ...(e.status === 402 && upgrade
      ? { action: { label: t("shell.billing.seePlans"), onAction: upgrade } }
      : {}),
  });
}
