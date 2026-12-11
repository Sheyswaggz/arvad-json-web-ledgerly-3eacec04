import { Divider, Text, dividerOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Emphasis and inset",
    render: () => (
      <div className="showcase-stack">
        {dividerOptions.emphasis.map((e) =>
          dividerOptions.inset.map((i) => (
            <div key={`${e}-${i}`} className="showcase-stack">
              <Text role="label.md" tone="secondary">{`${e}, inset ${i}`}</Text>
              <Divider emphasis={e} inset={i} />
            </div>
          )),
        )}
      </div>
    ),
  },
  {
    name: "Vertical",
    render: () => (
      <div className="showcase-row">
        <Text role="label.md">4.8 rating</Text>
        <Divider orientation="vertical" decorative />
        <Text role="label.md">12,430 learners</Text>
        <Divider orientation="vertical" emphasis="default" decorative />
        <Text role="label.md">6 weeks</Text>
      </div>
    ),
  },
] satisfies Example[];
