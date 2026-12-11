import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/error-state.js";

const meta: Meta = { title: "Components/Error State", parameters: { docs: { description: { component: "Explains why content could not load and offers the action that recovers" } } } };
export default meta;
type Story = StoryObj;

export const Kinds: Story = { name: "Kinds", render: () => <>{examples[0].render()}</> };
export const Sizes: Story = { name: "Sizes", render: () => <>{examples[1].render()}</> };
