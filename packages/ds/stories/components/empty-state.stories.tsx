import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/empty-state.js";

const meta: Meta = { title: "Components/Empty State", parameters: { docs: { description: { component: "Explains why a region is empty and offers the action that fills it" } } } };
export default meta;
type Story = StoryObj;

export const Sizes: Story = { name: "Sizes", render: () => <>{examples[0].render()}</> };
export const NoResults: Story = { name: "No results", render: () => <>{examples[1].render()}</> };
