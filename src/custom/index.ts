// Operator code. The compiler writes this file only when src/custom/ has none, and never touches src/custom/
// again; what is added here appears in the app through the contract in src/shell/api/extensions.ts.
import { defineExtensions } from "../shell/api/client";

export const extensions = defineExtensions({});
