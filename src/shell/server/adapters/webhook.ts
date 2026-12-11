import { AdapterError, type Adapter } from "../adapters";
import { OutboundRefused, safeFetch } from "../outbound";
import { WEBHOOK_RETRY_DELAYS_MS } from "./retry";
import { signWebhook, standardKey, WEBHOOK_HEADERS } from "./signing";

/** The request function the adapter calls; production passes nothing and gets `safeFetch`. */
export type Fetcher = typeof safeFetch;

/** A receiver that has not answered in this long counts as a failed try. */
export const WEBHOOK_TIMEOUT_MS = 10_000;

/**
 * The webhook adapter: POSTs `{ id, type, createdAt, data }` as JSON to the message's recipient URL through the
 * outgoing-request guard, signed with the operator's `whsec_` secret (headers in `WEBHOOK_HEADERS`). Any 2xx answer
 * is a delivery; another answer, a timeout or a network error is retried on `WEBHOOK_RETRY_DELAYS_MS`; an address
 * the guard refuses fails for good. The id and body stay the same on every retry; the timestamp and signature do
 * not. A secret that is not a Standard Webhooks secret throws here, so the server refuses to start with it.
 */
export function webhookAdapter(secret: string, fetcher: Fetcher = safeFetch): Adapter {
  try {
    standardKey(secret);
  } catch (e) {
    throw new Error(`WEBHOOK_SIGNING_SECRET: ${(e as Error).message}`, {
      cause: e,
    });
  }
  return {
    live: true,
    retryDelaysMs: WEBHOOK_RETRY_DELAYS_MS,
    async deliver(m, ctx) {
      if (!m.recipient) throw new AdapterError("no endpoint", { permanent: true });
      const body = JSON.stringify({
        id: ctx.id,
        type: m.kind,
        createdAt: ctx.createdAt.toISOString(),
        data: m.payload,
      });
      const timestamp = Math.floor(ctx.now.getTime() / 1000);
      let status: number;
      try {
        ({ status } = await fetcher(
          m.recipient,
          {
            method: "POST",
            headers: {
              "content-type": "application/json",
              [WEBHOOK_HEADERS.id]: ctx.id,
              [WEBHOOK_HEADERS.event]: m.kind,
              [WEBHOOK_HEADERS.timestamp]: String(timestamp),
              [WEBHOOK_HEADERS.signature]: signWebhook(secret, ctx.id, timestamp, body),
            },
            body,
          },
          { timeoutMs: WEBHOOK_TIMEOUT_MS, maxBytes: 64_000 },
        ));
      } catch (e) {
        if (e instanceof OutboundRefused)
          throw new AdapterError(`refused: ${e.message}`, { permanent: true });
        throw new AdapterError(e instanceof Error ? e.message : String(e));
      }
      if (status < 200 || status >= 300) throw new AdapterError(`status ${status}`, { status });
      return { status };
    },
  };
}
