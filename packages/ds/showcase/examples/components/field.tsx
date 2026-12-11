import { parseDate } from "@internationalized/date";
import { FilterIcon } from "../../../src/icons/index.js";
import {
  Button,
  ComboBox,
  DatePicker,
  IconButton,
  SearchField,
  SegmentedControl,
  Select,
  SelectItem,
  Stack,
  TextField,
  ToggleButton,
  fieldOptions,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

const SIZES = ["sm", "md", "lg"] as const;

/** A filter row at one size: every control's box is control.<size> tall, and the boxes share a bottom edge. */
function ControlRow({ size }: { size: (typeof SIZES)[number] }) {
  return (
    <Stack direction="row" align="end" gap="sm" wrap="wrap" data-proof-row={size}>
      <SearchField size={size} label="Search deals" placeholder="Name or company" />
      <Select size={size} label="Pipeline" defaultValue="new">
        <SelectItem id="new">New business</SelectItem>
        <SelectItem id="renewals">Renewals</SelectItem>
      </Select>
      <ComboBox size={size} label="Owner" defaultInputValue="Everyone">
        <SelectItem id="everyone">Everyone</SelectItem>
        <SelectItem id="me">Only mine</SelectItem>
      </ComboBox>
      <DatePicker size={size} label="Closes by" defaultValue={parseDate("2027-03-31")} />
      <SegmentedControl
        size={size}
        aria-label="View"
        defaultValue="board"
        options={[
          { id: "board", label: "Board" },
          { id: "table", label: "Table" },
        ]}
      />
      <ToggleButton size={size} icon={<FilterIcon />}>
        Mine
      </ToggleButton>
      <IconButton size={size} label="More filters">
        <FilterIcon />
      </IconButton>
      <Button size={size}>New deal</Button>
    </Stack>
  );
}

export default [
  {
    name: "One height per row of controls",
    render: () => (
      <Stack gap="lg">
        {SIZES.map((size) => (
          <ControlRow key={size} size={size} />
        ))}
      </Stack>
    ),
  },
  {
    name: "Anatomy",
    render: () => (
      <div className="showcase-stack">
        {fieldOptions.appearance.map((appearance) => (
          <TextField
            key={appearance}
            appearance={appearance}
            label="Card number"
            isRequired
            necessityIndicator="label"
            placeholder="1234 5678 9012 3456"
            description="The 16 digits on the front of your card"
          />
        ))}
        <TextField label="Card number" isRequired defaultValue="4242 4242 4242" isInvalid errorMessage="Enter all 16 digits of the card number." />
      </div>
    ),
  },
] satisfies Example[];
