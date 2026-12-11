import { Box, Stack, Text, boxOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Borders and backgrounds",
    render: () => (
      <div className="showcase-row">
        {boxOptions.border.map((border) =>
          boxOptions.background.map((background) => (
            <Box key={`${border}-${background}`} padding="md" corner="card" border={border} background={background}>
              <Stack gap="xs">
                <Text as="p" role="label.lg">{`Border ${border}, background ${background}`}</Text>
                <Text as="p" tone="secondary">
                  Delivery window: 9:00 to 11:00
                </Text>
              </Stack>
            </Box>
          )),
        )}
      </div>
    ),
  },
  {
    name: "Padding",
    render: () => (
      <div className="showcase-row">
        {boxOptions.padding.map((padding) => (
          <Box key={padding} padding={padding} border="subtle" corner="control">
            <Text as="p">{`Padding ${padding}`}</Text>
          </Box>
        ))}
      </div>
    ),
  },
] satisfies Example[];
