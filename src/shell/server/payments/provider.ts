/** What a checkout sells: one plan, billed every interval, to one workspace. */
export interface CheckoutRequest {
  /** The plan's id, name, price in currency units and interval, as the definition declares them. */
  plan: { id: string; name: string; price: number; interval: "month" | "year" };
  /** ISO 4217 code of the app's prices. */
  currency: string;
  workspaceId: string;
  /** The payer's email, prefilled on the provider's page. */
  email: string;
}

/** A payments provider the billing facet opens checkouts with and takes subscription events from. */
export interface PaymentsProvider {
  /** Opens a hosted checkout and resolves with its id and the URL to send the payer to. */
  createCheckout(request: CheckoutRequest): Promise<{ id: string; url: string }>;
  /** Ends a subscription at once, for a workspace whose newer subscription replaced it. */
  cancelSubscription(subscriptionId: string): Promise<void>;
  /** Whether an incoming event's signature header signs its raw body. */
  verifyEvent(body: string, signature: string | null, now: Date): boolean;
  /** The request header the provider puts the signature in. */
  signatureHeader: string;
}

let provider: PaymentsProvider | null = null;

/** Set once at production start when the operator gave the provider's keys; the demo never sets it. */
export function setPaymentsProvider(next: PaymentsProvider | null): void {
  provider = next;
}

/** The live payments provider, or null when payments hold their checkouts in the outbox. */
export function paymentsProvider(): PaymentsProvider | null {
  return provider;
}
