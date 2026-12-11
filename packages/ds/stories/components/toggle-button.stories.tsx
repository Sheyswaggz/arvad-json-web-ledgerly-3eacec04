import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/toggle-button.js";

const meta: Meta = { title: "Components/Toggle Button", parameters: { docs: { description: { component: "Turns one option on or off and shows which it is: Follow, Save for later, Bold" } } } };
export default meta;
type Story = StoryObj;

export const Selection: Story = { name: "Selection", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };
export const Sizes: Story = { name: "Sizes", render: () => <>{examples[2].render()}</> };
