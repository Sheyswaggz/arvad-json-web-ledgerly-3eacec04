import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/compositions/site-footer.js";

const meta: Meta = { title: "Compositions/Site Footer", parameters: { docs: { description: { component: "The site footer: brand block, link columns, social and app links, newsletter and the legal line" } } } };
export default meta;
type Story = StoryObj;

export const Configured: Story = { name: "Configured", render: () => <>{examples[0].render()}</> };
export const Variants: Story = { name: "Variants", render: () => <>{examples[1].render()}</> };
export const Surfaces: Story = { name: "Surfaces", render: () => <>{examples[2].render()}</> };
