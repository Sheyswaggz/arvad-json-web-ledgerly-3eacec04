import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/badge.js";

const meta: Meta = { title: "Components/Badge", parameters: { docs: { description: { component: "A count, a short status label or a dot that annotates another element" } } } };
export default meta;
type Story = StoryObj;

export const Counts: Story = { name: "Counts", render: () => <>{examples[0].render()}</> };
export const LabelsAndDots: Story = { name: "Labels and dots", render: () => <>{examples[1].render()}</> };
