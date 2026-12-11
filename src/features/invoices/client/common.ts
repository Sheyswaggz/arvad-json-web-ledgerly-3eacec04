import { showToast } from "@app/ds";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { formatMoney, formatRate } from "../../../domains/accounting/shared/money";
import { MODULE_CONFIG, orpc, t, type MessageKey, type Tone } from "../../../shell/api/client";

// What every invoices screen shares: the tones and labels of each status, money for people, the lookups the
// screens name records by, and the one way a refused write is explained.

export const INVOICE_TONES: Record<string, Tone> = {
  draft: "neutral",
  sent: "info",
  partial: "warning",
  overdue: "danger",
  paid: "success",
};
export const ESTIMATE_TONES: Record<string, Tone> = {
  draft: "neutral",
  sent: "info",
  accepted: "success",
  declined: "danger",
  converted: "success",
};

export const money = (minor: number, currency: string) => formatMoney(minor, currency);
export const rate = formatRate;

/** What documents call their tax, as the module's config names it for the country: Tax, VAT, GST, Sales tax. */
export const taxWord = () => label(`invoices.taxLabel.${MODULE_CONFIG.invoices.taxLabel}`);

/** A copy key built from an enum value: every value has its label in the manifest's copy. */
export const label = (key: string) => t(key as MessageKey);

/** A day for people, in the app's clock zone. */
export const day = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";

// The reasons the module's server gives for refusing a write, each with its own line of copy.
const REASONS = [
  "not-draft",
  "not-sent",
  "no-lines",
  "line-without-description",
  "nothing-to-apply",
  "nothing-owed",
  "not-convertible",
  "credit-over-total",
  "unknown-currency",
  "discount-over-100",
  "too-many-lines",
  "ended",
] as const;

/** Explains a refused write in the module's own words, or the shell's when the reason is not the module's. */
export function refused(error: unknown) {
  const reason = (error as { message?: string } | null)?.message;
  const own = REASONS.find((r) => r === reason);
  showToast({
    title: own ? label(`invoices.error.${own}`) : t("invoices.error.generic"),
    tone: "danger",
  });
}

const FIRST: string | undefined = undefined;
const PAGE_LIMIT = 20;

/** Fetches every page of a lookup list (up to a thousand rows), so names resolve wherever a record is shown. */
function useEveryPage(q: {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
  data?: { pages: unknown[] };
}) {
  const pages = q.data?.pages.length ?? 0;
  useEffect(() => {
    if (q.hasNextPage && !q.isFetchingNextPage && pages < PAGE_LIMIT) void q.fetchNextPage();
  }, [q, pages]);
}

export function useCustomers() {
  const query = useInfiniteQuery(
    orpc.accounting.customers.list.infiniteOptions({
      input: (cursor: string | undefined) => (cursor ? { cursor } : {}),
      initialPageParam: FIRST,
      getNextPageParam: (last) => last.next ?? undefined,
    }),
  );
  useEveryPage(query);
  const rows = query.data?.pages.flatMap((p) => p.rows) ?? [];
  return { query, rows, byId: new Map(rows.map((r) => [r.id, r])) };
}

export function useTaxRates() {
  const query = useQuery(orpc.accounting.taxRates.list.queryOptions({ input: {} }));
  const rows = query.data?.rows ?? [];
  return { query, rows, byId: new Map(rows.map((r) => [r.id, r])) };
}

export function useItems() {
  const query = useQuery(
    orpc.invoices.items.list.queryOptions({
      input: { filters: { archived: false } },
    }),
  );
  return { query, rows: query.data?.rows ?? [] };
}

/** Every page of the invoices in one status, the workspace's or one customer's. */
function useInvoicesIn(status: "sent" | "partial" | "overdue", customer?: string) {
  const query = useInfiniteQuery(
    orpc.invoices.invoices.list.infiniteOptions({
      input: (cursor: string | undefined) => ({
        filters: { status, ...(customer ? { customer } : {}) },
        ...(cursor ? { cursor } : {}),
      }),
      initialPageParam: FIRST,
      getNextPageParam: (last) => last.next ?? undefined,
    }),
  );
  useEveryPage(query);
  return query;
}

/** The open invoices (sent, partly paid, overdue) of the workspace or of one customer. */
export function useOpenInvoices(customer?: string) {
  const queries = [
    useInvoicesIn("sent", customer),
    useInvoicesIn("partial", customer),
    useInvoicesIn("overdue", customer),
  ];
  return {
    rows: queries.flatMap((q) => q.data?.pages.flatMap((p) => p.rows) ?? []),
    isPending: queries.some((q) => q.isPending),
    isError: queries.some((q) => q.isError),
    refetch: () => queries.forEach((q) => void q.refetch()),
  };
}

/** The workspace's chosen default for a new customer: currency and terms, from the billing settings. */
export function useBillingDefaults() {
  const prefs = useQuery(orpc.shell.preferences.list.queryOptions());
  const read = (key: string, fallback: string) => {
    const v = (prefs.data as Record<string, unknown> | undefined)?.[key];
    return typeof v === "string" ? v : fallback;
  };
  return {
    currency: read("invoices.currency", "USD"),
    terms: Number(read("invoices.terms", "30")),
  };
}
