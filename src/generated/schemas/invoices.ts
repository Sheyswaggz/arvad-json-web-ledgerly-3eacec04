// Generated from the catalogue's entity definitions; regenerate instead of editing.
import { z } from "zod";

export const itemCreate = z.strictObject({
  name: z.string().min(1).max(80),
  description: z.string().min(1).max(200).nullable().optional(),
  unitPrice: z.int().min(0).max(100000000),
  unit: z.enum(["each", "hour", "day", "month", "project"]).optional(),
  taxRate: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable()
    .optional(),
  archived: z.boolean().optional(),
});

export const itemUpdate = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  name: z.string().min(1).max(80).optional(),
  description: z.string().min(1).max(200).nullable().optional(),
  unitPrice: z.int().min(0).max(100000000).optional(),
  unit: z.enum(["each", "hour", "day", "month", "project"]).optional(),
  taxRate: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable()
    .optional(),
  archived: z.boolean().optional(),
});

export const itemRow = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  name: z.string().min(1).max(80),
  description: z.string().min(1).max(200).nullable(),
  unitPrice: z.int().min(0).max(100000000),
  unit: z.enum(["each", "hour", "day", "month", "project"]),
  taxRate: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable(),
  archived: z.boolean(),
  createdAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  updatedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
});

export type ItemRow = z.infer<typeof itemRow>;

export const invoiceCreate = z.strictObject({
  title: z.string().min(1).max(120),
  customer: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/),
  issuedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable()
    .optional(),
  dueAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable()
    .optional(),
  discountKind: z.enum(["none", "percent", "amount"]).optional(),
  discountValue: z.int().min(0).max(1000000000).optional(),
  notes: z.string().min(1).max(2000).nullable().optional(),
});

export const invoiceUpdate = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  title: z.string().min(1).max(120).optional(),
  customer: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .optional(),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/)
    .optional(),
  issuedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable()
    .optional(),
  dueAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable()
    .optional(),
  discountKind: z.enum(["none", "percent", "amount"]).optional(),
  discountValue: z.int().min(0).max(1000000000).optional(),
  notes: z.string().min(1).max(2000).nullable().optional(),
});

export const invoiceRow = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  number: z.string().min(1).max(24).nullable(),
  title: z.string().min(1).max(120),
  customer: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  owner: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable(),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/),
  status: z.enum(["draft", "sent", "partial", "overdue", "paid"]),
  issuedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable(),
  dueAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable(),
  discountKind: z.enum(["none", "percent", "amount"]),
  discountValue: z.int().min(0).max(1000000000),
  subtotal: z.int().min(0).max(1000000000),
  discountTotal: z.int().min(0).max(1000000000),
  taxTotal: z.int().min(0).max(1000000000),
  total: z.int().min(0).max(1000000000),
  paid: z.int().min(0).max(1000000000),
  credited: z.int().min(0).max(1000000000),
  balance: z.int().min(0).max(1000000000),
  aging: z.enum(["notDue", "d1to30", "d31to60", "d61to90", "d90plus"]),
  notes: z.string().min(1).max(2000).nullable(),
  sentAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable(),
  paidAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable(),
  reminders: z.int().min(0).max(20),
  lateFee: z.boolean(),
  createdAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  updatedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
});

export type InvoiceRow = z.infer<typeof invoiceRow>;

/** The fields the invoice list may order by. */
export const invoiceSortFields = ["number", "dueAt", "total", "balance"] as const;

/** A invoice list's order: a sortable field, ascending or descending. */
export type InvoiceSort = { field: (typeof invoiceSortFields)[number]; dir: "asc" | "desc" };

export const estimateCreate = z.strictObject({
  title: z.string().min(1).max(120),
  customer: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/),
  issuedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable()
    .optional(),
  validUntil: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable()
    .optional(),
  discountKind: z.enum(["none", "percent", "amount"]).optional(),
  discountValue: z.int().min(0).max(1000000000).optional(),
  notes: z.string().min(1).max(2000).nullable().optional(),
});

export const estimateUpdate = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  title: z.string().min(1).max(120).optional(),
  customer: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .optional(),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/)
    .optional(),
  issuedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable()
    .optional(),
  validUntil: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable()
    .optional(),
  discountKind: z.enum(["none", "percent", "amount"]).optional(),
  discountValue: z.int().min(0).max(1000000000).optional(),
  notes: z.string().min(1).max(2000).nullable().optional(),
});

export const estimateRow = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  number: z.string().min(1).max(24).nullable(),
  title: z.string().min(1).max(120),
  customer: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  owner: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable(),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/),
  status: z.enum(["draft", "sent", "accepted", "declined", "converted"]),
  issuedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable(),
  validUntil: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable(),
  discountKind: z.enum(["none", "percent", "amount"]),
  discountValue: z.int().min(0).max(1000000000),
  subtotal: z.int().min(0).max(1000000000),
  discountTotal: z.int().min(0).max(1000000000),
  taxTotal: z.int().min(0).max(1000000000),
  total: z.int().min(0).max(1000000000),
  invoice: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable(),
  notes: z.string().min(1).max(2000).nullable(),
  decidedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable(),
  createdAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  updatedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
});

export type EstimateRow = z.infer<typeof estimateRow>;

/** The fields the estimate list may order by. */
export const estimateSortFields = ["validUntil", "total"] as const;

/** A estimate list's order: a sortable field, ascending or descending. */
export type EstimateSort = { field: (typeof estimateSortFields)[number]; dir: "asc" | "desc" };

export const lineCreate = z.strictObject({
  item: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable()
    .optional(),
  description: z.string().min(1).max(200).nullable().optional(),
  quantity: z.number().min(0.01).max(100000).multipleOf(0.01),
  unitPrice: z.int().min(0).max(100000000),
  discountBps: z.int().min(0).max(10000).optional(),
  taxRate: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable()
    .optional(),
  position: z.int().min(1).max(500),
});

export const lineUpdate = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  item: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable()
    .optional(),
  description: z.string().min(1).max(200).nullable().optional(),
  quantity: z.number().min(0.01).max(100000).multipleOf(0.01).optional(),
  unitPrice: z.int().min(0).max(100000000).optional(),
  discountBps: z.int().min(0).max(10000).optional(),
  taxRate: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable()
    .optional(),
  position: z.int().min(1).max(500).optional(),
});

export const lineRow = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  invoice: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable(),
  estimate: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable(),
  item: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable(),
  kind: z.enum(["item", "lateFee"]),
  description: z.string().min(1).max(200).nullable(),
  quantity: z.number().min(0.01).max(100000).multipleOf(0.01),
  unitPrice: z.int().min(0).max(100000000),
  discountBps: z.int().min(0).max(10000),
  taxRate: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable(),
  taxBps: z.int().min(0).max(10000),
  amount: z.int().min(0).max(1000000000),
  tax: z.int().min(0).max(1000000000),
  position: z.int().min(1).max(500),
  createdAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  updatedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
});

export type LineRow = z.infer<typeof lineRow>;

export const allocationCreate = z.strictObject({
  invoice: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  payment: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  amount: z.int().min(1).max(1000000000),
  appliedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
});

export const allocationUpdate = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  invoice: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .optional(),
  payment: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .optional(),
  amount: z.int().min(1).max(1000000000).optional(),
  appliedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .optional(),
});

export const allocationRow = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  invoice: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  payment: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  amount: z.int().min(1).max(1000000000),
  appliedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  createdAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  updatedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
});

export type AllocationRow = z.infer<typeof allocationRow>;
