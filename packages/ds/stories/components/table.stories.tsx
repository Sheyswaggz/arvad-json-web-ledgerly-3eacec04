import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/table.js";

const meta: Meta = { title: "Components/Table", parameters: { docs: { description: { component: "Rows of records in columns, with sorting, row selection and a sticky header" } } } };
export default meta;
type Story = StoryObj;

export const DataGrid10000RowsColumnMenusResizing: Story = { name: "Data grid: 10,000 rows, column menus, resizing", render: () => <>{examples[0].render()}</> };
export const SortableSelectablesecondRowHovered: Story = { name: "Sortable, selectable (second row hovered)", render: () => <>{examples[1].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[2].render()}</> };
export const OverflowOptionsAllSelected: Story = { name: "Overflow options, all selected", render: () => <>{examples[3].render()}</> };
