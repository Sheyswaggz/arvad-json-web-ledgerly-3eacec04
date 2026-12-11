import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/tag.js";

const meta: Meta = { title: "Components/Tag", parameters: { docs: { description: { component: "A group of compact tags for filters, chosen values and topics; tags can be selected or removed" } } } };
export default meta;
type Story = StoryObj;

export const SelectableFiltersBySize: Story = { name: "Selectable filters, by size", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };
export const Removable: Story = { name: "Removable", render: () => <>{examples[2].render()}</> };
