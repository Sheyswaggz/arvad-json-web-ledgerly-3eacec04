import type { ReactNode } from "react";

/** One showcase example: a name and what it renders. */
export interface Example {
  name: string;
  render: () => ReactNode;
  /** Render once on the page surface only (page-level compositions and templates). */
  pageLevel?: boolean;
}
