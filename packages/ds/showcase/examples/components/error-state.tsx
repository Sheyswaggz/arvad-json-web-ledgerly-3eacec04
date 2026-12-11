import { RefreshIcon } from "../../../src/icons/index.js";
import { Button, ErrorState, errorStateOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Kinds",
    render: () => (
      <div className="showcase-row">
        <ErrorState
          kind="error"
          detail="Error ID 7F3A-21"
          actions={<Button leadingIcon={<RefreshIcon />}>Try again</Button>}
        >
          We couldn't load your grades. Your work is saved.
        </ErrorState>
        <ErrorState
          kind="offline"
          actions={<Button emphasis="text">Retry</Button>}
        />
        <ErrorState
          kind="forbidden"
          actions={<Button>Request access</Button>}
        />
      </div>
    ),
  },
  {
    name: "Sizes",
    render: () => (
      <div className="showcase-row">
        {errorStateOptions.size.map((s) => (
          <ErrorState
            key={s}
            size={s}
            kind="notFound"
            headingLevel={3}
            actions={<Button>Go to my learning</Button>}
          />
        ))}
      </div>
    ),
  },
] satisfies Example[];
