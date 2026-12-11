import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/split-button.js";

const meta: Meta = { title: "Components/Split Button", parameters: { docs: { description: { component: "A main action beside a menu of related actions" } } } };
export default meta;
type Story = StoryObj;

export const SendWithOptions: Story = { name: "Send with options", render: () => <>{examples[0].render()}</> };
export const Disabled: Story = { name: "Disabled", render: () => <>{examples[1].render()}</> };
