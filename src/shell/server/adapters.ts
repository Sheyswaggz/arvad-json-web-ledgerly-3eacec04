import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import * as schema from "../../server/db/schema";
import { afterAttempt, DELIVERY_LEASE_MS, type DeliveryRecord } from "./adapters/retry";
import type { AppMode } from "./env";
import type { Db } from "./runtime";

export type AdapterId = "email" | "sms" | "payments" | "oauth" | "model" | "storage" | "webhook";

export interface OutboxMessage {
  adapter: AdapterId;
  kind: string;
  /** Email: the address. Webhook: the endpoint URL. */
  recipient: string | null;
  /** Email: `subject`, `text`, and `path`, an app path the adapter turns into a link on the app's origin. Webhook: the event's data. */
  payload: Record<string, unknown>;
  /** Authentication messages: production's outbox keeps no token, only that one was sent. */
  redact: boolean;
}

/** The outbox row a delivery belongs to, and the time of the try. */
export interface DeliveryContext {
  /** The outbox row's id, stable across retries, so a receiver can drop a repeat. */
  id: string;
  /** When the message was sent. */
  createdAt: Date;
  /** When this try runs. */
  now: Date;
}

/** A failed delivery: `permanent` when trying again cannot succeed (a refused address), with the answer's status if any. */
export class AdapterError extends Error {
  constructor(
    message: string,
    readonly detail: { permanent?: boolean; status?: number } = {},
  ) {
    super(message);
  }
}

export interface Adapter {
  live: boolean;
  /** Resolves once delivered, with the receiver's status when there is one; throws an AdapterError otherwise. */
  deliver?(m: OutboxMessage, ctx: DeliveryContext): Promise<{ status?: number } | void>;
  /** The waits between tries. An adapter with them keeps a delivery record in its outbox row and retries a failed send. */
  retryDelaysMs?: readonly number[];
}

export interface Adapters {
  capabilities(): Record<AdapterId, boolean>;
  send(m: OutboxMessage, at: { workspaceId: string | null; now: Date }): Promise<void>;
  /** Tries every retrying delivery that is due; resolves with how many it tried. */
  sweep(): Promise<number>;
  /** Stops the timer that sweeps due retries. */
  stop(): void;
}

/** The outbox payload of a retrying adapter's message: the message's own payload and its delivery record. */
interface RetryingPayload {
  message: Record<string, unknown>;
  delivery: DeliveryRecord;
}

const ADAPTER_IDS: AdapterId[] = [
  "email",
  "sms",
  "payments",
  "oauth",
  "model",
  "storage",
  "webhook",
];

/**
 * Every adapter send lands in the outbox. A live adapter also delivers it; the demo never delivers, and production
 * without keys holds the message there ("held in outbox"). The demo keeps an authentication message's link too: its
 * outbox is one visitor's session, read in the demo mail, and the token signs in only that session's people. A live
 * adapter with retry waits keeps a delivery record in the row (each try, the next one due) and the sweep, every
 * `sweepMs`, tries again whatever is due; a try claims the row for a lease first, so several server instances never
 * deliver one message at once.
 */
export function createAdapters(
  mode: AppMode,
  db: Db,
  live: Partial<Record<AdapterId, Adapter>>,
  newId: (p: string) => string,
  options: { now?: () => Date; sweepMs?: number } = {},
): Adapters {
  const clock = options.now ?? (() => new Date());
  const active = (id: AdapterId) => (mode === "production" ? live[id] : undefined);
  const retrying = ADAPTER_IDS.filter(
    (id) => active(id)?.live && active(id)?.deliver && active(id)?.retryDelaysMs,
  );

  /** Claims the row if its next try is due, so no other sweep tries it during the lease. */
  async function claim(id: string, now: Date) {
    return db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(schema.shellOutbox)
        .where(and(eq(schema.shellOutbox.id, id), isNull(schema.shellOutbox.sentAt)))
        .for("update", { skipLocked: true });
      const payload = row?.payload as RetryingPayload | undefined;
      const record = payload?.delivery;
      if (
        !row ||
        !payload ||
        record?.state !== "pending" ||
        !record.nextAt ||
        Date.parse(record.nextAt) > now.getTime()
      )
        return null;
      const leased: RetryingPayload = {
        ...payload,
        delivery: {
          ...record,
          nextAt: new Date(now.getTime() + DELIVERY_LEASE_MS).toISOString(),
        },
      };
      await tx
        .update(schema.shellOutbox)
        .set({ payload: leased })
        .where(eq(schema.shellOutbox.id, id));
      return { row, payload };
    });
  }

  async function attempt(id: string): Promise<boolean> {
    const now = clock();
    const claimed = await claim(id, now);
    if (!claimed) return false;
    const { row, payload } = claimed;
    const adapter = active(row.adapter as AdapterId);
    const message: OutboxMessage = {
      adapter: row.adapter as AdapterId,
      kind: row.kind,
      recipient: row.recipient,
      payload: payload.message,
      redact: false,
    };
    let outcome: "delivered" | "retry" | "permanent" = "delivered";
    let status: number | undefined;
    let error: string | undefined;
    try {
      const result = await adapter!.deliver!(message, {
        id: row.id,
        createdAt: row.createdAt,
        now,
      });
      status = result?.status;
    } catch (e) {
      const detail = e instanceof AdapterError ? e.detail : {};
      outcome = detail.permanent ? "permanent" : "retry";
      status = detail.status;
      error =
        status === undefined
          ? (e instanceof Error ? e.message : String(e)).slice(0, 200)
          : undefined;
    }
    const delivery = afterAttempt(
      payload.delivery,
      {
        at: now.toISOString(),
        ...(status === undefined ? {} : { status }),
        ...(error === undefined ? {} : { error }),
      },
      outcome,
      adapter!.retryDelaysMs ?? [],
    );
    await db
      .update(schema.shellOutbox)
      .set({
        payload: { ...payload, delivery },
        sentAt: delivery.state === "delivered" ? now : null,
      })
      .where(eq(schema.shellOutbox.id, id));
    return true;
  }

  let sweeping: Promise<number> | null = null;
  async function sweepDue(): Promise<number> {
    if (!retrying.length) return 0;
    const due = await db
      .select({ id: schema.shellOutbox.id })
      .from(schema.shellOutbox)
      .where(
        and(
          inArray(schema.shellOutbox.adapter, retrying),
          isNull(schema.shellOutbox.sentAt),
          sql`${schema.shellOutbox.payload}->'delivery'->>'state' = 'pending'`,
          sql`(${schema.shellOutbox.payload}->'delivery'->>'nextAt')::timestamptz <= ${clock().toISOString()}::timestamptz`,
        ),
      )
      .orderBy(asc(schema.shellOutbox.createdAt))
      .limit(50);
    let tried = 0;
    for (const { id } of due) if (await attempt(id)) tried++;
    return tried;
  }
  const sweep = () => (sweeping ??= sweepDue().finally(() => (sweeping = null)));
  const timer =
    retrying.length && options.sweepMs !== 0
      ? setInterval(
          () => void sweep().catch((e: unknown) => console.error("adapter retry sweep failed", e)),
          options.sweepMs ?? 5_000,
        )
      : null;
  timer?.unref();

  return {
    capabilities: () =>
      Object.fromEntries(ADAPTER_IDS.map((id) => [id, active(id)?.live ?? false])) as Record<
        AdapterId,
        boolean
      >,
    async send(m, at) {
      const adapter = active(m.adapter);
      if (adapter?.live && adapter.deliver && adapter.retryDelaysMs && !m.redact) {
        const id = newId("outbox");
        const payload: RetryingPayload = {
          message: m.payload,
          delivery: {
            state: "pending",
            attempts: [],
            nextAt: at.now.toISOString(),
          },
        };
        await db.insert(schema.shellOutbox).values({
          id,
          workspaceId: at.workspaceId,
          adapter: m.adapter,
          kind: m.kind,
          recipient: m.recipient,
          payload,
          redacted: false,
          createdAt: at.now,
          sentAt: null,
        });
        await attempt(id);
        return;
      }
      const id = newId("outbox");
      const redacted = m.redact && mode !== "demo";
      const delivered =
        adapter?.live && adapter.deliver
          ? await adapter.deliver(m, { id, createdAt: at.now, now: at.now }).then(
              () => true,
              () => false,
            )
          : false;
      await db.insert(schema.shellOutbox).values({
        id,
        workspaceId: at.workspaceId,
        adapter: m.adapter,
        kind: m.kind,
        recipient: m.recipient,
        payload: redacted ? { redacted: true } : m.payload,
        redacted,
        createdAt: at.now,
        sentAt: delivered ? at.now : null,
      });
    },
    sweep,
    stop: () => {
      if (timer) clearInterval(timer);
    },
  };
}
