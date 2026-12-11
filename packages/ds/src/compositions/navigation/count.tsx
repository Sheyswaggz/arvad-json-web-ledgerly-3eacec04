import { Badge } from "../../components/badge/Badge.js";
import type { NavItem } from "./shared.js";
import { navigationSlots as slots } from "./variants.js";

/**
 * A destination's live count: the number is shown, its label is what a screen reader says. `corner`
 * places it at the top-end of a rail or bottom-bar item; `inline` leaves the placement to the link.
 */
export function NavCount({ count, placement = "corner" }: { count: NavItem["count"]; placement?: "corner" | "inline" }) {
  if (!count) return null;
  // A destination's count is information, not an alert: a neutral tonal pill, not the alert badge.
  const badge = <Badge kind="count" tone="neutral" emphasis="tonal" count={count.value} label={count.label} />;
  return placement === "inline" ? badge : <span className={slots.count}>{badge}</span>;
}
