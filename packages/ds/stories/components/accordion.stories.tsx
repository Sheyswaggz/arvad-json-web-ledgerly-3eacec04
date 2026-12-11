import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/accordion.js";

const meta: Meta = { title: "Components/Accordion", parameters: { docs: { description: { component: "A stack of sections where each shows and hides its content under a heading" } } } };
export default meta;
type Story = StoryObj;

export const Appearances: Story = { name: "Appearances", render: () => <>{examples[0].render()}</> };
export const StatesAndMultipleExpanded: Story = { name: "States and multiple expanded", render: () => <>{examples[1].render()}</> };
