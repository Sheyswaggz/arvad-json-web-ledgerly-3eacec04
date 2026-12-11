import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/container.js";

const meta: Meta = { title: "Components/Container", parameters: { docs: { description: { component: "Holds page content inside the page margins" } } } };
export default meta;
type Story = StoryObj;

export const Widths: Story = { name: "Widths", render: () => <>{examples[0].render()}</> };
export const MarginsAndSpacing: Story = { name: "Margins and spacing", render: () => <>{examples[1].render()}</> };
