import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/number-field.js";

const meta: Meta = { title: "Components/Number Field", parameters: { docs: { description: { component: "Takes a number with steppers: seats, hours per week, a price" } } } };
export default meta;
type Story = StoryObj;

export const Formats: Story = { name: "Formats", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };
