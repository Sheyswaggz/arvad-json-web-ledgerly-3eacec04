// Generated from the app definition; regenerate instead of editing.
import { api, defineEntity } from "../../shell/server/api";
import * as schema from "../../server/db/schema";
import * as s from "../schemas/accounting";

const taxRateEntity = defineEntity({
  name: "accounting.taxRate",
  table: schema.accountingTaxRate,
  owner: "workspace",
  columns: { name: "name", rate: "rate", region: "region", archived: "archived" },
  kinds: { name: "text", rate: "integer", region: "text", archived: "boolean" },
  defaults: { archived: false },
  search: ["name", "region"],
  persons: [],
  refs: [],
  files: {},
  richText: {},
  sortable: [],
  ranks: {},
  actors: [],
});
const customerEntity = defineEntity({
  name: "accounting.customer",
  table: schema.accountingCustomer,
  owner: "workspace",
  columns: {
    name: "name",
    email: "email",
    contact: "contact",
    phone: "phone",
    address: "address",
    taxNumber: "taxNumber",
    currency: "currency",
    terms: "terms",
    taxRate: "taxRateId",
    notes: "notes",
    archived: "archived",
  },
  kinds: {
    name: "text",
    email: "text",
    contact: "text",
    phone: "text",
    address: "text",
    taxNumber: "text",
    currency: "text",
    terms: "integer",
    taxRate: "ref",
    notes: "text",
    archived: "boolean",
  },
  defaults: { terms: 30, archived: false },
  search: ["name", "email", "contact"],
  persons: [],
  refs: ["taxRate"],
  files: {},
  richText: {},
  sortable: [],
  ranks: {},
  actors: [],
});
const paymentEntity = defineEntity({
  name: "accounting.payment",
  table: schema.accountingPayment,
  owner: "workspace",
  columns: {
    customer: "customerId",
    amount: "amount",
    currency: "currency",
    method: "method",
    receivedAt: "receivedAt",
    reference: "reference",
  },
  kinds: {
    customer: "ref",
    amount: "integer",
    currency: "text",
    method: "enum",
    receivedAt: "datetime",
    reference: "text",
  },
  defaults: { method: "bankTransfer" },
  search: ["reference"],
  persons: [],
  refs: ["customer"],
  files: {},
  richText: {},
  sortable: [],
  ranks: {},
  actors: [],
});
const postingEntity = defineEntity({
  name: "accounting.posting",
  table: schema.accountingPosting,
  owner: "workspace",
  columns: {
    entry: "entry",
    account: "account",
    debit: "debit",
    credit: "credit",
    currency: "currency",
    memo: "memo",
    document: "document",
    customer: "customerId",
    postedAt: "postedAt",
  },
  kinds: {
    entry: "text",
    account: "enum",
    debit: "integer",
    credit: "integer",
    currency: "text",
    memo: "text",
    document: "text",
    customer: "ref",
    postedAt: "datetime",
  },
  defaults: { debit: 0, credit: 0 },
  search: ["document", "memo"],
  persons: [],
  refs: ["customer"],
  files: {},
  richText: {},
  sortable: [],
  ranks: {},
  actors: [],
});

export const accountingRouter = {
  customers: {
    create: api.create(
      {
        id: "accounting.customers.create",
        rate: "default",
        permission: "accounting.manage",
        input: s.customerCreate,
        output: s.customerRow,
      },
      customerEntity,
    ),
    get: api.get(
      {
        id: "accounting.customers.get",
        rate: "default",
        permission: "accounting.read",
        output: s.customerRow,
      },
      customerEntity,
    ),
    list: api.list(
      {
        id: "accounting.customers.list",
        rate: "default",
        permission: "accounting.read",
        output: s.customerRow,
      },
      customerEntity,
    ),
    update: api.update(
      {
        id: "accounting.customers.update",
        rate: "default",
        permission: "accounting.manage",
        input: s.customerUpdate,
        output: s.customerRow,
      },
      customerEntity,
    ),
  },
  payments: {
    create: api.create(
      {
        id: "accounting.payments.create",
        rate: "default",
        permission: "accounting.manage",
        input: s.paymentCreate,
        output: s.paymentRow,
      },
      paymentEntity,
    ),
    get: api.get(
      {
        id: "accounting.payments.get",
        rate: "default",
        permission: "accounting.read",
        output: s.paymentRow,
      },
      paymentEntity,
    ),
    list: api.list(
      {
        id: "accounting.payments.list",
        rate: "default",
        permission: "accounting.read",
        output: s.paymentRow,
      },
      paymentEntity,
    ),
  },
  postings: {
    list: api.list(
      {
        id: "accounting.postings.list",
        rate: "default",
        permission: "accounting.read",
        output: s.postingRow,
      },
      postingEntity,
    ),
  },
  sources: {
    customers: {
      count: api.aggregate(
        {
          id: "accounting.customers.count",
          rate: "default",
          permission: "accounting.read",
          op: "count",
          trend: { period: "week" },
        },
        customerEntity,
      ),
    },
  },
  taxRates: {
    create: api.create(
      {
        id: "accounting.taxRates.create",
        rate: "default",
        permission: "accounting.manage",
        input: s.taxRateCreate,
        output: s.taxRateRow,
      },
      taxRateEntity,
    ),
    get: api.get(
      {
        id: "accounting.taxRates.get",
        rate: "default",
        permission: "accounting.read",
        output: s.taxRateRow,
      },
      taxRateEntity,
    ),
    list: api.list(
      {
        id: "accounting.taxRates.list",
        rate: "default",
        permission: "accounting.read",
        output: s.taxRateRow,
      },
      taxRateEntity,
    ),
    update: api.update(
      {
        id: "accounting.taxRates.update",
        rate: "default",
        permission: "accounting.manage",
        input: s.taxRateUpdate,
        output: s.taxRateRow,
      },
      taxRateEntity,
    ),
  },
};
