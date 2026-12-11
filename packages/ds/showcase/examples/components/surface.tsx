import { Surface, Text, surfaceOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Surfaces",
    render: () => (
      <div className="showcase-row">
        {surfaceOptions.surface.map((s) => (
          <Surface key={s} surface={s} padding="md" corner="card">
            <Text as="div" role="title.sm">{`${s} surface`}</Text>
            <Text as="div" role="body.sm" tone="secondary">
              Join 2 million learners
            </Text>
          </Surface>
        ))}
      </div>
    ),
  },
  {
    name: "Padding and corners",
    render: () => (
      <div className="showcase-row">
        {surfaceOptions.padding.map((p) => (
          <Surface key={p} surface="sunken" padding={p} corner="card">
            <Text role="label.md">{`padding ${p}`}</Text>
          </Surface>
        ))}
        {surfaceOptions.corner.map((c) => (
          <Surface key={c} surface="inverse" padding="md" corner={c}>
            <Text role="label.md">{`corner ${c}`}</Text>
          </Surface>
        ))}
      </div>
    ),
  },
] satisfies Example[];
