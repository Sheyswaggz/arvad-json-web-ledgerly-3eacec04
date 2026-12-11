import { ProgressBar, progressBarOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Sizes and tones",
    render: () => (
      <div className="showcase-stack">
        {progressBarOptions.size.map((s, i) => (
          <ProgressBar key={s} size={s} label={`Week ${i + 2} of 6`} value={[33, 62, 88][i % 3]} />
        ))}
        {progressBarOptions.tone.map((t, i) => (
          <ProgressBar key={t} tone={t} label={["Course progress", "Weekly goal", "Assignment due in 2 days", "Overdue modules"][i % 4]} value={[45, 100, 70, 20][i % 4]} />
        ))}
      </div>
    ),
  },
  {
    name: "Indeterminate and unlabelled",
    render: () => (
      <div className="showcase-stack">
        <ProgressBar label="Uploading capstone.zip" isIndeterminate />
        <ProgressBar aria-label="Lesson progress" value={3} maxValue={8} showValue={false} size="sm" />
      </div>
    ),
  },
] satisfies Example[];
