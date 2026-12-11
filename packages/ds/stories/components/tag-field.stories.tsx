import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/tag-field.js";

const meta: Meta = { title: "Components/Tag Field", parameters: { docs: { description: { component: "Tags people type themselves, added with Enter and removed one by one" } } } };
export default meta;
type Story = StoryObj;

export const Skills: Story = { name: "Skills", render: () => <>{examples[0].render()}</> };
export const EmptyAndDisabled: Story = { name: "Empty and disabled", render: () => <>{examples[1].render()}</> };
