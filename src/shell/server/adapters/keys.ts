/** The payments provider's keys: the API secret key and the signing secret of the endpoint that receives its events. */
export interface StripeKeys {
  /** STRIPE_SECRET_KEY: the bearer key for the provider's REST API. */
  secretKey: string;
  /** STRIPE_WEBHOOK_SECRET: the secret the provider signs each event it sends with. */
  webhookSecret: string;
}

/** The webhook and payments adapters' keys; an adapter whose keys are null holds its messages in the outbox. */
export interface AdapterKeys {
  /** WEBHOOK_SIGNING_SECRET, 32 characters or more: the HMAC key outgoing webhook deliveries are signed with. */
  webhookSecret: string | null;
  /** STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET, both set. */
  stripe: StripeKeys | null;
}

/** Reads the keys from the environment `readEnv` passes in; a key set wrongly stops the server instead of running half-configured. */
export function readAdapterKeys(env: NodeJS.ProcessEnv): AdapterKeys {
  const webhookSecret = env.WEBHOOK_SIGNING_SECRET || null;
  if (webhookSecret !== null && webhookSecret.length < 32)
    throw new Error("WEBHOOK_SIGNING_SECRET must be at least 32 characters");
  const secretKey = env.STRIPE_SECRET_KEY || null;
  const stripeWebhookSecret = env.STRIPE_WEBHOOK_SECRET || null;
  if ((secretKey === null) !== (stripeWebhookSecret === null))
    throw new Error("STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET are set together or not at all");
  return {
    webhookSecret,
    stripe:
      secretKey && stripeWebhookSecret ? { secretKey, webhookSecret: stripeWebhookSecret } : null,
  };
}
