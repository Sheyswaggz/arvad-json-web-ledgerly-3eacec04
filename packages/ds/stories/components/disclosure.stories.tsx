import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/disclosure.js";

const meta: Meta = { title: "Components/Disclosure", parameters: { docs: { description: { component: "Shows and hides one section of content under a heading" } } } };
export default meta;
type Story = StoryObj;

export const Appearances: Story = { name: "Appearances", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };
