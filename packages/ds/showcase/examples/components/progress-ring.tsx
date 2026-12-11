import { ProgressRing, progressRingOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Sizes and tones",
    render: () => (
      <div className="showcase-stack">
        <div className="showcase-row">
          {progressRingOptions.size.map((s, i) => (
            <ProgressRing key={s} size={s} aria-label="Course progress" value={[25, 62, 88][i % 3]} />
          ))}
          <ProgressRing aria-label="Loading recommendations" isIndeterminate />
        </div>
        <div className="showcase-row">
          {progressRingOptions.tone.map((t, i) => (
            <ProgressRing key={t} tone={t} size="lg" aria-label={`${t} goal`} value={[40, 100, 75, 15][i % 4]} />
          ))}
        </div>
      </div>
    ),
  },
] satisfies Example[];
