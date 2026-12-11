import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/tree.js";

const meta: Meta = { title: "Components/Tree", parameters: { docs: { description: { component: "Nested items people expand and collapse: folders, an outline, categories" } } } };
export default meta;
type Story = StoryObj;

export const Folders: Story = { name: "Folders", render: () => <>{examples[0].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[1].render()}</> };
