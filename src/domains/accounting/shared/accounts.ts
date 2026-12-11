// The fixed chart of accounts every journal entry posts to, in the order statements list them.
export const ACCOUNTS = [
  "receivables",
  "revenue",
  "discounts",
  "salesTax",
  "lateFees",
  "cash",
] as const;
export type Account = (typeof ACCOUNTS)[number];
