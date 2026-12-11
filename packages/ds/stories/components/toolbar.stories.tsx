import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/toolbar.js";

const meta: Meta = { title: "Components/Toolbar", parameters: { docs: { description: { component: "The controls for one thing (an editor, a selection), reached with one Tab and arrow keys" } } } };
export default meta;
type Story = StoryObj;

export const TextFormatting: Story = { name: "Text formatting", render: () => <>{examples[0].render()}</> };
export const Vertical: Story = { name: "Vertical", render: () => <>{examples[1].render()}</> };
