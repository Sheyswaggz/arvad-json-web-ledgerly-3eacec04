import type { StripeKeys } from "../adapters/keys";
import { verifyStripeSignature } from "../adapters/signing";
import type { Fetcher } from "../adapters/webhook";
import { safeFetch } from "../outbound";
import type { CheckoutRequest, PaymentsProvider } from "./provider";

/** A price in the currency's smallest unit (cents for USD, yen for JPY); a price finer than that unit is refused. */
export function minorUnits(price: number, currency: string): number {
  const digits =
    new Intl.NumberFormat("en", {
      style: "currency",
      currency,
    }).resolvedOptions().maximumFractionDigits ?? 2;
  const units = Math.round(price * 10 ** digits);
  if (Math.abs(units / 10 ** digits - price) > 1e-9)
    throw new Error(`price ${price} is finer than ${currency}'s smallest unit`);
  return units;
}

/** The Checkout Session form: a subscription at the plan's price, with the workspace and plan on the session and on the subscription. */
export function checkoutForm(request: CheckoutRequest, origin: string): URLSearchParams {
  const form = new URLSearchParams();
  const set = (key: string, value: string) => form.append(key, value);
  set("mode", "subscription");
  set("customer_email", request.email);
  set("client_reference_id", request.workspaceId);
  set("success_url", `${origin}/billing?checkout=done`);
  set("cancel_url", `${origin}/billing`);
  set("line_items[0][quantity]", "1");
  set("line_items[0][price_data][currency]", request.currency.toLowerCase());
  set(
    "line_items[0][price_data][unit_amount]",
    String(minorUnits(request.plan.price, request.currency)),
  );
  set("line_items[0][price_data][recurring][interval]", request.plan.interval);
  set("line_items[0][price_data][product_data][name]", request.plan.name);
  for (const prefix of ["metadata", "subscription_data[metadata]"]) {
    set(`${prefix}[workspace_id]`, request.workspaceId);
    set(`${prefix}[plan]`, request.plan.id);
  }
  return form;
}

/**
 * The payments provider over Stripe's REST API, with no SDK: every call goes through the outgoing-request guard
 * with the secret key as its bearer token. `apiBase` and `fetcher` exist for the tests' fake provider.
 */
export function stripeProvider(
  keys: StripeKeys,
  origin: string,
  options: { apiBase?: string; fetcher?: Fetcher } = {},
): PaymentsProvider {
  const apiBase = options.apiBase ?? "https://api.stripe.com";
  const fetcher = options.fetcher ?? safeFetch;
  async function call(
    method: "POST" | "DELETE",
    path: string,
    form?: URLSearchParams,
  ): Promise<Record<string, unknown>> {
    const res = await fetcher(
      `${apiBase}${path}`,
      {
        method,
        headers: {
          authorization: `Bearer ${keys.secretKey}`,
          "content-type": "application/x-www-form-urlencoded",
        },
        ...(form ? { body: form.toString() } : {}),
      },
      { timeoutMs: 15_000, maxBytes: 256_000 },
    );
    const body = JSON.parse(new TextDecoder().decode(res.body) || "{}") as Record<string, unknown>;
    if (res.status < 200 || res.status >= 300) {
      const error = (body.error ?? {}) as { message?: unknown };
      throw new Error(
        `payments provider ${method} ${path}: ${res.status} ${typeof error.message === "string" ? error.message : ""}`.trim(),
      );
    }
    return body;
  }
  return {
    signatureHeader: "stripe-signature",
    async createCheckout(request) {
      const session = await call("POST", "/v1/checkout/sessions", checkoutForm(request, origin));
      if (typeof session.id !== "string" || typeof session.url !== "string")
        throw new Error("payments provider: checkout session without id or url");
      return { id: session.id, url: session.url };
    },
    async cancelSubscription(subscriptionId) {
      await call("DELETE", `/v1/subscriptions/${encodeURIComponent(subscriptionId)}`);
    },
    verifyEvent: (body, signature, now) =>
      verifyStripeSignature(keys.webhookSecret, signature, body, now),
  };
}
