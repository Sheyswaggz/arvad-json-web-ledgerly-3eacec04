import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/icon-button.js";

const meta: Meta = { title: "Components/Icon Button", parameters: { docs: { description: { component: "Starts an action shown by an icon alone: close, more options, bookmark" } } } };
export default meta;
type Story = StoryObj;

export const Emphases: Story = { name: "Emphases", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };
export const Sizes: Story = { name: "Sizes", render: () => <>{examples[2].render()}</> };
