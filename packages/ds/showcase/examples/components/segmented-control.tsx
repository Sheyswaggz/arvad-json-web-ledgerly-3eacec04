import { useState } from "react";
import { CalendarIcon, GridIcon, ListIcon } from "../../../src/icons/index.js";
import { SegmentedControl, Stack, Text } from "../../../src/index.js";
import type { Example } from "../../types.js";

function Views() {
  const [view, setView] = useState("table");
  return (
    <Stack gap="sm">
      <SegmentedControl
        aria-label="View"
        value={view}
        onChange={setView}
        options={[
          { id: "table", label: "Table", icon: <ListIcon /> },
          { id: "board", label: "Board", icon: <GridIcon /> },
          { id: "calendar", label: "Calendar", icon: <CalendarIcon /> },
        ]}
      />
      <Text as="p" tone="secondary" aria-live="polite">{`Showing the ${view} view`}</Text>
    </Stack>
  );
}

export default [
  { name: "View switch", render: () => <Views /> },
  {
    name: "Text only, one disabled",
    render: () => (
      <SegmentedControl
        aria-label="Period"
        defaultValue="week"
        options={[
          { id: "day", label: "Day" },
          { id: "week", label: "Week" },
          { id: "month", label: "Month" },
          { id: "year", label: "Year", isDisabled: true },
        ]}
      />
    ),
  },
] satisfies Example[];
