import { Badge, Text, badgeOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Counts",
    render: () => (
      <div className="showcase-stack">
        {badgeOptions.emphasis.map((e) => (
          <div key={e} className="showcase-row">
            <Text role="label.md" tone="secondary">{e}</Text>
            {badgeOptions.tone.map((t, i) => (
              <Badge key={t} tone={t} emphasis={e} count={[3, 12, 128, 7, 1, 42][i % 6]} label={`${[3, 12, 128, 7, 1, 42][i % 6]} ${t} notifications`} />
            ))}
          </div>
        ))}
      </div>
    ),
  },
  {
    name: "Labels and dots",
    render: () => (
      <div className="showcase-stack">
        {badgeOptions.emphasis.map((e) => (
          <div key={e} className="showcase-row">
            {badgeOptions.tone.map((t, i) => (
              <Badge key={t} kind="label" tone={t} emphasis={e}>
                {["Draft", "New", "Overdue", "Completed", "Due soon", "Beta"][i % 6]}
              </Badge>
            ))}
          </div>
        ))}
        <div className="showcase-row">
          {badgeOptions.tone.map((t) => (
            <Badge key={t} kind="dot" tone={t} label={`${t} status`} />
          ))}
          <Text role="body.sm">Course discussion</Text>
          <Badge kind="dot" tone="primary" label="New replies" />
        </div>
      </div>
    ),
  },
] satisfies Example[];
