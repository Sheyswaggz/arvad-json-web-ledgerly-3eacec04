import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/grid.js";

const meta: Meta = { title: "Components/Grid", parameters: { docs: { description: { component: "Lays children out in equal columns with a token gap" } } } };
export default meta;
type Story = StoryObj;

export const Columns: Story = { name: "Columns", render: () => <>{examples[0].render()}</> };
export const Gaps: Story = { name: "Gaps", render: () => <>{examples[1].render()}</> };
