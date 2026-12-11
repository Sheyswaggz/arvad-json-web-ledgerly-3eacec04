import { Button, Dialog, Skeleton, Stack, Text } from "@app/ds";
import { LockIcon } from "@app/ds/icons";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { BILLING } from "../../generated/config";
import { API_ACCESS, ENTITLEMENT_LABELS, METERS } from "../../generated/registry";
import { useApiAccess } from "../client/access";
import { requestUpgrade, setUpgradePrompt } from "../client/errors";
import { t, type MessageKey } from "../client/i18n";
import { callPath, queryKeyOf } from "../client/rpc";
import { Loading, SkeletonLine } from "./Loading";
import {
  billingHref,
  limitOf,
  meterAtLimit,
  planPrice,
  planWith,
  planWithRoom,
  type UpgradeNeed,
} from "./upgrade";

const label = (key: string) => t(key as MessageKey);

/**
 * The prompt a refusal for want of a plan opens, for people who may change the plan: what the plan lacks, the plan
 * that has it, and the way to the billing page with that plan highlighted. The frame renders it once.
 */
export function UpgradePrompt() {
  const router = useRouter();
  // The need stays after the prompt closes, so its text holds while the prompt animates out.
  const [{ need, open }, setState] = useState<{
    need: UpgradeNeed | null;
    open: boolean;
  }>({ need: null, open: false });
  useEffect(() => {
    setUpgradePrompt((next) => setState({ need: next, open: true }));
    return () => setUpgradePrompt(null);
  }, []);
  const limit = need?.kind === "limit";
  // The same queries as the billing page's, so an open prompt and the page share their answers.
  const sub = useQuery({
    queryKey: queryKeyOf(["shell", "billing", "current"]),
    queryFn: () =>
      callPath(["shell", "billing", "current"]) as Promise<{
        plan: string | null;
      }>,
    enabled: open && limit,
  });
  const usage = useQueries({
    queries: METERS.map((m) => ({
      queryKey: queryKeyOf(m.source),
      queryFn: () => callPath(m.source) as Promise<{ value: number }>,
      enabled: open && limit && need.meter === null,
    })),
  });
  const current = BILLING.plans.find((p) => p.id === sub.data?.plan) ?? null;
  const pending =
    limit && (sub.isPending || (need.meter === null && usage.some((u) => u.isPending)));
  const meter = limit
    ? (need.meter ??
      (current
        ? meterAtLimit(
            METERS,
            current,
            usage.map((u) => u.data?.value),
          )
        : null))
    : null;
  const meterDef = METERS.find((m) => m.id === meter);
  const plan =
    need?.kind === "entitlement"
      ? planWith(BILLING.plans, need.id, null)
      : current && meter
        ? planWithRoom(BILLING.plans, meter, current)
        : null;

  let title = t("shell.upgrade.noPlanTitle");
  let body: ReactNode = t("shell.error.upgrade");
  if (need?.kind === "entitlement") {
    const feature = label(ENTITLEMENT_LABELS[need.id] ?? need.id);
    if (plan) {
      title = t("shell.upgrade.featureTitle", { plan: plan.name });
      body = t("shell.upgrade.featureBody", { feature, plan: plan.name });
    }
  } else if (limit) {
    title = t("shell.upgrade.limitTitle");
    body = t("shell.error.limit");
    const now = current && meterDef ? limitOf(current, meterDef.id) : undefined;
    if (plan && meterDef && now !== undefined) {
      const more = limitOf(plan, meterDef.id);
      body =
        more === undefined
          ? t("shell.upgrade.limitBodyUnlimited", {
              count: now.toLocaleString(),
              what: meterDef.unit,
              plan: plan.name,
            })
          : t("shell.upgrade.limitBody", {
              count: now.toLocaleString(),
              what: meterDef.unit,
              plan: plan.name,
              more: more.toLocaleString(),
            });
    }
  }
  const href = plan
    ? billingHref(
        plan.id,
        need?.kind === "entitlement" ? { feature: need.id } : meter ? { meter } : null,
      )
    : "/billing";

  return (
    <Dialog
      isOpen={open}
      onOpenChange={(isOpen) => !isOpen && setState((s) => ({ ...s, open: false }))}
      isDismissable
      title={title}
      actions={(close) => (
        <>
          <Button slot="close" emphasis="text">
            {t("shell.upgrade.dismiss")}
          </Button>
          {pending ? (
            <Skeleton shape="button" />
          ) : (
            <Button
              emphasis="filled"
              onPress={() => {
                close();
                void router.navigate({ href });
              }}
            >
              {plan ? t("shell.billing.upgrade", { plan: plan.name }) : t("shell.billing.seePlans")}
            </Button>
          )}
        </>
      )}
    >
      {pending ? (
        <Loading label={t("shell.upgrade.loading")}>
          <Stack gap="xs">
            <SkeletonLine role="body.md" width="lg" />
            <SkeletonLine role="body.md" width="md" />
          </Stack>
        </Loading>
      ) : (
        <Text as="p">{body}</Text>
      )}
    </Dialog>
  );
}

/** A button's plan lock for the API it calls (its path, `probe.items.complete`). */
export interface PlanLock {
  /** The plan lacks the API's entitlement: the button opens the prompt instead of calling. */
  locked: boolean;
  /** The line beside a locked button that names the plan which has it; null when not locked. */
  note: string | null;
  /** The price of the plan that has it ("$24 a month"), for a panel that shows one above its action; null when not locked. */
  price: string | null;
  /** The locked button's leading icon; null when not locked. */
  icon: ReactNode;
  /** Opens the upgrade prompt (or its toast) for the API's entitlement. */
  offer: () => void;
}

/** Whether a button's action is outside the plan, so it shows its locked state before anyone presses it. */
export function usePlanLock(api: string): PlanLock {
  const access = useApiAccess(api);
  const entitlement = API_ACCESS[api]?.entitlement;
  if (access !== "upgrade" || !entitlement)
    return { locked: false, note: null, price: null, icon: null, offer: () => undefined };
  const plan = planWith(BILLING.plans, entitlement, null);
  return {
    locked: true,
    price: plan ? planPrice(plan) : null,
    note: plan ? t("shell.upgrade.locked", { plan: plan.name }) : t("shell.upgrade.lockedAny"),
    icon: <LockIcon />,
    offer: () => requestUpgrade({ kind: "entitlement", id: entitlement }),
  };
}
