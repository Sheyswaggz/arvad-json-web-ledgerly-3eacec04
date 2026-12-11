import { PauseIcon, SkipBackIcon, SkipForwardIcon } from "../../../src/icons/index.js";
import { ActionBar, Button, IconButton, Slider, Stack, Text, actionBarOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Configured",
    render: () => (
      <ActionBar summary="$49 per month">
        <Button emphasis="text">Save for later</Button>
        <Button>Enroll now</Button>
      </ActionBar>
    ),
  },
  {
    name: "Styles",
    render: () => (
      <div>
        {actionBarOptions.style.map((style) => (
          <ActionBar key={style} style={style} lead="count" summary="3 courses selected">
            <Button>Add to plan</Button>
          </ActionBar>
        ))}
      </div>
    ),
  },
  {
    name: "Arrangements",
    // A group of controls that heads the bar: at the end it leaves the page margin empty on a phone; filling the
    // bar, it starts where the page does.
    render: () => (
      <div>
        {actionBarOptions.arrange.map((arrange) => (
          <ActionBar key={arrange} arrange={arrange} label={`Player, ${arrange}`}>
            <Stack gap="xs" data-arranged-controls="">
              <Text role="body.sm" tone="secondary">
                Harbour lights, chapter 4
              </Text>
              <Stack direction="row" gap="xs" align="center" justify="center" wrap="wrap">
                <IconButton label="Previous">
                  <SkipBackIcon />
                </IconButton>
                <IconButton emphasis="filled" label="Pause">
                  <PauseIcon />
                </IconButton>
                <IconButton label="Next">
                  <SkipForwardIcon />
                </IconButton>
              </Stack>
              <Slider label="Position" minValue={0} maxValue={100} defaultValue={40} />
            </Stack>
          </ActionBar>
        ))}
      </div>
    ),
  },
] satisfies Example[];
