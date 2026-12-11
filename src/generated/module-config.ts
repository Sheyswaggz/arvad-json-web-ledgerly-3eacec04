// Generated from the app definition; regenerate instead of editing.

/** Each present module's config as the definition sets it, after the module's config schema parsed it. */
export interface ModuleConfig {
  /** invoices configuration: document numbering and the tax word the country's invoices use; currency, terms, reminders and late fees are workspace settings */
  readonly invoices: {
    readonly invoicePrefix: string;
    readonly estimatePrefix: string;
    readonly creditPrefix: string;
    readonly firstNumber: number;
    readonly taxLabel: "tax" | "vat" | "gst" | "salesTax";
  };
}

export const MODULE_CONFIG: ModuleConfig = {
  invoices: {
    invoicePrefix: "INV",
    estimatePrefix: "EST",
    creditPrefix: "CN",
    firstNumber: 1001,
    taxLabel: "tax",
  },
};
