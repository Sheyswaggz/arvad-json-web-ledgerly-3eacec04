import { Button, Drawer, drawerOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const COPY = {
  end: {
    title: "Filters",
    body: "Level: Beginner, Intermediate. Duration: under 4 weeks. Language: English, Spanish.",
    action: "Show 128 courses",
  },
  start: {
    title: "Browse subjects",
    body: "Data science, Business, Computer science, Health, Arts and humanities, Language learning.",
    action: "View all subjects",
  },
} as const;

export default [
  {
    name: "Sides",
    render: () => (
      <>
        {drawerOptions.side.map((side) => (
          <Drawer
            key={side}
            frame="inline"
            side={side}
            title={COPY[side].title}
            actions={
              <>
                <Button emphasis="text">Reset</Button>
                <Button>{COPY[side].action}</Button>
              </>
            }
          >
            {COPY[side].body}
          </Drawer>
        ))}
      </>
    ),
  },
] satisfies Example[];
