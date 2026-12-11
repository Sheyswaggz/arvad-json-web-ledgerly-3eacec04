// The upgrade prompt's choices: which plan has what a refused action lacked, which meter a refused create reached,
// and the need a 402 carries for the API that answered it.
import { describe, expect, it } from "vitest";
import { API_ACCESS } from "../../src/generated/registry";
import type { PlanDef } from "../../src/shell/api/registry-types";
import {
  billingHref,
  meterAtLimit,
  planWith,
  planWithRoom,
  upgradeNeedOf,
} from "../../src/shell/kit/upgrade";

const plan = (
  id: string,
  price: number,
  limits: PlanDef["limits"],
  entitlements: string[] = [],
): PlanDef => ({
  id,
  name: id,
  price,
  interval: "month",
  featured: false,
  limits,
  entitlements,
});
const free = plan("free", 0, [{ meter: "rows", max: 5 }]);
const pro = plan("pro", 40, [{ meter: "rows", max: 500 }], ["bulk"]);
const team = plan("team", 20, [{ meter: "rows", max: 100 }], ["bulk"]);
const scale = plan("scale", 90, [], ["bulk", "sso"]);
const plans = [free, pro, team, scale];

describe("the upgrade prompt's plan", () => {
  it("is the cheapest plan with the entitlement", () => {
    expect(planWith(plans, "bulk", "free")?.id).toBe("team");
    expect(planWith(plans, "sso", "free")?.id).toBe("scale");
    expect(planWith(plans, "bulk", "team")?.id).toBe("pro");
    expect(planWith(plans, "missing", "free")).toBeNull();
  });

  it("is the cheapest plan with more room under the meter, a plan without a limit counting as unlimited", () => {
    expect(planWithRoom(plans, "rows", free)?.id).toBe("team");
    expect(planWithRoom(plans, "rows", pro)?.id).toBe("scale");
    // A plan already without a limit has nowhere further to go.
    expect(planWithRoom(plans, "rows", scale)).toBeNull();
  });

  it("names the first meter at its maximum, and none when use is unknown or below it", () => {
    const meters = [{ id: "seats" }, { id: "rows" }];
    const both = plan("both", 0, [
      { meter: "seats", max: 3 },
      { meter: "rows", max: 5 },
    ]);
    expect(meterAtLimit(meters, both, [2, 5])).toBe("rows");
    expect(meterAtLimit(meters, both, [3, 5])).toBe("seats");
    expect(meterAtLimit(meters, both, [undefined, 4])).toBeNull();
  });

  it("leads to the billing page with the plan and what led there", () => {
    expect(billingHref("team", { feature: "probe.bulk" })).toBe(
      "/billing?plan=team&feature=probe.bulk",
    );
    expect(billingHref("team", { meter: "a&b" })).toBe("/billing?plan=team&meter=a%26b");
    expect(billingHref("team", null)).toBe("/billing?plan=team");
  });
});

describe("a 402's need", () => {
  it("is the refused API's entitlement for upgrade, and a limit for limit", () => {
    for (const [api, access] of Object.entries(API_ACCESS)) {
      const need = upgradeNeedOf({ status: 402, message: "upgrade" }, api);
      expect(need).toEqual(
        access.entitlement ? { kind: "entitlement", id: access.entitlement } : null,
      );
      expect(upgradeNeedOf({ status: 402, message: "limit" }, api)?.kind).toBe("limit");
    }
    expect(upgradeNeedOf({ status: 402, message: "upgrade" })).toBeNull();
    expect(upgradeNeedOf({ status: 402, message: "limit" })).toEqual({
      kind: "limit",
      meter: null,
    });
    expect(upgradeNeedOf({ status: 403, message: "no-access" }, "probe.items.complete")).toBeNull();
  });
});
