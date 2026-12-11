// Generated from the catalogue's entity definitions; regenerate instead of editing.
import { z } from "zod";

export const taxRateCreate = z.strictObject({
  name: z.string().min(1).max(60),
  rate: z.int().min(0).max(10000),
  region: z.string().min(1).max(60).nullable().optional(),
  archived: z.boolean().optional(),
});

export const taxRateUpdate = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  name: z.string().min(1).max(60).optional(),
  rate: z.int().min(0).max(10000).optional(),
  region: z.string().min(1).max(60).nullable().optional(),
  archived: z.boolean().optional(),
});

export const taxRateRow = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  name: z.string().min(1).max(60),
  rate: z.int().min(0).max(10000),
  region: z.string().min(1).max(60).nullable(),
  archived: z.boolean(),
  createdAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  updatedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
});

export type TaxRateRow = z.infer<typeof taxRateRow>;

export const customerCreate = z.strictObject({
  name: z.string().min(1).max(120),
  email: z
    .string()
    .min(3)
    .max(254)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
  contact: z.string().min(1).max(80).nullable().optional(),
  phone: z.string().min(3).max(40).nullable().optional(),
  address: z.string().min(1).max(300).nullable().optional(),
  taxNumber: z.string().min(2).max(40).nullable().optional(),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/),
  terms: z.int().min(0).max(120).optional(),
  taxRate: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable()
    .optional(),
  notes: z.string().min(1).max(1000).nullable().optional(),
  archived: z.boolean().optional(),
});

export const customerUpdate = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  name: z.string().min(1).max(120).optional(),
  email: z
    .string()
    .min(3)
    .max(254)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)
    .optional(),
  contact: z.string().min(1).max(80).nullable().optional(),
  phone: z.string().min(3).max(40).nullable().optional(),
  address: z.string().min(1).max(300).nullable().optional(),
  taxNumber: z.string().min(2).max(40).nullable().optional(),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/)
    .optional(),
  terms: z.int().min(0).max(120).optional(),
  taxRate: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable()
    .optional(),
  notes: z.string().min(1).max(1000).nullable().optional(),
  archived: z.boolean().optional(),
});

export const customerRow = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  name: z.string().min(1).max(120),
  email: z
    .string()
    .min(3)
    .max(254)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
  contact: z.string().min(1).max(80).nullable(),
  phone: z.string().min(3).max(40).nullable(),
  address: z.string().min(1).max(300).nullable(),
  taxNumber: z.string().min(2).max(40).nullable(),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/),
  terms: z.int().min(0).max(120),
  taxRate: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable(),
  notes: z.string().min(1).max(1000).nullable(),
  archived: z.boolean(),
  createdAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  updatedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
});

export type CustomerRow = z.infer<typeof customerRow>;

export const paymentCreate = z.strictObject({
  customer: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  amount: z.int().min(1).max(1000000000),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/),
  method: z.enum(["bankTransfer", "card", "cash", "check", "other"]).optional(),
  receivedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  reference: z.string().min(1).max(80).nullable().optional(),
});

export const paymentUpdate = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  customer: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .optional(),
  amount: z.int().min(1).max(1000000000).optional(),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/)
    .optional(),
  method: z.enum(["bankTransfer", "card", "cash", "check", "other"]).optional(),
  receivedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .optional(),
  reference: z.string().min(1).max(80).nullable().optional(),
});

export const paymentRow = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  customer: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  amount: z.int().min(1).max(1000000000),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/),
  method: z.enum(["bankTransfer", "card", "cash", "check", "other"]),
  receivedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  reference: z.string().min(1).max(80).nullable(),
  createdAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  updatedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
});

export type PaymentRow = z.infer<typeof paymentRow>;

export const postingCreate = z.strictObject({
  entry: z.string().min(1).max(120),
  account: z.enum(["receivables", "revenue", "discounts", "salesTax", "lateFees", "cash"]),
  debit: z.int().min(0).max(1000000000).optional(),
  credit: z.int().min(0).max(1000000000).optional(),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/),
  memo: z.string().min(1).max(200),
  document: z.string().min(1).max(40),
  customer: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable()
    .optional(),
  postedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
});

export const postingUpdate = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  entry: z.string().min(1).max(120).optional(),
  account: z
    .enum(["receivables", "revenue", "discounts", "salesTax", "lateFees", "cash"])
    .optional(),
  debit: z.int().min(0).max(1000000000).optional(),
  credit: z.int().min(0).max(1000000000).optional(),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/)
    .optional(),
  memo: z.string().min(1).max(200).optional(),
  document: z.string().min(1).max(40).optional(),
  customer: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable()
    .optional(),
  postedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .optional(),
});

export const postingRow = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  entry: z.string().min(1).max(120),
  account: z.enum(["receivables", "revenue", "discounts", "salesTax", "lateFees", "cash"]),
  debit: z.int().min(0).max(1000000000),
  credit: z.int().min(0).max(1000000000),
  currency: z
    .string()
    .min(3)
    .max(3)
    .regex(/^[A-Z]{3}$/),
  memo: z.string().min(1).max(200),
  document: z.string().min(1).max(40),
  customer: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable(),
  postedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  createdAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  updatedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
});

export type PostingRow = z.infer<typeof postingRow>;
