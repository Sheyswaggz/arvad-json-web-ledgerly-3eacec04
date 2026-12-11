import { Button, DialogTrigger, Popover } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Content",
    render: () => (
      <div className="showcase-row">
        <Popover frame="inline" title="How grades work">
          Quizzes count for 40% and the final project for 60%. You need 70% to
          pass.
        </Popover>
        <Popover
          frame="inline"
          title="Price breakdown"
          actions={<Button size="sm">Got it</Button>}
        >
          Annual plan $399, tax $31.92. Renews on 14 March 2027.
        </Popover>
      </div>
    ),
  },
  {
    name: "Trigger",
    render: () => (
      <DialogTrigger>
        <Button emphasis="text">What's included?</Button>
        <Popover title="The Pro plan includes">
          7,000+ courses, guided projects and professional certificates.
        </Popover>
      </DialogTrigger>
    ),
  },
] satisfies Example[];
