import {
  ToastPreview,
  toastOptions,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

const MESSAGES = {
  neutral: { title: "Saved to your list" },
  info: {
    title: "Download started",
    description: "Lecture 4 will be ready offline in a minute.",
  },
  success: {
    title: "Enrolled in Data Analysis",
    description: "Your first lesson is ready.",
  },
  warning: {
    title: "Submitted after the deadline",
    description: "A 10% late penalty applies.",
  },
  danger: {
    title: "Couldn't save your notes",
    description: "Check your connection and try again.",
  },
} as const;

export default [
  {
    name: "Tones",
    render: () => (
      <div className="showcase-stack">
        {toastOptions.tone.map((tone) => (
          <ToastPreview key={tone} message={{ ...MESSAGES[tone], tone }} />
        ))}
      </div>
    ),
  },
  {
    name: "Undo",
    render: () => (
      <div className="showcase-stack">
        <ToastPreview
          message={{
            title: "Removed “Intro to Python” from your list",
            action: { label: "Undo", onAction: () => {} },
          }}
        />
      </div>
    ),
  },
] satisfies Example[];
