import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/radio-group.js";

const meta: Meta = { title: "Components/Radio Group", parameters: { docs: { description: { component: "Picks exactly one option from a short visible list: plan, delivery speed, answer" } } } };
export default meta;
type Story = StoryObj;

export const Plans: Story = { name: "Plans", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };
