import {
  LoadingIndicator,
  loadingIndicatorOptions,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

const LABELS = {
  sm: "Saving",
  md: "Loading your courses",
  lg: "Preparing your certificate",
} as const;

export default [
  {
    name: "Sizes",
    render: () => (
      <div className="showcase-row">
        {loadingIndicatorOptions.size.map((s) => (
          <LoadingIndicator key={s} size={s} label={LABELS[s]} />
        ))}
      </div>
    ),
  },
  {
    name: "Layouts",
    render: () => (
      <div className="showcase-row">
        {loadingIndicatorOptions.layout.map((l) => (
          <LoadingIndicator
            key={l}
            layout={l}
            label="Loading recommendations"
          />
        ))}
        <LoadingIndicator size="sm" label="Loading" hideLabel />
      </div>
    ),
  },
] satisfies Example[];
