// Generated from the catalogue's entity definitions; regenerate instead of editing.
import { z } from "zod";

export const reportCreate = z.strictObject({
  name: z.string().min(1).max(80),
  description: z.string().min(1).max(280).nullable().optional(),
  source: z.string().min(3).max(80),
  measure: z.string().min(1).max(40),
  groupBy: z.string().min(1).max(40),
  bucket: z.enum(["day", "week", "month", "quarter", "year"]).optional(),
  splitBy: z.string().min(1).max(40).nullable().optional(),
  filters: z.array(z.string().min(1).max(120)).max(12),
  range: z
    .enum(["all", "last7", "last30", "last90", "last365", "thisMonth", "thisQuarter", "thisYear"])
    .optional(),
  rangeOn: z.string().min(1).max(40).nullable().optional(),
  chart: z.enum(["bar", "line", "table"]).optional(),
  sort: z.enum(["natural", "valueDesc", "valueAsc"]).optional(),
  pinned: z.boolean().optional(),
  result: z.string().min(1).max(120000).nullable().optional(),
});

export const reportUpdate = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  name: z.string().min(1).max(80).optional(),
  description: z.string().min(1).max(280).nullable().optional(),
  source: z.string().min(3).max(80).optional(),
  measure: z.string().min(1).max(40).optional(),
  groupBy: z.string().min(1).max(40).optional(),
  bucket: z.enum(["day", "week", "month", "quarter", "year"]).optional(),
  splitBy: z.string().min(1).max(40).nullable().optional(),
  filters: z.array(z.string().min(1).max(120)).max(12).optional(),
  range: z
    .enum(["all", "last7", "last30", "last90", "last365", "thisMonth", "thisQuarter", "thisYear"])
    .optional(),
  rangeOn: z.string().min(1).max(40).nullable().optional(),
  chart: z.enum(["bar", "line", "table"]).optional(),
  sort: z.enum(["natural", "valueDesc", "valueAsc"]).optional(),
  pinned: z.boolean().optional(),
  result: z.string().min(1).max(120000).nullable().optional(),
});

export const reportRow = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  name: z.string().min(1).max(80),
  description: z.string().min(1).max(280).nullable(),
  source: z.string().min(3).max(80),
  measure: z.string().min(1).max(40),
  groupBy: z.string().min(1).max(40),
  bucket: z.enum(["day", "week", "month", "quarter", "year"]),
  splitBy: z.string().min(1).max(40).nullable(),
  filters: z.array(z.string().min(1).max(120)).max(12),
  range: z.enum([
    "all",
    "last7",
    "last30",
    "last90",
    "last365",
    "thisMonth",
    "thisQuarter",
    "thisYear",
  ]),
  rangeOn: z.string().min(1).max(40).nullable(),
  chart: z.enum(["bar", "line", "table"]),
  sort: z.enum(["natural", "valueDesc", "valueAsc"]),
  pinned: z.boolean(),
  author: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .nullable(),
  result: z.string().min(1).max(120000).nullable(),
  createdAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
  updatedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/),
});

export type ReportRow = z.infer<typeof reportRow>;

export const scheduleCreate = z.strictObject({
  report: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  frequency: z.enum(["daily", "weekly", "monthly"]).optional(),
  weekday: z.int().min(0).max(6).optional(),
  monthDay: z.int().min(1).max(28).optional(),
  hour: z.int().min(0).max(23).optional(),
  recipients: z.array(z.string().min(1).max(64)).max(10),
  status: z.enum(["active", "paused"]).optional(),
  lastSentAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable()
    .optional(),
});

export const scheduleUpdate = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  report: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}$/)
    .optional(),
  frequency: z.enum(["daily", "weekly", "monthly"]).optional(),
  weekday: z.int().min(0).max(6).optional(),
  monthDay: z.int().min(1).max(28).optional(),
  hour: z.int().min(0).max(23).optional(),
  recipients: z.array(z.string().min(1).max(64)).max(10).optional(),
  status: z.enum(["active", "paused"]).optional(),
  lastSentAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/)
    .nullable()
    .optional(),
});

export const scheduleRow = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  report: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  frequency: z.enum(["daily", "weekly", "monthly"]),
  weekday: z.int().min(0).max(6),
  monthDay: z.int().min(1).max(28),
  hour: z.int().min(0).max(23),
  recipients: z.array(z.string().min(1).max(64)).max(10),
  status: z.enum(["active", "paused"]),
  lastSentAt: z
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

export type ScheduleRow = z.infer<typeof scheduleRow>;
