import { useState } from "react";
import { RatingInput, Stack, Text } from "../../../src/index.js";
import type { Example } from "../../types.js";

function Visit() {
  const [score, setScore] = useState(4);
  return (
    <Stack gap="sm">
      <RatingInput label="Rate the visit" value={score} onChange={setScore} />
      <Text as="p" tone="secondary" aria-live="polite">{`${score} of 5`}</Text>
    </Stack>
  );
}

export default [
  { name: "Score", render: () => <Visit /> },
  {
    name: "Unrated and disabled",
    render: () => (
      <div className="showcase-row">
        <RatingInput label="Rate the engineer" />
        <RatingInput label="Rated last week" defaultValue={3} isDisabled />
      </div>
    ),
  },
] satisfies Example[];
