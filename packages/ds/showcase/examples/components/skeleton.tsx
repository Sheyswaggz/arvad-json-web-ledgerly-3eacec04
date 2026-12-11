import { Skeleton, skeletonOptions, Stack, Text } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Shapes",
    render: () => (
      <div className="showcase-stack">
        {skeletonOptions.shape
          .filter((s) => s !== "text" && s !== "fill")
          .map((s) => (
            <Skeleton key={s} shape={s} />
          ))}
      </div>
    ),
  },
  {
    name: "Lines in a type role, beside the text they stand for",
    render: () => (
      <div className="showcase-stack">
        {(["headline.lg", "title.md", "body.md", "label.md"] as const).map(
          (role) => (
            <div key={role} className="showcase-row">
              <Text role={role}>Quarterly revenue</Text>
              <Skeleton role={role} lines={1} />
            </div>
          ),
        )}
      </div>
    ),
  },
  {
    name: "Line widths",
    render: () => (
      <Stack gap="sm">
        {(["full", "long", "half", "short"] as const).map((w) => (
          <Skeleton key={w} lines={1} width={w} />
        ))}
      </Stack>
    ),
  },
  {
    name: "A loading course card",
    render: () => (
      <div
        className="showcase-stack"
        role="group"
        aria-busy="true"
        aria-label="Loading course"
      >
        <Skeleton shape="block" />
        <div className="showcase-row">
          <Skeleton shape="circle" />
          <Skeleton shape="text" lines={2} />
        </div>
        <Skeleton shape="text" lines={3} />
        <Skeleton shape="button" />
      </div>
    ),
  },
] satisfies Example[];
