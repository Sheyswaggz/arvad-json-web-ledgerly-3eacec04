import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/divider.js";

const meta: Meta = { title: "Components/Divider", parameters: { docs: { description: { component: "Separates groups of content with a hairline" } } } };
export default meta;
type Story = StoryObj;

export const EmphasisAndInset: Story = { name: "Emphasis and inset", render: () => <>{examples[0].render()}</> };
export const Vertical: Story = { name: "Vertical", render: () => <>{examples[1].render()}</> };
