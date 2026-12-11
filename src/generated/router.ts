// Generated from the app definition; regenerate instead of editing.
import { accountingRouter } from "./api/accounting";
import { invoicesRouter } from "./api/invoices";
import { reportsRouter } from "./api/reports";
import { customRouter } from "../custom/server";
import { shellRouter } from "../shell/server/router";

export const appRouter = {
  accounting: accountingRouter,
  custom: customRouter,
  invoices: invoicesRouter,
  reports: reportsRouter,
  shell: shellRouter,
};
export type AppRouter = typeof appRouter;
