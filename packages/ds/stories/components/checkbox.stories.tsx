import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/checkbox.js";

const meta: Meta = { title: "Components/Checkbox", parameters: { docs: { description: { component: "Turns one option on or off, alone or as one of several independent choices" } } } };
export default meta;
type Story = StoryObj;

export const Choices: Story = { name: "Choices", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };
