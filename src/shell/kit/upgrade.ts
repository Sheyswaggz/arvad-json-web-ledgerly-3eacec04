import { BILLING } from "../../generated/config";
import { API_ACCESS } from "../../generated/registry";
import type { PlanDef } from "../api/registry-types";
import { t } from "../client/i18n";

const money = (amount: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: BILLING.currency,
    maximumFractionDigits: amount % 1 ? 2 : 0,
  }).format(amount);

/** A plan's price as shown: "Free", "$24 a month". */
export const planPrice = (p: PlanDef) =>
  p.price === 0
    ? t("shell.billing.free")
    : t(p.interval === "year" ? "shell.billing.perYear" : "shell.billing.perMonth", {
        price: money(p.price),
      });

// The cheapest first; among plans of one price, the order the definition lists them.
const cheapest = (plans: readonly PlanDef[]) =>
  plans
    .map((p, i) => ({ p, i }))
    .sort((a, b) => a.p.price - b.p.price || a.i - b.i)
    .map(({ p }) => p)[0] ?? null;

/** A plan's maximum for a meter; undefined when the plan sets none, which is no limit. */
export const limitOf = (plan: PlanDef, meter: string) =>
  plan.limits.find((l) => l.meter === meter)?.max;

/** The cheapest plan other than the current one that includes the entitlement. */
export function planWith(
  plans: readonly PlanDef[],
  entitlement: string,
  current: string | null,
): PlanDef | null {
  return cheapest(plans.filter((p) => p.id !== current && p.entitlements.includes(entitlement)));
}

/** The cheapest plan that allows more under the meter than the current plan does; null when none does. */
export function planWithRoom(
  plans: readonly PlanDef[],
  meter: string,
  current: PlanDef,
): PlanDef | null {
  const now = limitOf(current, meter);
  if (now === undefined) return null;
  return cheapest(
    plans.filter((p) => {
      const max = limitOf(p, meter);
      return p.id !== current.id && (max === undefined || max > now);
    }),
  );
}

/** The meter a refused create reached: the first the current plan limits whose use is at its maximum. */
export function meterAtLimit(
  meters: readonly { id: string }[],
  current: PlanDef,
  used: readonly (number | undefined)[],
): string | null {
  const i = meters.findIndex((m, j) => {
    const max = limitOf(current, m.id);
    return max !== undefined && used[j] !== undefined && used[j] >= max;
  });
  return i < 0 ? null : meters[i]!.id;
}

/** The billing page's address with the plan to highlight and what led there. */
export function billingHref(
  plan: string,
  need: { feature: string } | { meter: string } | null,
): string {
  const q = new URLSearchParams({ plan });
  if (need && "feature" in need) q.set("feature", need.feature);
  else if (need) q.set("meter", need.meter);
  return `/billing?${q.toString()}`;
}

/** What a refusal for want of a plan lacked: an entitlement, or room under a plan meter (null when unknown). */
export type UpgradeNeed =
  { kind: "entitlement"; id: string } | { kind: "limit"; meter: string | null };

/**
 * The need behind a 402 from the API at `api` (its path, `probe.items.complete`): the API's entitlement for
 * "upgrade", its meter for "limit". Null for any other error, and for an "upgrade" from an API not known here.
 */
export function upgradeNeedOf(error: unknown, api?: string): UpgradeNeed | null {
  const e = error as { message?: string; status?: number };
  if (e.message !== "limit" && e.message !== "upgrade" && e.status !== 402) return null;
  const access: { entitlement?: string; meter?: string } | undefined = api
    ? API_ACCESS[api]
    : undefined;
  if (e.message === "limit") return { kind: "limit", meter: access?.meter ?? null };
  return access?.entitlement ? { kind: "entitlement", id: access.entitlement } : null;
}
