import { BookmarkIcon, SearchIcon } from "../../../src/icons/index.js";
import { Button, EmptyState, emptyStateOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Sizes",
    render: () => (
      <div className="showcase-row">
        {emptyStateOptions.size.map((s) => (
          <EmptyState
            key={s}
            size={s}
            icon={<BookmarkIcon />}
            title="No saved courses yet"
            actions={<Button>Browse courses</Button>}
          >
            Save a course from its page to find it here later.
          </EmptyState>
        ))}
      </div>
    ),
  },
  {
    name: "No results",
    render: () => (
      <EmptyState
        icon={<SearchIcon />}
        title="No courses match “quantum cooking”"
        headingLevel={3}
        actions={
          <>
            <Button emphasis="text">Clear filters</Button>
            <Button>Search all subjects</Button>
          </>
        }
      >
        Check the spelling or try a broader term, such as “physics”.
      </EmptyState>
    ),
  },
] satisfies Example[];
