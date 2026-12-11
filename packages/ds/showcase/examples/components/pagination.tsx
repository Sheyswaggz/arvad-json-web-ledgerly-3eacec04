import { Pagination, paginationOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Search results",
    render: () => (
      <>
        {paginationOptions.labels.map((l) => (
          <Pagination
            key={l}
            labels={l}
            page={5}
            pageCount={24}
            hrefFor={(p) => `#results-page-${p}`}
            dsStates={{ 6: "hovered", 24: "focusVisible" }}
          />
        ))}
      </>
    ),
  },
  {
    name: "First and last page",
    render: () => (
      <>
        <Pagination page={1} pageCount={4} hrefFor={(p) => `#reviews-${p}`} />
        <Pagination page={4} pageCount={4} hrefFor={(p) => `#reviews-${p}`} />
      </>
    ),
  },
] satisfies Example[];
