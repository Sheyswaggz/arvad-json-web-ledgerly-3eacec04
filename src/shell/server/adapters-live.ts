import nodemailer from "nodemailer";
import { AdapterError, type Adapter, type AdapterId, type OutboxMessage } from "./adapters";
import type { AdapterKeys } from "./adapters/keys";
import { webhookAdapter } from "./adapters/webhook";
import { renderEmail } from "./demo/mail-render";
import type { ServerEnv } from "./env";
import { setPaymentsProvider } from "./payments/provider";
import { stripeProvider } from "./payments/stripe";

/**
 * A sending domain's reply address (`payload.replyTo`) as the message's Reply-To, so replies reach the team, with a
 * List-Unsubscribe header that unsubscribes by reply; nothing when the address is absent or malformed.
 */
export function replyFields(
  payload: Record<string, unknown>,
): { replyTo: string; headers: { "List-Unsubscribe": string } } | Record<string, never> {
  const replyTo = payload.replyTo;
  if (
    typeof replyTo !== "string" ||
    replyTo.length > 254 ||
    !/^[^\s@<>,?]+@[^\s@<>,?]+\.[^\s@<>,?]+$/.test(replyTo)
  )
    return {};
  return { replyTo, headers: { "List-Unsubscribe": `<mailto:${replyTo}?subject=unsubscribe>` } };
}

/** The environment with the webhook and payments keys, which a ServerEnv carries once `readEnv` reads them. */
type LiveEnv = ServerEnv & { adapters: Partial<AdapterKeys> };

/**
 * The adapters whose keys the operator set: email with SMTP_URL, webhook with WEBHOOK_SIGNING_SECRET, payments with
 * STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET. The others hold their messages. Setting payments' keys also sets the
 * provider the billing facet opens checkouts with.
 */
export function liveAdapters(env: LiveEnv): Partial<Record<AdapterId, Adapter>> {
  const out: Partial<Record<AdapterId, Adapter>> = {};
  if (env.adapters.smtpUrl) {
    const transport = nodemailer.createTransport(env.adapters.smtpUrl);
    out.email = {
      live: true,
      async deliver(m: OutboxMessage) {
        if (!m.recipient) return;
        // `path` is an app path; the link in the email is absolute on the app's own origin.
        const mail = renderEmail(m, env.origin);
        await transport.sendMail({
          from: env.adapters.mailFrom,
          to: m.recipient,
          subject: mail.subject,
          text: mail.text,
          html: mail.html,
          ...replyFields(m.payload),
        });
      },
    };
  }
  if (env.adapters.webhookSecret) out.webhook = webhookAdapter(env.adapters.webhookSecret);
  const stripe = env.adapters.stripe ? stripeProvider(env.adapters.stripe, env.origin) : null;
  setPaymentsProvider(stripe);
  if (stripe) out.payments = paymentsAdapter();
  return out;
}

/**
 * The payments adapter's outbox side. The billing facet opens a checkout with the provider before it sends, so a
 * `checkout` message naming its session records one the provider holds; any other payments message is held.
 */
export function paymentsAdapter(): Adapter {
  return {
    live: true,
    async deliver(m) {
      if (m.kind === "checkout" && typeof m.payload.session === "string") return;
      throw new AdapterError(`payments: nothing delivers ${m.kind}`, {
        permanent: true,
      });
    },
  };
}
