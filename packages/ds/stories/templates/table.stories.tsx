import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/templates/table.js";

const meta: Meta = { title: "Templates/Table" };
export default meta;
type Story = StoryObj;

export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[0].render()}</> };
export const SortableTwoRowsSelected: Story = { name: "Sortable, two rows selected", render: () => <>{examples[1].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[2].render()}</> };
export const Empty: Story = { name: "Empty", render: () => <>{examples[3].render()}</> };
export const Error: Story = { name: "Error", render: () => <>{examples[4].render()}</> };
