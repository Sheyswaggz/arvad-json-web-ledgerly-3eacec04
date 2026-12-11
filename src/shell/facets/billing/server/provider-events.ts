import type { Webhook } from "../../../server/hooks";

/** The billing facet is off: the shell takes no payment events. */
export const PAYMENT_HOOKS: readonly Webhook[] = [];
