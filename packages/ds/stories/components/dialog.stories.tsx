import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/dialog.js";

const meta: Meta = { title: "Components/Dialog", parameters: { docs: { description: { component: "A modal that asks for a decision or a short, focused task" } } } };
export default meta;
type Story = StoryObj;

export const Sizes: Story = { name: "Sizes", render: () => <>{examples[0].render()}</> };
export const Alert: Story = { name: "Alert", render: () => <>{examples[1].render()}</> };
export const Trigger: Story = { name: "Trigger", render: () => <>{examples[2].render()}</> };
