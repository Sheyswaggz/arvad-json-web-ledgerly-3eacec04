import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/stack.js";

const meta: Meta = { title: "Components/Stack", parameters: { docs: { description: { component: "Lays children out in a row or a column with a token gap" } } } };
export default meta;
type Story = StoryObj;

export const GapscolumnAndRow: Story = { name: "Gaps (column and row)", render: () => <>{examples[0].render()}</> };
export const RowsJustify: Story = { name: "Rows: justify", render: () => <>{examples[1].render()}</> };
export const RowsAlignAndWrap: Story = { name: "Rows: align and wrap", render: () => <>{examples[2].render()}</> };
