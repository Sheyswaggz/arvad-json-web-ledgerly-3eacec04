import {
  Button,
  Dialog,
  DialogTrigger,
  dialogOptions,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

const SIZES = {
  sm: {
    title: "Remove this course?",
    body: "It leaves your list. Your progress and grades stay saved.",
  },
  md: {
    title: "Share your certificate",
    body: "Add it to your profile so employers can verify it with one link.",
  },
  lg: {
    title: "Course syllabus",
    body: "Six modules, about 4 hours each. Graded quizzes close every module; the capstone is peer reviewed.",
  },
} as const;

export default [
  {
    name: "Sizes",
    render: () => (
      <>
        {dialogOptions.size.map((s) => (
          <Dialog
            key={s}
            frame="inline"
            size={s}
            title={SIZES[s].title}
            actions={
              <>
                <Button emphasis="text">Cancel</Button>
                <Button>Continue</Button>
              </>
            }
          >
            {SIZES[s].body}
          </Dialog>
        ))}
      </>
    ),
  },
  {
    name: "Alert",
    render: () => (
      <Dialog
        frame="inline"
        kind="alert"
        title="Leave without submitting?"
        actions={
          <>
            <Button emphasis="text">Keep working</Button>
            <Button emphasis="danger">Leave and discard</Button>
          </>
        }
      >
        Your answers to quiz 3 are not saved. You can retake the quiz tomorrow.
      </Dialog>
    ),
  },
  {
    name: "Trigger",
    render: () => (
      <DialogTrigger>
        <Button emphasis="text">Open dialog</Button>
        <Dialog
          title="Rename your learning plan"
          actions={(close) => <Button onPress={close}>Save</Button>}
        >
          Names help you tell plans apart on your dashboard.
        </Dialog>
      </DialogTrigger>
    ),
  },
] satisfies Example[];
