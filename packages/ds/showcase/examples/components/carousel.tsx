import { Carousel, Heading, Stack, Text } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STEPS = [
  ["Before", "The old units, with water damage under the sink."],
  ["Stripped back", "Units removed, pipework rerouted to the new island."],
  ["Finished", "New units fitted, the floor sealed, the tap tested."],
] as const;

export default [
  {
    name: "Project stages",
    render: () => (
      <Carousel aria-label="Kitchen refit, stage by stage">
        {STEPS.map(([title, body]) => (
          <Stack key={title} gap="xs">
            <Heading level={3} role="title.md">
              {title}
            </Heading>
            <Text as="p">{body}</Text>
          </Stack>
        ))}
      </Carousel>
    ),
  },
] satisfies Example[];
